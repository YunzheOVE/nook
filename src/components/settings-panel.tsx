"use client";
import { useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { CHIME_LABELS, DEFAULT_SETTINGS, LIMITS, SKY_LABELS, type ChimeId, type Mode, type Settings, type Sky } from "@/config";
import { type FocusLog } from "@/lib/focus-log";
import { dayKey } from "@/lib/timer";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: Settings;
  onChange: (next: Settings) => void;
  log: FocusLog;
  now: number;
  onToggleTask: (id: string) => void;
  onTestChime: () => void;
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, Math.round(v)));
const BOXES: { mode: Mode; label: string }[] = [
  { mode: "focus", label: "Focus" },
  { mode: "short", label: "Short" },
  { mode: "long", label: "Long" },
];

function ToggleRow({ id, label, hint, checked, onChecked }: { id: string; label: string; hint?: string; checked: boolean; onChecked: (v: boolean) => void }) {
  return (
    <div className="row-between toggle-row">
      <span>
        <label className="row-label" htmlFor={id}>{label}</label>
        {hint && <span className="row-hint">{hint}</span>}
      </span>
      <Switch id={id} checked={checked} onCheckedChange={onChecked} />
    </div>
  );
}

export function SettingsPanel({ open, onOpenChange, settings, onChange, log, now, onToggleTask, onTestChime }: Props) {
  const [confirmReset, setConfirmReset] = useState(false);
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  const today = dayKey(now);
  const day = log.days[today] ?? { sessions: 0, minutes: 0 };
  const tasks = log.tasks.filter((t) => t.day === today);

  const setNotifications = async (on: boolean) => {
    if (on && "Notification" in window && Notification.permission !== "granted") {
      const result = await Notification.requestPermission();
      if (result !== "granted") return set({ notifications: false });
    }
    set({ notifications: on });
  };

  return (
    <Sheet modal={false} disablePointerDismissal open={open} onOpenChange={(o) => { setConfirmReset(false); onOpenChange(o); }}>
      <SheetContent side="right" className="drawer overflow-y-auto">
        <div className="drawer-head">
          <SheetTitle>Settings</SheetTitle>
          <SheetDescription className="sr-only">Saved in this browser. Changes apply to the next session.</SheetDescription>
        </div>

        <div className="drawer-section">
          <p className="drawer-label">Timer <span className="muted">(minutes)</span></p>
          <div className="minute-boxes">
            {BOXES.map(({ mode, label }) => (
              <label key={mode} className="minute-box">
                <span>{label}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={LIMITS[mode][0]}
                  max={LIMITS[mode][1]}
                  value={settings.minutes[mode]}
                  aria-label={`${label} minutes`}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (e.target.value !== "" && Number.isFinite(n)) set({ minutes: { ...settings.minutes, [mode]: clamp(n, LIMITS[mode]) } });
                  }}
                />
              </label>
            ))}
          </div>
          <div className="row-between interval">
            <span className="row-label" id="interval-label">Long break interval</span>
            <span className="interval-value" role="group" aria-labelledby="interval-label">
              <span aria-live="polite">{settings.roundsBeforeLongBreak} sessions</span>
              <span className="stepper-v">
                <button type="button" aria-label="More sessions before a long break" disabled={settings.roundsBeforeLongBreak >= LIMITS.rounds[1]} onClick={() => set({ roundsBeforeLongBreak: settings.roundsBeforeLongBreak + 1 })}>
                  <ChevronUp aria-hidden="true" />
                </button>
                <button type="button" aria-label="Fewer sessions before a long break" disabled={settings.roundsBeforeLongBreak <= LIMITS.rounds[0]} onClick={() => set({ roundsBeforeLongBreak: settings.roundsBeforeLongBreak - 1 })}>
                  <ChevronDown aria-hidden="true" />
                </button>
              </span>
            </span>
          </div>
        </div>

        <div className="drawer-section">
          <p className="drawer-label" id="sky-label">Time outside</p>
          <div className="chips" role="group" aria-labelledby="sky-label">
            {(Object.keys(SKY_LABELS) as Sky[]).map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={settings.sky === k} onClick={() => set({ sky: k })}>
                {SKY_LABELS[k]}
              </button>
            ))}
          </div>
        </div>

        <div className="drawer-section">
          <p className="drawer-label">Focus behavior</p>
          <ToggleRow id="auto-breaks" label="Auto-start breaks" checked={settings.autoStartBreaks} onChecked={(v) => set({ autoStartBreaks: v })} />
          <ToggleRow id="auto-focus" label="Auto-start focus after a break" checked={settings.autoStartFocus} onChecked={(v) => set({ autoStartFocus: v })} />
          <ToggleRow id="auto-fade" label="Auto-fade UI while focusing" checked={settings.autoFade} onChecked={(v) => set({ autoFade: v })} />
          <ToggleRow id="calm" label="Calm motion" hint="Stills the weather and the flames." checked={settings.calmMotion} onChecked={(v) => set({ calmMotion: v })} />
        </div>

        <div className="drawer-section">
          <p className="drawer-label">Completion sound</p>
          <div className="row-between">
            <span className="select-wrap">
              <select aria-label="Completion sound" value={settings.chimeSound} onChange={(e) => set({ chimeSound: e.target.value as ChimeId })}>
                {(Object.keys(CHIME_LABELS) as ChimeId[]).map((id) => (
                  <option key={id} value={id}>{CHIME_LABELS[id]}</option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" />
            </span>
            <button type="button" className="chip" disabled={settings.chimeSound === "off"} onClick={onTestChime}>Test</button>
          </div>
          <ToggleRow id="notify" label="Show a notification" hint="Reaches you in another tab or app." checked={settings.notifications} onChecked={setNotifications} />
        </div>

        <div className="drawer-section">
          <div className="today-card">
            <p className="today-title">Today&apos;s focus</p>
            <p className="today-sub">
              {day.sessions} {day.sessions === 1 ? "session" : "sessions"} · {day.minutes} min
              <span className="ui-dots" aria-hidden="true">
                {Array.from({ length: settings.roundsBeforeLongBreak }, (_, i) => (
                  <i key={i} data-on={i < day.sessions % settings.roundsBeforeLongBreak || (day.sessions > 0 && day.sessions % settings.roundsBeforeLongBreak === 0)} />
                ))}
              </span>
            </p>
            {tasks.length === 0 ? (
              <p className="row-hint">Tasks you finish today show up here.</p>
            ) : (
              <ul className="task-list">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <button type="button" className="task-row" aria-pressed={t.done} onClick={() => onToggleTask(t.id)}>
                      <span className="task-box" aria-hidden="true">{t.done && <Check />}</span>
                      <span className="task-text">{t.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="drawer-foot">
          {confirmReset ? (
            <>
              <span>Reset every setting?</span>
              <button type="button" className="text-button" onClick={() => { onChange({ ...DEFAULT_SETTINGS, scene: settings.scene }); setConfirmReset(false); }}>Reset</button>
              <button type="button" className="text-button quiet" onClick={() => setConfirmReset(false)}>Cancel</button>
            </>
          ) : (
            <button type="button" className="text-button quiet" onClick={() => setConfirmReset(true)}>Reset to defaults</button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
