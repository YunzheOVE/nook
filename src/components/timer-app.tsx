"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AudioLines, LayoutGrid, Maximize2, RotateCcw, Settings2, SkipForward, Volume2, VolumeX } from "lucide-react";
import { DEFAULT_SETTINGS, DEFAULT_SOUNDS, MODE_LABELS, type Mode, type Settings } from "@/config";
import { AVAILABLE_ROOMS, roomById } from "@/rooms";
import { useStored } from "@/hooks/use-stored";
import { Ambience } from "@/lib/audio";
import { embedUrl } from "@/lib/music-link";
import {
  advance, applySettings, dayKey, durationOf, initialState, pause, remainingAt, reset, start, tick, type TimerState,
} from "@/lib/timer";
import { RoomGallery } from "@/components/room-gallery";
import { SceneCanvas } from "@/components/scene-canvas";
import { SettingsPanel } from "@/components/settings-panel";
import { SoundsPanel } from "@/components/sounds-panel";

const fmt = (ms: number) => {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

const FRESH_TIMER = initialState(DEFAULT_SETTINGS, 0);

const FINISHED_COPY: Record<Mode, string> = {
  focus: "Focus session done. Time for a break.",
  short: "Break's over. Back to the desk.",
  long: "Long break's over. Ready when you are.",
};

export function TimerApp() {
  const [settings, setSettings, settingsReady] = useStored("ws.settings", DEFAULT_SETTINGS);
  const [sounds, setSounds] = useStored("ws.sounds", DEFAULT_SOUNDS);
  const [timer, setTimer, timerReady] = useStored<TimerState>("ws.timer", FRESH_TIMER);
  const [task, setTask] = useStored("ws.task", "");
  const [now, setNow] = useState(0); // set on mount; reading the clock during prerender is not allowed
  const [muted, setMuted] = useState(false);
  const [panel, setPanel] = useState<"sounds" | "settings" | "rooms" | null>(null);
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
  const candlesToday = timer.candles.day === dayKey(now) ? timer.candles.count : 0;
  const room = roomById(settings.scene);
  // focus sessions finished in the current cycle, shown as dots
  const cycleDone = timer.mode === "long" ? settings.roundsBeforeLongBreak : timer.mode === "short" ? timer.round : timer.round - 1;

  const getAmbience = useCallback(() => {
    if (!ambience.current) {
      ambience.current = new Ambience();
      ambience.current.setLevels(sounds.levels);
      ambience.current.setMaster(sounds.master);
    }
    return ambience.current;
  }, [sounds]);
  const timerRef = useRef(timer);
  useLayoutEffect(() => {
    timerRef.current = timer;
  });

  // Sound plays while a session runs, and while you are adjusting the mixer.
  const soundOn = running || panel === "sounds";
  useEffect(() => {
    if (soundOn && !muted) void getAmbience().play();
    else ambience.current?.stop();
    const own = ownAudio.current;
    if (own?.src) {
      if (soundOn && !muted) void own.play().catch(() => {});
      else own.pause();
    }
  }, [soundOn, muted, getAmbience]);

  useEffect(() => {
    ambience.current?.setLevels(sounds.levels);
    ambience.current?.setMaster(sounds.master);
    if (ownAudio.current) ownAudio.current.volume = sounds.master * sounds.custom;
  }, [sounds]);

  // Keep an idle timer in step with changed lengths.
  useEffect(() => {
    if (ready) setTimer((t) => applySettings(t, settings));
  }, [settings, ready, setTimer]);

  const finish = useCallback(
    (mode: Mode) => {
      const text = FINISHED_COPY[mode];
      setAnnounce(text);
      if (settings.chime) void getAmbience().chime();
      if (settings.notifications && "Notification" in window && Notification.permission === "granted" && document.hidden) {
        new Notification("Nook", { body: text, silent: true });
      }
    },
    [settings.chime, settings.notifications, getAmbience],
  );

  // The clock: recompute from the end time. Also catches up after a reload or a sleeping tab.
  useEffect(() => {
    if (!ready) return;
    const step = () => {
      const t = Date.now();
      setNow(t);
      const { state, finished } = tick(timerRef.current, settings, t);
      if (state !== timerRef.current) setTimer(state);
      if (finished) finish(finished);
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
    document.title = running || timer.status === "paused"
      ? `${fmt(remaining)} · ${MODE_LABELS[timer.mode]}`
      : "Nook";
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
    el.volume = sounds.master * sounds.custom;
    setFileName(file.name);
    if (!muted) void el.play().catch(() => {});
  };

  // Keyboard: Space start/pause, M mute, F full screen. Ignored while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [role=slider], [role=dialog]") || e.metaKey || e.ctrlKey || e.altKey) return;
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
  const changeSettings = (next: Settings) => {
    if (next.scene !== settings.scene) setSounds((s) => ({ ...s, levels: roomById(next.scene).sounds }));
    setSettings(next);
  };

  // A link like ?room=train opens that room (handy for sharing a favourite).
  useEffect(() => {
    if (!settingsReady) return;
    const room = new URLSearchParams(window.location.search).get("room");
    if (room && room !== settings.scene && AVAILABLE_ROOMS.some((r) => r.id === room)) changeSettings({ ...settings, scene: room });
    // runs once, when saved settings have loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsReady]);

  const embed = embedUrl(sounds.musicLink);
  const roundText =
    timer.mode === "focus" ? `Focus, ${timer.round} of ${settings.roundsBeforeLongBreak}` : MODE_LABELS[timer.mode];

  return (
    <div className="app" data-calm={settings.calmMotion} data-focus={focusRunning} data-ready={ready}>
      <SceneCanvas
        room={room}
        progress={focusFraction}
        rest={timer.mode !== "focus"}
        lit={focusRunning}
        calm={settings.calmMotion}
      />

      <header className="ui-top">
        <span className="ui-brand" translate="no">Nook</span>
        <nav className="ui-tools" aria-label="Room controls">
          <button type="button" className="glass-pill" onClick={() => setPanel("rooms")}>
            <LayoutGrid aria-hidden="true" />
            <span className="ui-room-name">{room.name}</span>
          </button>
          <button type="button" className="glass-pill" onClick={() => setPanel("sounds")}>
            <AudioLines aria-hidden="true" />
            Sounds
          </button>
          <button type="button" className="glass-pill" onClick={() => setPanel("settings")}>
            <Settings2 aria-hidden="true" />
            Settings
          </button>
          <button type="button" className="glass-round ui-fullscreen" aria-label="Full screen (F)" title="Full screen (F)" onClick={fullscreen}>
            <Maximize2 aria-hidden="true" />
          </button>
          <button type="button" className="glass-round" aria-label={muted ? "Unmute (M)" : "Mute (M)"} title={muted ? "Unmute (M)" : "Mute (M)"} aria-pressed={muted} onClick={() => setMuted((m) => !m)}>
            {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          </button>
        </nav>
      </header>

      <main className="ui-center">
        <h1 className="sr-only">Nook study timer</h1>
        <p className="ui-clock" role="timer" aria-label={`${fmt(remaining)} left`}>
          {fmt(remaining).split("").map((c, i) => (
            <span key={i} className={c === ":" ? "ui-colon" : "ui-digit"}>{c}</span>
          ))}
        </p>
        <p className="ui-mode">{roundText}</p>
        <label className="sr-only" htmlFor="task">What are you working on?</label>
        <input
          id="task"
          name="task"
          autoComplete="off"
          className="ui-task"
          placeholder="What are you working on?"
          value={task}
          readOnly={focusRunning}
          maxLength={80}
          onChange={(e) => setTask(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
      </main>

      <div className="ui-actions">
        <button type="button" className="glass-round ui-small" onClick={restart} disabled={timer.status === "idle"} aria-label="Restart" title="Restart">
          <RotateCcw aria-hidden="true" />
        </button>
        <button type="button" className="ui-primary" onClick={toggle} aria-keyshortcuts="Space">
          {running ? "Pause" : timer.status === "paused" ? "Resume" : timer.mode === "focus" ? "Start focus" : "Start break"}
        </button>
        <button type="button" className="glass-round ui-small" onClick={skip} aria-label="Skip to the next session" title="Skip">
          <SkipForward aria-hidden="true" />
        </button>
      </div>

      <div className="ui-today">
        <span>{candlesToday} {candlesToday === 1 ? "session" : "sessions"} today</span>
        <span className="ui-dots" aria-label={`${cycleDone} of ${settings.roundsBeforeLongBreak} before a long break`}>
          {Array.from({ length: settings.roundsBeforeLongBreak }, (_, i) => (
            <i key={i} data-on={i < cycleDone} />
          ))}
        </span>
      </div>

      <p className="sr-only" aria-live="polite">{announce}</p>

      {embed && (
        <aside className="ui-player" aria-label="Music player">
          <iframe
            src={embed}
            title="Music player"
            allow="autoplay; encrypted-media; clipboard-write"
            loading="lazy"
          />
        </aside>
      )}
      <audio ref={ownAudio} loop hidden />

      <SoundsPanel
        open={panel === "sounds"}
        onOpenChange={(o) => {
          if (o) void getAmbience().play();
          setPanel(o ? "sounds" : null);
        }}
        sounds={sounds}
        onChange={setSounds}
        fileName={fileName}
        onFile={onFile}
      />
      <RoomGallery
        open={panel === "rooms"}
        onOpenChange={(o) => setPanel(o ? "rooms" : null)}
        current={room.id}
        onPick={(id) => changeSettings({ ...settings, scene: id })}
      />
      <SettingsPanel open={panel === "settings"} onOpenChange={(o) => setPanel(o ? "settings" : null)} settings={settings} onChange={changeSettings} />
    </div>
  );
}
