"use client";
// The Settings panel body (owned by settings-panel, PLAN §2.3, M8). Three calm tabs under a
// segmented control, each a handful of rows that fit without scrolling: Timer (the lengths and
// rounds), Session (how sessions flow, and the room's motion) and Alerts (chime, notification,
// and the two-step reset). Every change goes through updateSettings(), which clamps it and
// applies it to an idle timer at once, or to the next session when running.
import { useState } from "react";
import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { Tabs } from "@base-ui/react/tabs";
import {
  Bell,
  BellRing,
  Feather,
  Hourglass,
  Lightbulb,
  Minus,
  Moon,
  Play,
  Plus,
  Repeat,
  Sparkles,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { chime } from "@/audio/chime";
import { CHIMES, LIMITS, type ChimeId, type Mode, type Settings } from "@/core/schema";
import { isStorageBlocked, useSettings } from "@/store/nook";
import { resetSettings, updateSettings } from "@/store/settings";

const CHIME_LABELS: Record<ChimeId, string> = { wind: "Wind chime", bell: "Bell", bowl: "Bowl", off: "Off" };
const LENGTHS: { mode: Mode; label: string; step: number }[] = [
  { mode: "focus", label: "Focus", step: 5 },
  { mode: "short", label: "Short break", step: 1 },
  { mode: "long", label: "Long break", step: 5 },
];
type Flag = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];
const FLOW: { key: Flag; label: string; hint?: string; icon: LucideIcon }[] = [
  { key: "autoStartBreaks", label: "Start breaks on their own", icon: Play },
  { key: "autoStartFocus", label: "Start focus after a break", icon: Repeat },
  { key: "checkIn", label: "Ask how it went", hint: "A short check-in when focus ends.", icon: Feather },
  { key: "breakSuggestions", label: "Break suggestions", hint: "Water, a stretch, a window.", icon: Lightbulb },
];

type Tab = "timer" | "session" | "alerts";
const TABS: { id: Tab; label: string }[] = [
  { id: "timer", label: "Timer" },
  { id: "session", label: "Session" },
  { id: "alerts", label: "Alerts" },
];
let lastTab: Tab = "timer"; // the sheet reopens on the tab you left

/** Steps a length: by 5 on the multiples of 5 (25 → 30, 3 → 5), by 1 for short ones, within the limits. */
const stepped = (v: number, dir: 1 | -1, step: number, [lo, hi]: readonly [number, number]) => {
  const next = step === 1 ? v + dir : dir > 0 ? Math.floor(v / step) * step + step : Math.ceil(v / step) * step - step;
  return Math.min(hi, Math.max(lo, next));
};

