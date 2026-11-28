"use client";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { DEFAULT_SETTINGS, LIMITS, SCENE_LABELS, type Mode, type SceneId, type Settings } from "@/config";
import { RoomThumb } from "@/components/room-thumb";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: Settings;
  onChange: (next: Settings) => void;
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, Math.round(v)));

function Stepper({ label, value, unit, range, onValue, compact }: { label: string; value: number; unit?: string; range: readonly [number, number]; onValue: (v: number) => void; compact?: boolean }) {
  // Hold-free stepping in 1s, plus 5s past 10 so long sessions are quick to reach.
  const step = (dir: 1 | -1) => onValue(clamp(value + dir * (value >= (dir > 0 ? 10 : 11) ? 5 : 1), range));
  const buttons = (
    <span className="stepper-buttons">
      <button type="button" className="step" aria-label={`Less ${label.toLowerCase()}`} disabled={value <= range[0]} onClick={() => step(-1)}>
        <Minus />
      </button>
      <button type="button" className="step" aria-label={`More ${label.toLowerCase()}`} disabled={value >= range[1]} onClick={() => step(1)}>
        <Plus />
      </button>
    </span>
  );
  if (compact) {
    return (
      <span className="inline-stepper">
        <span className="stepper-value" style={{ fontSize: 20 }} aria-live="polite">{value}</span>
        {buttons}
      </span>
    );
  }
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="stepper-label">{label}</span>
      <span className="stepper-value" aria-live="polite">
        {value}
        {unit && <small>{unit}</small>}
      </span>
      {buttons}
    </div>
  );
}

function ToggleRow({ id, label, hint, checked, onChecked }: { id: string; label: string; hint?: string; checked: boolean; onChecked: (v: boolean) => void }) {
  return (
    <div className="row">
      <span className="row-text">
        <label className="row-label" htmlFor={id}>{label}</label>
        {hint && <span className="row-hint">{hint}</span>}
      </span>
      <Switch id={id} checked={checked} onCheckedChange={onChecked} />
    </div>
  );
}

export function SettingsPanel({ open, onOpenChange, settings, onChange }: Props) {
  const [confirmReset, setConfirmReset] = useState(false);
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  const setMinutes = (mode: Mode, v: number) => set({ minutes: { ...settings.minutes, [mode]: v } });

  const setNotifications = async (on: boolean) => {
    if (on && "Notification" in window && Notification.permission !== "granted") {
      const result = await Notification.requestPermission();
      if (result !== "granted") return set({ notifications: false });
    }
    set({ notifications: on });
  };

  return (
    <Sheet open={open} onOpenChange={(o) => { setConfirmReset(false); onOpenChange(o); }}>
      <SheetContent side="right" className="panel overflow-y-auto">
        <div className="panel-head">
          <SheetTitle>Settings</SheetTitle>
          <SheetDescription>Saved in this browser. Changes apply to the next session.</SheetDescription>
        </div>

        <p className="group-label" id="room-label">Room</p>
        <div className="choices" role="group" aria-labelledby="room-label">
          {(Object.keys(SCENE_LABELS) as SceneId[]).map((id) => (
            <button
              key={id}
              type="button"
              className="choice room-card"
              aria-pressed={settings.scene === id}
              onClick={() => set({ scene: id })}
            >
              <RoomThumb id={id} />
              <span>{SCENE_LABELS[id]}</span>
            </button>
          ))}
        </div>
        <p className="field-note">Each room brings its own sound mix. Change it any time in Sounds.</p>

        <p className="group-label">Session lengths</p>
        <div className="steppers">
          <Stepper label="Focus" unit="min" value={settings.minutes.focus} range={LIMITS.focus} onValue={(v) => setMinutes("focus", v)} />
          <Stepper label="Short break" unit="min" value={settings.minutes.short} range={LIMITS.short} onValue={(v) => setMinutes("short", v)} />
          <Stepper label="Long break" unit="min" value={settings.minutes.long} range={LIMITS.long} onValue={(v) => setMinutes("long", v)} />
        </div>
        <div className="group" style={{ marginTop: 8 }}>
          <div className="row">
            <span className="row-text">
              <span className="row-label">Long break after</span>
              <span className="row-hint">{settings.roundsBeforeLongBreak} focus sessions</span>
            </span>
            <Stepper label="Focus sessions before a long break" value={settings.roundsBeforeLongBreak} range={LIMITS.rounds} onValue={(v) => set({ roundsBeforeLongBreak: v })} compact />
          </div>
        </div>

        <p className="group-label">Flow</p>
        <div className="group">
          <ToggleRow id="auto-breaks" label="Start breaks on their own" checked={settings.autoStartBreaks} onChecked={(v) => set({ autoStartBreaks: v })} />
          <ToggleRow id="auto-focus" label="Start focus after a break" checked={settings.autoStartFocus} onChecked={(v) => set({ autoStartFocus: v })} />
        </div>

        <p className="group-label">When a session ends</p>
        <div className="group">
          <ToggleRow id="chime" label="Play a chime" checked={settings.chime} onChecked={(v) => set({ chime: v })} />
          <ToggleRow id="notify" label="Show a notification" hint="Reaches you in another tab or app." checked={settings.notifications} onChecked={setNotifications} />
        </div>

        <p className="group-label">Motion</p>
        <div className="group">
          <ToggleRow id="calm" label="Calm motion" hint="Stills the weather and the flames." checked={settings.calmMotion} onChecked={(v) => set({ calmMotion: v })} />
        </div>

        <div className="panel-foot">
          {confirmReset ? (
            <>
              <span>Reset every setting?</span>
              <button type="button" className="text-button" onClick={() => { onChange(DEFAULT_SETTINGS); setConfirmReset(false); }}>
                Reset
              </button>
              <button type="button" className="text-button" style={{ color: "var(--ink-soft)" }} onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button type="button" className="text-button" style={{ color: "var(--ink-soft)", paddingLeft: 0 }} onClick={() => setConfirmReset(true)}>
              Reset to defaults
            </button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
