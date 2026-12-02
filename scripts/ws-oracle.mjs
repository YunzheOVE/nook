// An independent statement of PLAN §4.2: what nook:* must hold for any ws.* snapshot.
// Written separately from src/core/migrate.ts (it imports nothing from src/) so the M0
// acceptance check can compare a real export in full without trusting the code under test.
// ws-oracle.test.mjs checks it against the hand-written fixture expectations.

const MIN = 60_000;
const MODES = ["focus", "short", "long"];
const LIM = { focus: [1, 120], short: [1, 30], long: [1, 60], rounds: [2, 8] };
const SOUNDS = ["rain", "fire", "cafe", "brown", "lofi", "wind", "train", "crickets"];
const TRACKS = ["cat-cafe", "moonlit-piano", "golden-hour", "blue-hour-jazz", "ambient-pad"];
const CHIMES = ["wind", "bell", "bowl", "off"];
const ROOMS = {
  study: "study", greenhouse: "greenhouse", cabin: "cabin", tokyo: "study", newyork: "study",
  kyoto: "greenhouse", deepsea: "greenhouse", alps: "cabin", iceland: "cabin", train: "cabin", observatory: "cabin",
};
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const obj = (x) => typeof x === "object" && x !== null && !Array.isArray(x);
const finite = (x) => typeof x === "number" && Number.isFinite(x);
const clampOr = (x, lo, hi, fb) => (finite(x) ? Math.min(hi, Math.max(lo, x)) : fb);
const intOr = (x, lo, hi, fb) => Math.round(clampOr(x, lo, hi, fb));
const boolOr = (x, fb) => (typeof x === "boolean" ? x : fb);
const pick = (x, list, fb) => (list.includes(x) ? x : fb);
const clean = (x) => (typeof x === "string" ? x.trim().slice(0, 500) : "");

function parseAll(raw) {
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!k.startsWith("ws.")) continue;
    try { out[k] = JSON.parse(v); } catch { /* unreadable: defaults */ }
  }
  return out;
}

export function oracle(rawWs, at) {
  const ws = parseAll(rawWs);
  const st = obj(ws["ws.settings"]) ? ws["ws.settings"] : {};
  const mins = obj(st.minutes) ? st.minutes : {};
  const room = typeof st.scene === "string" && Object.hasOwn(ROOMS, st.scene) ? ROOMS[st.scene] : "cabin";
  const settings = {
    v: 2,
    minutes: {
      focus: intOr(mins.focus, ...LIM.focus, 25), short: intOr(mins.short, ...LIM.short, 5), long: intOr(mins.long, ...LIM.long, 15),
    },
    roundsBeforeLongBreak: intOr(st.roundsBeforeLongBreak, ...LIM.rounds, 4),
    autoStartBreaks: boolOr(st.autoStartBreaks, true),
    autoStartFocus: boolOr(st.autoStartFocus, false),
    fadeWhileFocusing: boolOr(st.autoFade, true),
    checkIn: true, breakSuggestions: true, deskWindowOnStart: false,
    chime: pick(st.chimeSound, CHIMES, "wind"),
    notifications: boolOr(st.notifications, false),
    calmMotion: boolOr(st.calmMotion, false),
    room,
  };

  const so = ws["ws.sounds"];
  const defaultLevels = { rain: 0.45, fire: 0, cafe: 0, brown: 0, lofi: 0.3, wind: 0, train: 0, crickets: 0 };
  const sounds = obj(so)
    ? {
        v: 2,
        master: clampOr(so.master, 0, 1, 0.45),
        levels: obj(so.levels) ? Object.fromEntries(SOUNDS.map((id) => [id, clampOr(so.levels[id], 0, 1, 0)])) : defaultLevels,
        off: Array.isArray(so.off) ? SOUNDS.filter((id) => so.off.includes(id)) : [],
        pauseOnBreak: boolOr(so.pauseOnBreak, false),
        custom: clampOr(so.custom, 0, 1, 0.5),
        musicTrack: pick(so.musicTrack, TRACKS, "cat-cafe"),
        musicLink: typeof so.musicLink === "string" ? so.musicLink.slice(0, 2000) : "",
      }
    : { v: 2, master: 0.45, levels: defaultLevels, off: [], pauseOnBreak: false, custom: 0.5, musicTrack: "cat-cafe", musicLink: "" };

  // history and tasks
  const log = obj(ws["ws.log"]) ? ws["ws.log"] : {};
  const byDay = {};
  const blank = () => ({ minutes: 0, sessions: 0, records: [], done: [] });
  if (obj(log.days)) {
    for (const [k, d] of Object.entries(log.days)) {
      if (DAY.test(k) && obj(d)) byDay[k] = { ...blank(), minutes: intOr(d.minutes, 0, 1440, 0), sessions: intOr(d.sessions, 0, 500, 0) };
    }
  }
  const pending = [];
  for (const t of Array.isArray(log.tasks) ? log.tasks : []) {
    if (!obj(t) || !clean(t.text)) continue;
    if (t.done === false) pending.push(clean(t.text));
    else if (typeof t.day === "string" && DAY.test(t.day)) (byDay[t.day] ??= blank()).done.push(clean(t.text));
  }
  const queued = Array.isArray(ws["ws.queue"]) ? ws["ws.queue"].map(clean) : [];
  const queue = [...new Set([...queued, ...pending].filter(Boolean))].slice(0, 20);

  // the session
  const intention = clean(ws["ws.task"]);
  const tm = obj(ws["ws.timer"]) ? ws["ws.timer"] : null;
  const mode = tm ? pick(tm.mode, MODES, "focus") : "focus";
  const len = settings.minutes[mode] * MIN;
  const limit = LIM[mode][1] * MIN;
  const status = tm ? pick(tm.status, ["idle", "running", "paused"], "idle") : "idle";
  const session = {
    v: 2, id: `s${at.toString(36)}m-1`, mode, status: "idle", endsAt: null, remaining: len, plannedMs: len,
    startedAt: null, focusedMs: 0, estimated: false, creditMs: null,
    round: tm ? intOr(tm.round, 1, settings.roundsBeforeLongBreak, 1) : 1, intention, checkIn: null,
  };
  const credit = mode === "focus" ? len : null;
  if (tm && status === "running" && finite(tm.endsAt)) {
    const endsAt = Math.min(tm.endsAt, at + limit);
    const left = Math.max(0, endsAt - at);
    const planned = Math.max(len, left);
    Object.assign(session, {
      status: "running", endsAt, remaining: left, plannedMs: planned, startedAt: endsAt - planned,
      focusedMs: planned - left, estimated: true, creditMs: credit,
    });
  } else if (tm && status !== "idle") {
    const left = finite(tm.remaining) && tm.remaining > 0 && tm.remaining <= limit ? tm.remaining : len;
    const planned = Math.max(len, left);
    Object.assign(session, {
      status: "paused", remaining: left, plannedMs: planned, startedAt: at - (planned - left),
      focusedMs: planned - left, estimated: true, creditMs: credit,
    });
  }

  const objects = { v: 2, byRoom: typeof ws["ws.lamp"] === "boolean" ? { [room]: { lamp: ws["ws.lamp"] } } : {} };
  return {
    settings, sounds, session, days: { v: 2, byDay }, queue,
    note: { v: 2, text: "", writtenOn: "", dismissed: true }, objects,
  };
}