export function SettingsPanel() {
  const s = useSettings();
  const [tab, setTab] = useState<Tab>(lastTab);
  if (!s) return null;
  return (
    <div className="grid gap-5 pt-1">
      {isStorageBlocked() && (
        <p role="status" className="m-0 flex gap-2.5 rounded-[14px] bg-rust/12 px-3.5 py-3 text-[14px] leading-snug">
          <TriangleAlert aria-hidden="true" className="mt-px size-4 shrink-0 text-rust" />
          This browser isn&apos;t saving Nook&apos;s data; it lasts until you close the tab.
        </p>
      )}

      <Tabs.Root
        value={tab}
        onValueChange={(v: Tab) => {
          lastTab = v;
          setTab(v);
        }}
        className="grid gap-6"
      >
        <Tabs.List aria-label="Settings sections" className="relative grid grid-cols-3 rounded-full bg-ink/8 p-1">
          <Tabs.Indicator className="absolute top-1 bottom-1 left-0 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] rounded-full bg-sheet shadow-[0_1px_2px_rgb(20_24_51/0.12),0_2px_8px_-2px_rgb(20_24_51/0.18)] transition-[translate,width] duration-200 ease-[var(--ease-out)]" />
          {TABS.map((t) => (
            <Tabs.Tab
              key={t.id}
              value={t.id}
              data-settings-tab={t.id}
              className="relative z-[1] h-9 rounded-full text-[15px] font-medium text-sheet-muted transition-[color,scale] duration-150 ease-[var(--ease-out)] hover:text-sheet-ink active:scale-[0.96] data-[active]:font-bold data-[active]:text-sheet-ink"
            >
              {t.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>

        <Tabs.Panel value="timer" className="grid gap-5 outline-none">
          <div className="grid grid-cols-3 gap-2">
            {LENGTHS.map(({ mode, label, step }) => (
              <Stepper
                key={mode}
                label={label}
                value={s.minutes[mode]}
                unit="min"
                onStep={(dir) => updateSettings({ minutes: { ...s.minutes, [mode]: stepped(s.minutes[mode], dir, step, LIMITS[mode]) } })}
                min={LIMITS[mode][0]}
                max={LIMITS[mode][1]}
              />
            ))}
          </div>
          <Row icon={Hourglass} label="Rounds before a long break" hint="Focus sessions in a row.">
            <MiniStepper
              label="rounds before a long break"
              value={s.roundsBeforeLongBreak}
              min={LIMITS.rounds[0]}
              max={LIMITS.rounds[1]}
              onChange={(v) => updateSettings({ roundsBeforeLongBreak: v })}
            />
          </Row>
          <p className="m-0 text-[13.5px] leading-snug text-sheet-muted">A running session keeps its length; changes start with the next one.</p>
        </Tabs.Panel>

        <Tabs.Panel value="session" className="grid gap-6 outline-none">
          <Group title="Between sessions">
            {FLOW.map((f) => (
              <SwitchRow key={f.key} icon={f.icon} label={f.label} hint={f.hint} checked={s[f.key]} onChange={(v) => updateSettings({ [f.key]: v })} />
            ))}
          </Group>
          <Group title="In the room">
            <SwitchRow
              icon={Sparkles}
              label="Fade the controls while focusing"
              checked={s.fadeWhileFocusing}
              onChange={(v) => updateSettings({ fadeWhileFocusing: v })}
            />
            <SwitchRow
              icon={Moon}
              label="Calm motion"
              hint="Stills the snow, the flicker and the steam. The room still changes with the session."
              checked={s.calmMotion}
              onChange={(v) => updateSettings({ calmMotion: v })}
            />
          </Group>
        </Tabs.Panel>

        <Tabs.Panel value="alerts" className="grid gap-6 outline-none">
          <Group title="When a session ends">
            <ChimeRow value={s.chime} />
            <NotificationRow on={s.notifications} />
          </Group>
          <ResetFooter />
        </Tabs.Panel>
      </Tabs.Root>
    </div>
  );
}

// ---- layout pieces ----

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-1" aria-label={title}>
      <h3 className="m-0 mb-1 text-[12px] font-bold tracking-[0.12em] text-sheet-muted uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Tile({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ink text-ochre">
      <Icon className="size-[18px]" strokeWidth={2.2} />
    </span>
  );
}

function Row({ icon, label, hint, id, children }: { icon: LucideIcon; label: string; hint?: React.ReactNode; id?: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-3 py-1.5">
      <Tile icon={icon} />
      <div className="min-w-0 flex-1">
        {id ? (
          <label htmlFor={id} className="block text-[16px] leading-tight font-medium">
            {label}
          </label>
        ) : (
          <span className="block text-[16px] leading-tight font-medium">{label}</span>
        )}
        {hint && <p className="m-0 mt-0.5 text-[13.5px] leading-snug text-sheet-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function SwitchRow(props: { icon: LucideIcon; label: string; hint?: React.ReactNode; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  const id = `set-${props.label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <Row icon={props.icon} label={props.label} hint={props.hint} id={id}>
      <SwitchPrimitive.Root
        id={id}
        checked={props.checked}
        disabled={props.disabled}
        onCheckedChange={(v) => props.onChange(v)}
        className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-ink/18 transition-colors duration-200 data-[checked]:bg-rust data-[disabled]:opacity-45"
      >
        <SwitchPrimitive.Thumb className="block size-[22px] translate-x-[3px] rounded-full bg-paper shadow-[0_1px_3px_rgb(20_24_51/0.35)] transition-transform duration-200 ease-[var(--ease-out)] data-[checked]:translate-x-[23px]" />
      </SwitchPrimitive.Root>
    </Row>
  );
}

const stepBtn =
  "grid size-8 place-items-center rounded-full bg-ink/8 transition-[background-color,scale] duration-150 hover:bg-ink/14 active:scale-[0.94] disabled:opacity-35 disabled:active:scale-100";

/** A big stepper card: the label, the minutes, − and + below. */
function Stepper({ label, value, unit, min, max, onStep }: { label: string; value: number; unit: string; min: number; max: number; onStep: (dir: 1 | -1) => void }) {
  return (
    <div role="group" aria-label={`${label} minutes`} className="grid justify-items-center gap-1.5 rounded-[16px] bg-ink/6 px-1 pt-2.5 pb-2">
      <span className="text-[13px] font-medium text-sheet-muted">{label}</span>
      <span className="font-display text-[28px] leading-none font-bold tabular-nums" aria-live="polite">
        {value}
        <span className="ml-0.5 font-sans text-[13px] font-medium text-sheet-muted">{unit}</span>
      </span>
      <span className="flex gap-2">
        <button type="button" aria-label={`Shorter ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onStep(-1)} className={stepBtn}>
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <button type="button" aria-label={`Longer ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onStep(1)} className={stepBtn}>
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </span>
    </div>
  );
}

function MiniStepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <span role="group" aria-label={label} className="flex items-center gap-1.5">
      <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className={stepBtn}>
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <span className="w-6 text-center font-display text-[20px] font-bold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={stepBtn}>
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </span>
  );
}

// ---- rows with their own states ----

function ChimeRow({ value }: { value: ChimeId }) {
  return (
    <div className="grid gap-2.5 py-1.5">
      <div className="flex items-center gap-3">
        <Tile icon={Bell} />
        <span id="chime-label" className="flex-1 text-[16px] leading-tight font-medium">
          Chime
        </span>
        <button
          type="button"
          disabled={value === "off"}
          onClick={() => chime.test(value)}
          className="h-8 rounded-full border border-ink/25 px-3.5 text-[14px] font-bold transition-[background-color,scale] duration-150 hover:bg-ink/8 active:scale-[0.96] disabled:opacity-35 disabled:active:scale-100"
        >
          Test
        </button>
      </div>
      <div role="radiogroup" aria-labelledby="chime-label" className="flex flex-wrap gap-1.5 pl-12">
        {CHIMES.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={value === id}
            onClick={() => updateSettings({ chime: id })}
            className="h-8 rounded-full border border-ink/20 px-3.5 text-[14px] font-medium transition-[background-color,color,border-color] duration-200 hover:bg-ink/8 aria-checked:border-rust aria-checked:bg-rust aria-checked:font-bold aria-checked:text-rust-ink"
          >
            {CHIME_LABELS[id]}
          </button>
        ))}
      </div>
    </div>
  );
}

