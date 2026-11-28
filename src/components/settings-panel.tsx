"use client";
import { DEFAULT_SETTINGS, LIMITS, SCENE_LABELS, type Mode, type SceneId, type Settings } from "@/config";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSeparator, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: Settings;
  onChange: (next: Settings) => void;
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, Math.round(v)));

function Minutes({ mode, label, settings, onChange }: { mode: Mode; label: string } & Pick<Props, "settings" | "onChange">) {
  const id = `min-${mode}`;
  return (
    <Field orientation="horizontal">
      <FieldLabel htmlFor={id} className="flex-1">{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          className="w-20 text-right tabular-nums"
          min={LIMITS[mode][0]}
          max={LIMITS[mode][1]}
          value={settings.minutes[mode]}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n) && e.target.value !== "")
              onChange({ ...settings, minutes: { ...settings.minutes, [mode]: clamp(n, LIMITS[mode]) } });
          }}
        />
        <span className="text-sm text-muted-foreground">min</span>
      </div>
    </Field>
  );
}

function Toggle({ id, label, hint, checked, onChecked }: { id: string; label: string; hint?: string; checked: boolean; onChecked: (v: boolean) => void }) {
  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {hint && <FieldDescription>{hint}</FieldDescription>}
      </FieldContent>
      <Switch id={id} checked={checked} onCheckedChange={onChecked} />
    </Field>
  );
}

export function SettingsPanel({ open, onOpenChange, settings, onChange }: Props) {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });

  const setNotifications = async (on: boolean) => {
    if (on && "Notification" in window && Notification.permission !== "granted") {
      const result = await Notification.requestPermission();
      if (result !== "granted") return set({ notifications: false });
    }
    set({ notifications: on });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading text-xl">Settings</SheetTitle>
          <SheetDescription>Saved in this browser. Changes apply to the next session.</SheetDescription>
        </SheetHeader>

        <FieldGroup className="px-4 pb-6">
          <FieldSet>
            <FieldLegend>Session lengths</FieldLegend>
            <Minutes mode="focus" label="Focus" settings={settings} onChange={onChange} />
            <Minutes mode="short" label="Short break" settings={settings} onChange={onChange} />
            <Minutes mode="long" label="Long break" settings={settings} onChange={onChange} />
            <Field orientation="horizontal">
              <FieldLabel htmlFor="rounds" className="flex-1">Focus sessions before a long break</FieldLabel>
              <Input
                id="rounds"
                type="number"
                inputMode="numeric"
                className="w-20 text-right tabular-nums"
                min={LIMITS.rounds[0]}
                max={LIMITS.rounds[1]}
                value={settings.roundsBeforeLongBreak}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && e.target.value !== "") set({ roundsBeforeLongBreak: clamp(n, LIMITS.rounds) });
                }}
              />
            </Field>
          </FieldSet>

          <FieldSeparator />
          <FieldSet>
            <FieldLegend>Flow</FieldLegend>
            <Toggle id="auto-breaks" label="Start breaks on their own" checked={settings.autoStartBreaks} onChecked={(v) => set({ autoStartBreaks: v })} />
            <Toggle id="auto-focus" label="Start focus after a break" checked={settings.autoStartFocus} onChecked={(v) => set({ autoStartFocus: v })} />
            <Toggle id="chime" label="Chime when a session ends" checked={settings.chime} onChecked={(v) => set({ chime: v })} />
            <Toggle
              id="notify"
              label="Browser notification"
              hint="Reaches you in another tab or app."
              checked={settings.notifications}
              onChecked={setNotifications}
            />
          </FieldSet>

          <FieldSeparator />
          <FieldSet>
            <FieldLegend>Room</FieldLegend>
            <ToggleGroup
              aria-label="Room"
              value={[settings.scene]}
              onValueChange={(v) => v[0] && set({ scene: v[0] as SceneId })}
              variant="outline"
              className="flex-wrap"
            >
              {(Object.keys(SCENE_LABELS) as SceneId[]).map((id) => (
                <ToggleGroupItem key={id} value={id}>
                  {SCENE_LABELS[id]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <FieldDescription>Each room comes with its own sound mix, which you can change in Sounds.</FieldDescription>
            <Toggle id="calm" label="Calm motion" hint="Stills the weather and the flames." checked={settings.calmMotion} onChecked={(v) => set({ calmMotion: v })} />
          </FieldSet>

          <FieldSeparator />
          <Button variant="ghost" className="self-start" onClick={() => onChange(DEFAULT_SETTINGS)}>
            Reset to defaults
          </Button>
        </FieldGroup>
      </SheetContent>
    </Sheet>
  );
}
