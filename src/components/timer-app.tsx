"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AudioLines, BarChart3, Check, ChevronDown, LayoutGrid, Maximize2, Pause, Play, RotateCcw, Settings2, SkipForward } from "lucide-react";
import { DEFAULT_SETTINGS, DEFAULT_SOUNDS, MODE_LABELS, levelsOf, switchSound, type Mode, type SoundId } from "@/config";
import { useStored } from "@/hooks/use-stored";
import { Ambience } from "@/lib/audio";
import { customAudioGain } from "@/lib/audio-mix";
import { musicTrack } from "@/lib/music-tracks";
import { EMPTY_LOG, finishTask, logSession, toggleTask, type FocusLog } from "@/lib/focus-log";
import { embedUrl } from "@/lib/music-link";
import {
  advance, applySettings, dayKey, durationOf, initialState, pause, remainingAt, reset, setMode, start, tick, type TimerState,
} from "@/lib/timer";
import { AVAILABLE_ROOMS, roomById, type Spot } from "@/rooms";
import { RoomGallery } from "@/components/room-gallery";
import { SceneCanvas } from "@/components/scene-canvas";
import { SettingsPanel } from "@/components/settings-panel";
import { SoundsPanel } from "@/components/sounds-panel";
import { StatsPanel } from "@/components/stats-panel";
import { TaskPill } from "@/components/task-pill";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const fmt = (ms: number) => {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

const FRESH_TIMER = initialState(DEFAULT_SETTINGS, 0);
const MODES: Mode[] = ["focus", "short", "long"];
type Panel = "rooms" | "sounds" | "stats" | "settings";
const NAV: { id: Panel; label: string; icon: typeof LayoutGrid }[] = [
  { id: "rooms", label: "Rooms", icon: LayoutGrid },
  { id: "sounds", label: "Sounds", icon: AudioLines },
  { id: "stats", label: "Stats", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings2 },
];

const FINISHED_COPY: Record<Mode, string> = {
  focus: "Focus session done. Time for a break.",
  short: "Break's over. Back to the desk.",
  long: "Long break's over. Ready when you are.",
};

export function TimerApp() {
  const [settings, setSettings, settingsReady] = useStored("ws.settings", DEFAULT_SETTINGS);
  const [storedSounds, setSounds] = useStored("ws.sounds", DEFAULT_SOUNDS);
  // sounds saved before newer channels existed: fill in the missing ones
  const sounds = useMemo(
    () => ({ ...storedSounds, levels: levelsOf(storedSounds.levels), off: storedSounds.off ?? [], musicTrack: musicTrack(storedSounds.musicTrack).id }),
    [storedSounds],
  );
  const [timer, setTimer, timerReady] = useStored<TimerState>("ws.timer", FRESH_TIMER);
  const [log, setLog] = useStored<FocusLog>("ws.log", EMPTY_LOG);
  const [task, setTask] = useStored("ws.task", "");
  const [lamp, setLamp] = useStored("ws.lamp", true);
  const [roomSound, setRoomSound] = useState(false); // a sound switched on from the room plays right away
  const [now, setNow] = useState(0); // set on mount; reading the clock during prerender is not allowed
  const [muted, setMuted] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [announce, setAnnounce] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);

  const ambience = useRef<Ambience | null>(null);
  const ownAudio = useRef<HTMLAudioElement | null>(null);
  const ready = settingsReady && timerReady;
  const running = timer.status === "running";
  const total = durationOf(timer.mode, settings);
  // `now` can lag a click by one tick; never show more than the session's length.
  const remaining = Math.min(remainingAt(timer, now), Math.max(total, timer.remaining));
  const focusFraction = timer.mode === "focus" ? Math.min(1, remaining / total) : 1;
  const focusRunning = running && timer.mode === "focus";
  const today = dayKey(now);
  const sessionsToday = log.days[today]?.sessions ?? 0;
  const room = roomById(settings.scene);
  const cycleDone = timer.mode === "long" ? settings.roundsBeforeLongBreak : timer.mode === "short" ? timer.round : timer.round - 1;

  // Only this room's channels play, at their own levels, unless switched off.
  const roomLevels = Object.fromEntries(
    Object.keys(sounds.levels).map((id) => {
      const k = id as SoundId;
      const inRoom = room.channels.some((c) => c.id === k);
      return [k, inRoom && !sounds.off.includes(k) ? sounds.levels[k] : 0];
    }),
  ) as Record<SoundId, number>;
  const activePreset = room.presets.find((p) =>
    (Object.keys(p.levels) as SoundId[]).every((k) => Math.abs(p.levels[k] - roomLevels[k]) < 0.01),
  );

  const getAmbience = useCallback(() => {
    if (!ambience.current) {
      ambience.current = new Ambience();
      ambience.current.setMusicTrack(sounds.musicTrack);
      ambience.current.setLevels(roomLevels);
      ambience.current.setMaster(sounds.master);
    }
    return ambience.current;
    // roomLevels is derived from sounds and room; reading it at creation time is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sounds]);
  const timerRef = useRef(timer);
  useLayoutEffect(() => {
    timerRef.current = timer;
  });

  // Fast refresh and component unmount must never leave old audio engines playing.
  useEffect(() => () => {
    ambience.current?.dispose();
    ambience.current = null;
  }, []);

  // Sound plays while a session runs (breaks too, unless paused for breaks) and while you adjust the mixer.
  const soundOn = (running && (timer.mode === "focus" || !sounds.pauseOnBreak)) || panel === "sounds" || roomSound;
  useEffect(() => {
    if (soundOn && !muted) void getAmbience().play();
    else ambience.current?.stop();
    const own = ownAudio.current;
    if (own?.src) {
      if (soundOn && !muted) void own.play().catch(() => {});
      else own.pause();
    }
  }, [soundOn, muted, getAmbience]);

  const levelsKey = JSON.stringify(roomLevels);
  useEffect(() => {
    ambience.current?.setLevels(JSON.parse(levelsKey));
    ambience.current?.setMusicTrack(sounds.musicTrack);
    ambience.current?.setMaster(sounds.master);
    if (ownAudio.current) ownAudio.current.volume = customAudioGain(sounds.master, sounds.custom);
  }, [levelsKey, sounds.master, sounds.custom, sounds.musicTrack]);

  // Keep an idle timer in step with changed lengths.
  useEffect(() => {
    if (ready) setTimer((t) => applySettings(t, settings));
  }, [settings, ready, setTimer]);

  const finish = useCallback(
    (mode: Mode, at: number) => {
      const text = FINISHED_COPY[mode];
      setAnnounce(text);
      if (mode === "focus") setLog((l) => logSession(l, at, settings.minutes.focus));
      void getAmbience().chime(settings.chimeSound);
      if (settings.notifications && "Notification" in window && Notification.permission === "granted" && document.hidden) {
        new Notification("Nook", { body: text, silent: true });
      }
    },
    [settings.chimeSound, settings.notifications, settings.minutes.focus, getAmbience, setLog],
  );

  // The clock: recompute from the end time. Also catches up after a reload or a sleeping tab.
  useEffect(() => {
    if (!ready) return;
    const step = () => {
      const t = Date.now();
      setNow(t);
      const { state, finished } = tick(timerRef.current, settings, t);
      if (state !== timerRef.current) setTimer(state);
      if (finished) finish(finished, t);
    };
    step();
    if (!running) return;
    const id = window.setInterval(step, 250);
    document.addEventListener("visibilitychange", step);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", step);
    };
  }, [ready, running, settings, finish, setTimer]);

  useEffect(() => {
    document.title = running || timer.status === "paused" ? `${fmt(remaining)} · ${MODE_LABELS[timer.mode]}` : "Nook";
  }, [remaining, running, timer.status, timer.mode]);

  const toggle = useCallback(() => {
    const t = Date.now();
    setNow(t);
    if (timer.status === "running") setTimer((p) => pause(p, t));
    else {
      if (!muted) void getAmbience().play(); // inside the click, so the browser allows audio
      setTimer((p) => start(p, t));
    }
  }, [timer.status, setTimer, muted, getAmbience]);

  const skip = () => setTimer((p) => advance(p, settings, Date.now(), false));
  const restart = () => setTimer((p) => reset(p, settings));
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const spotOn = (s: Spot) => (s.id === "lamp" ? lamp : roomLevels[s.id] > 0);
  const toggleSpot = (s: Spot) => {
    if (s.id === "lamp") return setLamp((l) => !l);
    const on = !spotOn(s);
    setSounds((prev) => switchSound({ ...prev, off: prev.off ?? [] }, s.id as SoundId, on));
    if (on) setRoomSound(true);
  };

  const onFile = (file: File | null) => {
    const el = ownAudio.current;
    if (!el) return;
    if (el.src) URL.revokeObjectURL(el.src);
    if (!file) {
      el.removeAttribute("src");
      setFileName(null);
      return;
    }
    el.src = URL.createObjectURL(file);
    el.volume = customAudioGain(sounds.master, sounds.custom);
    setFileName(file.name);
    if (!muted) void el.play().catch(() => {});
  };

  // Keyboard: Space start/pause, M mute, F full screen. Ignored while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [role=slider], [role=dialog], [role=menu]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Space" && !el.closest("button")) {
        e.preventDefault();
        toggle();
      } else if (e.key === "m" || e.key === "M") setMuted((m) => !m);
      else if (e.key === "f" || e.key === "F") fullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  // Picking a room brings its own sound mix along.
  const pickRoom = (id: string) => {
    if (id === settings.scene) return;
    setSounds((s) => ({ ...s, levels: { ...s.levels, ...roomById(id).presets[0].levels }, off: [] }));
    setSettings({ ...settings, scene: id });
  };

  // A link like ?room=train opens that room (handy for sharing a favourite).
  useEffect(() => {
    if (!settingsReady) return;
    const id = new URLSearchParams(window.location.search).get("room");
    if (id && AVAILABLE_ROOMS.some((r) => r.id === id)) pickRoom(id);
    // runs once, when saved settings have loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsReady]);

  // A drawer closing only clears itself, so switching straight to another drawer works in either event order.
  const panelChange = (id: Panel) => (open: boolean) => setPanel((p) => (open ? id : p === id ? null : p));

  const embed = embedUrl(sounds.musicLink);
  const quiet = focusRunning && settings.autoFade;
  const mixName = activePreset?.name ?? "Your mix";
  const audioState = muted ? "Muted" : soundOn ? "Playing" : "Ready";

  return (
    <div className="app" data-panel={panel ?? undefined} data-calm={settings.calmMotion} data-focus={focusRunning} data-quiet={quiet} data-ready={ready} data-art={room.hybrid ? "hybrid" : "code"}>
      <SceneCanvas
        room={room}
        sky={settings.sky}
        lamp={lamp}
        rain={roomLevels.rain > 0}
        calm={settings.calmMotion}
        isOn={spotOn}
        onSpot={toggleSpot}
      />

      <header className="ui-top">
        <div className="ui-left">
          <span className="ui-brand" translate="no">Nook</span>
          <DropdownMenu>
            <DropdownMenuTrigger className="glass-pill room-switch" aria-label={`Room: ${room.name}. Switch room`}>
              <span className="ui-room-name">{room.name}</span>
              <ChevronDown aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="room-menu" align="start" sideOffset={8}>
              {AVAILABLE_ROOMS.map((r) => (
                <DropdownMenuItem key={r.id} className="room-menu-item" data-active={r.id === room.id} onClick={() => pickRoom(r.id)}>
                  {r.name}
                  {r.id === room.id && <Check aria-hidden="true" className="ml-auto" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <nav className="nav-bar" aria-label="Panels">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className="nav-item" aria-pressed={panel === id} onClick={() => setPanel(panel === id ? null : id)}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </header>

      <main className="ui-center">
        <h1 className="sr-only">Nook study timer</h1>
        <div className="mode-tabs" role="group" aria-label="Session type" data-away={focusRunning || undefined}>
          {MODES.map((m) => (
            <button key={m} type="button" aria-pressed={timer.mode === m} onClick={() => setTimer((t) => (t.mode === m ? t : setMode(t, settings, m)))}>
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>
        <p className="ui-clock" role="timer" aria-label={`${fmt(remaining)} left`}>
          {fmt(remaining).split("").map((c, i) => (
            <span key={i} className={c === ":" ? "ui-colon" : "ui-digit"}>{c}</span>
          ))}
        </p>
        {/* one fixed-height slot for the mode line or the progress bar, so the task and buttons never move */}
        <div className="ui-meta">
        {focusRunning ? (
          <div className="ui-progress" role="progressbar" aria-label="Session progress" aria-valuenow={Math.round((1 - focusFraction) * 100)} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${(1 - focusFraction) * 100}%` }} />
          </div>
        ) : (
          <>
            <p className="ui-mode">
              {MODE_LABELS[timer.mode]}
              {timer.mode === "focus" && ` · ${timer.round} of ${settings.roundsBeforeLongBreak}`}
            </p>
            <Dots done={cycleDone} total={settings.roundsBeforeLongBreak} current={timer.mode === "focus" ? timer.round - 1 : -1} />
          </>
        )}
        </div>
        <TaskPill task={task} setTask={setTask} locked={focusRunning} onDone={(t) => setLog((l) => finishTask(l, Date.now(), t))} />
        <div className="ui-actions">
          <button type="button" className="glass-round" onClick={restart} disabled={timer.status === "idle"} aria-label="Restart" title="Restart">
            <RotateCcw aria-hidden="true" />
          </button>
          <button type="button" className="ui-primary" onClick={toggle} aria-keyshortcuts="Space">
            {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {running ? "Pause" : timer.status === "paused" ? "Resume" : timer.mode === "focus" ? "Start focus" : "Start break"}
          </button>
          {focusRunning ? (
            <button type="button" className="glass-round" onClick={fullscreen} aria-label="Full screen (F)" title="Full screen (F)">
              <Maximize2 aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="glass-round" onClick={skip} aria-label="Skip to the next session" title="Skip">
              <SkipForward aria-hidden="true" />
            </button>
          )}
        </div>
      </main>

      <p className="status-pill status-left">
        {focusRunning ? (
          <>
            {timer.round} of {settings.roundsBeforeLongBreak} · Focus
            <Dots done={cycleDone} total={settings.roundsBeforeLongBreak} current={timer.round - 1} />
          </>
        ) : (
          `${sessionsToday} ${sessionsToday === 1 ? "session" : "sessions"} today`
        )}
      </p>
      <button type="button" className="status-pill status-right" aria-pressed={muted} onClick={() => setMuted((m) => !m)} title={muted ? "Unmute (M)" : "Mute (M)"}>
        <AudioLines aria-hidden="true" />
        {mixName} · {audioState}
      </button>

      <p className="sr-only" aria-live="polite">{announce}</p>

      {embed && (
        <aside className="ui-player" aria-label="Music player">
          <iframe src={embed} title="Music player" allow="autoplay; encrypted-media; clipboard-write" loading="lazy" />
        </aside>
      )}
      <audio ref={ownAudio} loop hidden />

      <RoomGallery open={panel === "rooms"} onOpenChange={panelChange("rooms")} current={room.id} onPick={pickRoom} sky={settings.sky} />
      <SoundsPanel
        open={panel === "sounds"}
        onOpenChange={(o) => {
          if (o) void getAmbience().play();
          panelChange("sounds")(o);
        }}
        room={room}
        sounds={sounds}
        onChange={setSounds}
        fileName={fileName}
        onFile={onFile}
      />
      <StatsPanel open={panel === "stats"} onOpenChange={panelChange("stats")} log={log} now={now} />
      <SettingsPanel
        open={panel === "settings"}
        onOpenChange={panelChange("settings")}
        settings={settings}
        onChange={setSettings}
        log={log}
        now={now}
        onToggleTask={(id) => setLog((l) => toggleTask(l, id))}
        onTestChime={() => void getAmbience().chime(settings.chimeSound)}
      />
    </div>
  );
}

function Dots({ done, total, current }: { done: number; total: number; current: number }) {
  return (
    <span className="ui-dots" aria-label={`${done} of ${total} focus sessions done before a long break`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} data-on={i < done} data-current={i === current} />
      ))}
    </span>
  );
}