type Permission = NotificationPermission | "unsupported";
const permissionNow = (): Permission => (typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported");

function NotificationRow({ on }: { on: boolean }) {
  const [perm, setPerm] = useState<Permission>(permissionNow);
  const change = async (v: boolean) => {
    updateSettings({ notifications: v });
    if (v && perm === "default") {
      try {
        setPerm(await Notification.requestPermission());
      } catch {
        setPerm(permissionNow());
      }
    }
  };
  const hint =
    perm === "unsupported" ? (
      "This browser can't show notifications."
    ) : perm === "denied" ? (
      <span className="text-rust">Notifications are blocked in your browser settings.</span>
    ) : (
      "Reaches you in another tab or app."
    );
  return <SwitchRow icon={BellRing} label="Notification" hint={hint} checked={on && perm === "granted"} disabled={perm === "unsupported" || perm === "denied"} onChange={change} />;
}

function ResetFooter() {
  const [asking, setAsking] = useState(false);
  return (
    // fixed height: the confirm swaps in without moving anything
    <footer className="flex h-[88px] items-start border-t border-sheet-line pt-4">
      {asking ? (
        <div className="grid w-full gap-2.5" role="group" aria-label="Reset settings">
          <p className="m-0 text-[14.5px] leading-snug">Reset every setting to its default? Your history, tasks and sounds stay.</p>
          <div className="flex gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => {
                resetSettings();
                setAsking(false);
              }}
              className="h-9 rounded-full bg-rust px-4 text-[14px] font-bold text-rust-ink transition-transform duration-150 active:scale-[0.96]"
            >
              Reset settings
            </button>
            <button type="button" onClick={() => setAsking(false)} className="h-9 rounded-full px-4 text-[14px] font-medium hover:bg-ink/8">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setAsking(true)} className="h-9 rounded-full px-1 text-[14.5px] font-medium text-sheet-muted underline decoration-sheet-line underline-offset-4 hover:text-sheet-ink">
          Reset to defaults…
        </button>
      )}
    </footer>
  );
}
