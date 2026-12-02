"use client";
// The Sounds panel body (owned by sounds-panel, PLAN §2.3, M5): two tabs under the same
// segmented control as Settings, so each view fits calmly. Mix: master volume, the room's
// presets as chips, one compact row per channel (icon, name and switch; slider with its value
// beside it) and pause-on-break as a footer. Music: the lo-fi track list, then your own file and
// link. Sound plays while it's open (the host hears about it through `panelOpenStore`).
import { useEffect, useId, useRef, useState } from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Slider } from "@base-ui/react/slider";
import { Switch } from "@base-ui/react/switch";
import { Tabs } from "@base-ui/react/tabs";
import { AudioLines, Bug, CloudRain, Coffee, FileAudio, Flame, Link2, Music2, RotateCw, TrainFront, Volume2, Waves, Wind, X } from "lucide-react";
import { DEFAULT_SOUNDS, type SoundId, type Sounds } from "@/core/schema";
import { embedUrl } from "@/lib/music-link";
import { MUSIC_TRACKS, musicTrack, type MusicTrackId } from "@/lib/music-tracks";
import { currentRoom, useSettings } from "@/store/nook";
import {
  applyPreset,
  retryChannel,
  roomSound,
  setCustomFile,
  setLevel,
  setMaster,
  setMusicLink,
  setMusicTrack,
  setPauseOnBreak,
  soundsStore,
  toggleChannel,
  useLoadState,
  useSounds,
} from "@/store/sounds";
import { panelOpenStore } from "../sound-host";
import { ON_LEVEL, activePreset, effective, isOn, linkState, pct } from "./sounds-mix";

const ICONS: Record<SoundId, typeof CloudRain> = {
  rain: CloudRain,
  fire: Flame,
  cafe: Coffee,
  brown: Waves,
  lofi: Music2,
  wind: Wind,
  train: TrainFront,
  crickets: Bug,
};

type Tab = "mix" | "music";
const TABS: { id: Tab; label: string }[] = [
  { id: "mix", label: "Mix" },
  { id: "music", label: "Music" },
];
let lastTab: Tab = "mix"; // the sheet reopens on the tab you left

/** Switches a channel on (at its last level, or a default if it was silent) or off. */
function setOn(sounds: Sounds, id: SoundId, on: boolean) {
  if (on === isOn(sounds, id)) return;
  if (sounds.off.includes(id)) toggleChannel(id);
  if (!on) toggleChannel(id);
  else if (sounds.levels[id] <= 0) setLevel(id, ON_LEVEL);
}

export function SoundsPanel() {
  const sounds = useSounds() ?? DEFAULT_SOUNDS;
  useSettings(); // the room comes from settings: re-render when it changes
  const room = roomSound(currentRoom());
  const load = useLoadState();
  const preset = activePreset(room, sounds);
  const [tab, setTab] = useState<Tab>(lastTab);
  const lofi = room.channels.some((c) => c.id === "lofi");

  useEffect(() => {
    panelOpenStore.set(true);
    return () => panelOpenStore.set(false);
  }, []);

  const slide = (id: SoundId, v: number) => {
    if (sounds.off.includes(id)) toggleChannel(id);
    setLevel(id, v);
  };

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(v: Tab) => {
        lastTab = v;
        setTab(v);
      }}
      className="grid gap-5 pt-1 pb-2"
    >
      <Tabs.List aria-label="Sounds sections" className="relative grid grid-cols-2 rounded-full bg-ink/8 p-1">
        <Tabs.Indicator className="absolute top-1 bottom-1 left-0 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] rounded-full bg-sheet shadow-[0_1px_2px_rgb(20_24_51/0.12),0_2px_8px_-2px_rgb(20_24_51/0.18)] transition-[translate,width] duration-200 ease-[var(--ease-out)]" />
        {TABS.map((t) => (
          <Tabs.Tab
            key={t.id}
            value={t.id}
            data-sounds-tab={t.id}
            className="relative z-[1] h-9 rounded-full text-[15px] font-medium text-sheet-muted transition-[color,scale] duration-150 ease-[var(--ease-out)] hover:text-sheet-ink active:scale-[0.96] data-[active]:font-bold data-[active]:text-sheet-ink"
          >
            {t.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>

      <Tabs.Panel value="mix" className="grid gap-5 outline-none">
        <Group label="Volume">
          <Row icon={Volume2} name="Master volume" on>
            <Level label="Master volume" value={sounds.master} onChange={setMaster} />
          </Row>
        </Group>

        <Group label="Mix">
          <div role="group" aria-label="Presets" className="flex flex-wrap gap-2">
            {room.presets.map((p) => (
              <Chip key={p.id} active={preset?.id === p.id} onClick={() => applyPreset(p.id)}>
                {p.label}
              </Chip>
            ))}
            {/* always there, so the chips never reflow; filled when the levels match no preset */}
            <span
              aria-hidden={preset !== null || undefined}
              data-active={preset === null}
              className="inline-flex h-9 items-center rounded-full border-[1.5px] border-dashed border-sheet-ink/35 px-3.5 text-[14px] text-sheet-muted transition-colors duration-200 data-[active=true]:border-solid data-[active=true]:border-sheet-ink data-[active=true]:bg-ochre data-[active=true]:font-semibold data-[active=true]:text-ink-deep"
            >
              Your mix
            </span>
          </div>
          <div className="grid gap-1.5">
            {room.channels.map((c) => {
              const failed = load.failed.includes(c.id);
              return (
                <Row key={c.id} icon={ICONS[c.id]} name={c.label} on={isOn(sounds, c.id)} toggle={(v) => setOn(sounds, c.id, v)} geo={`channel-${c.id}`}>
                  {failed ? (
                    <Failed text="Couldn't load" onRetry={() => retryChannel(c.id)} label={`Retry ${c.label}`} />
                  ) : (
                    <Level label={`${c.label} volume`} value={effective(sounds, c.id)} onChange={(v) => slide(c.id, v)} />
                  )}
                </Row>
              );
            })}
          </div>
        </Group>

        <div className="border-t border-sheet-line pt-3">
          <div className="flex min-h-11 items-center justify-between gap-3 text-[15px]">
            <span aria-hidden="true">Pause sounds on breaks</span>
            <Toggle checked={sounds.pauseOnBreak} onChange={setPauseOnBreak} label="Pause sounds on breaks" />
          </div>
        </div>
      </Tabs.Panel>

      <Tabs.Panel value="music" className="grid gap-5 outline-none">
        {lofi && (
          <Group label="Lo-fi track">
            <TrackPicker
              value={sounds.musicTrack}
              playing={isOn(sounds, "lofi")}
              onPick={(id) => {
                setMusicTrack(id);
                setOn(soundsStore.get(), "lofi", true); // picking a track means wanting to hear it
              }}
            />
          </Group>
        )}
        <Group label="Your own">
          <OwnFile file={load.file} volume={sounds.custom} />
          <LinkField link={sounds.musicLink} failed={load.failed.includes("link")} />
        </Group>
      </Tabs.Panel>
    </Tabs.Root>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section aria-label={label} className="grid gap-2.5">
      <h3 className="m-0 text-[12px] font-bold tracking-[0.08em] text-sheet-muted uppercase">{label}</h3>
      {children}
    </section>
  );
}

const tile =
  "grid size-9 place-items-center rounded-[10px] border-[1.5px] border-sheet-ink/80 bg-paper text-sheet-ink transition-colors duration-200 ease-[var(--ease-out)] group-data-[on=true]:bg-ink group-data-[on=true]:text-ochre";

/**
 * One item on a two-line grid: the icon tile, name and switch on top; the control below,
 * starting under the name. Every row has the same rhythm, so icons, names, sliders and values
 * line up down the sheet.
 */
function Row(props: { icon: typeof CloudRain; name: string; on: boolean; toggle?: (on: boolean) => void; geo?: string; children: React.ReactNode }) {
  const { icon: Icon, name, on, toggle, geo, children } = props;
  return (
    <div data-geo={geo} data-on={on} className="group grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-3 py-1">
      <span aria-hidden="true" className={tile}>
        <Icon className="size-[17px]" strokeWidth={2.2} />
      </span>
      <div className="flex h-9 min-w-0 items-center justify-between gap-3">
        <span className="truncate text-[15px] font-semibold">{name}</span>
        {toggle && <Toggle checked={on} onChange={toggle} label={`${name} on`} />}
      </div>
      <div className="col-start-2 min-w-0">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Switch.Root
      checked={checked}
      onCheckedChange={(v) => onChange(v)}
      aria-label={label}
      className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-[1.5px] border-sheet-ink bg-sheet-line/60 transition-colors duration-200 after:absolute after:-inset-2 data-[checked]:bg-ink"
    >
      <Switch.Thumb className="block size-5 translate-x-[3px] rounded-full border-[1.5px] border-sheet-ink bg-paper shadow-[0_1px_0_rgb(20_24_51/0.35)] transition-[translate,background-color] duration-200 ease-[var(--ease-out)] data-[checked]:translate-x-[21px] data-[checked]:border-ochre data-[checked]:bg-ochre" />
    </Switch.Root>
  );
}

/** A slider with its value beside it, right-aligned in tabular figures; one 36 px line. */
function Level({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex h-9 items-center gap-3">
      <Slider.Root
        className="min-w-0 flex-1"
        value={Math.round(value * 100)}
        min={0}
        max={100}
        onValueChange={(v) => onChange((Array.isArray(v) ? v[0] : v) / 100)}
        thumbAlignment="edge"
      >
        <Slider.Control className="flex h-9 w-full touch-none items-center select-none">
          <Slider.Track className="relative h-[5px] w-full rounded-full bg-sheet-line">
            <Slider.Indicator className="rounded-full bg-ink" />
            <Slider.Thumb
              getAriaLabel={() => label}
              className="block size-[18px] rounded-full border-[1.5px] border-sheet-ink bg-paper shadow-[0_1px_0_rgb(20_24_51/0.35)] transition-[scale] duration-150 ease-[var(--ease-out)] after:absolute after:-inset-3 active:scale-110 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ochre"
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <span aria-hidden="true" className="w-[4.5ch] shrink-0 text-right text-[13px] text-sheet-muted tabular-nums">
        {pct(value)}
      </span>
    </div>
  );
}

/** Takes the slider's place, same height, so the rows below never move. */
function Failed({ text, label, onRetry }: { text: string; label: string; onRetry: () => void }) {
  return (
    <div role="status" className="flex h-9 items-center justify-between gap-3 text-[14px] text-rust">
      <span>{text}</span>
      <button
        type="button"
        onClick={onRetry}
        aria-label={label}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border-[1.5px] border-sheet-ink px-3 text-[14px] font-semibold text-sheet-ink transition-[background-color,scale] duration-150 ease-[var(--ease-out)] hover:bg-ink/8 active:scale-[0.97]"
      >
        <RotateCw aria-hidden="true" className="size-3.5" />
        Retry
      </button>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="inline-flex h-9 items-center rounded-full border-[1.5px] border-sheet-ink/70 px-3.5 text-[14px] font-medium transition-[background-color,border-color,scale] duration-200 hover:bg-ink/8 active:scale-[0.97] aria-pressed:border-sheet-ink aria-pressed:bg-ochre aria-pressed:font-semibold aria-pressed:text-ink-deep"
    >
      {children}
    </button>
  );
}

/** The lo-fi tracks as a list of radio rows (arrow keys move between them), not a native select. */
function TrackPicker({ value, playing, onPick }: { value: string; playing: boolean; onPick: (id: MusicTrackId) => void }) {
  const track = musicTrack(value);
  return (
    <div className="grid gap-2">
      <RadioGroup
        value={track.id}
        onValueChange={(v) => onPick(musicTrack(v).id)}
        aria-label="Music track"
        className="grid overflow-hidden rounded-[14px] border border-sheet-line bg-white/55"
      >
        {MUSIC_TRACKS.map((t) => (
          <Radio.Root
            key={t.id}
            value={t.id}
            data-track={t.id}
            aria-label={t.name}
            className="group flex min-h-14 w-full items-center gap-3 border-b border-sheet-line px-3.5 py-2 text-left outline-none transition-[background-color] duration-150 ease-[var(--ease-out)] last:border-b-0 hover:bg-ink/5 focus-visible:bg-ink/8 active:bg-ink/10 data-[checked]:bg-ochre/25"
          >
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="truncate text-[15px] font-semibold text-sheet-ink">{t.name}</span>
              <span className="truncate text-[13px] text-sheet-muted">
                {t.style} · {t.artist}
              </span>
            </span>
            <span className="grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-sheet-ink/60 bg-paper transition-colors duration-150 group-data-[checked]:border-sheet-ink group-data-[checked]:bg-ink">
              <Radio.Indicator className="size-2 rounded-full bg-ochre data-[unchecked]:hidden" />
            </span>
          </Radio.Root>
        ))}
      </RadioGroup>
      <p className="m-0 text-[13px] text-sheet-muted">{playing ? "Plays at the Lo-fi level in Mix." : "Lo-fi is off in Mix; picking a track turns it on."}</p>
    </div>
  );
}

function OwnFile({ file, volume }: { file: { name: string; ok: boolean } | null; volume: number }) {
  const input = useRef<HTMLInputElement>(null);
  const remove = () => {
    setCustomFile(null);
    if (input.current) input.current.value = "";
  };
  return (
    <div data-geo="own-file" data-on={!!file?.ok} className="group grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-3 py-1">
      <span aria-hidden="true" className={tile}>
        <FileAudio className="size-[17px]" strokeWidth={2.2} />
      </span>
      <div className="flex h-9 min-w-0 items-center justify-between gap-3">
          <span className="truncate text-[15px] font-semibold">{file?.name ?? "Your own audio file"}</span>
          {file ? (
            <button type="button" onClick={remove} aria-label={`Remove ${file.name}`} className="grid size-9 shrink-0 place-items-center rounded-full transition-[background-color,scale] duration-150 ease-[var(--ease-out)] hover:bg-ink/8 active:scale-[0.94]">
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="inline-flex h-8 shrink-0 items-center rounded-full border-[1.5px] border-sheet-ink/70 px-3 text-[14px] font-medium transition-[background-color,scale] duration-150 ease-[var(--ease-out)] hover:bg-ink/8 active:scale-[0.97]"
            >
              Choose file
            </button>
          )}
      </div>
      <div className="col-start-2 min-w-0">
        {file && !file.ok && <p role="status" className="m-0 text-[14px] text-rust">That file can&apos;t be played here</p>}
        {file?.ok && <Level label="Your audio volume" value={volume} onChange={(v) => soundsStore.set({ ...soundsStore.get(), custom: v })} />}
        {!file && <p className="m-0 text-[13px] text-sheet-muted">Plays for this visit only.</p>}
      </div>
      <input ref={input} type="file" accept="audio/*" hidden aria-hidden="true" tabIndex={-1} onChange={(e) => setCustomFile(e.target.files?.[0] ?? null)} />
    </div>
  );
}

function LinkField({ link, failed }: { link: string; failed: boolean }) {
  const id = useId();
  const state = linkState(link, embedUrl(link) !== null, failed);
  const note = {
    empty: "Plays in a small player in the corner, with its own volume.",
    ok: "Plays in a small player in the corner, with its own volume.",
    invalid: "That isn't a YouTube or Spotify link Nook can play.",
    failed: "That link won't play here.",
  }[state];
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="sr-only">
        YouTube or Spotify link
      </label>
      <div className="flex h-11 items-center gap-2 rounded-[12px] border-[1.5px] border-sheet-ink/70 bg-paper px-3 focus-within:border-sheet-ink aria-[invalid=true]:border-rust" aria-invalid={state === "invalid"}>
        {state === "ok" ? <AudioLines aria-hidden="true" className="size-4 shrink-0" /> : <Link2 aria-hidden="true" className="size-4 shrink-0 text-sheet-muted" />}
        <input
          id={id}
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste a YouTube or Spotify link…"
          value={link}
          aria-invalid={state === "invalid" || state === "failed" || undefined}
          aria-describedby={`${id}-note`}
          onChange={(e) => setMusicLink(e.target.value)}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-sheet-ink outline-none placeholder:text-sheet-muted"
        />
      </div>
      {/* one line, fixed height: the note swaps its text, never its size */}
      <div className="flex min-h-9 items-center justify-between gap-3">
        <p id={`${id}-note`} data-error={state === "invalid" || state === "failed"} className="m-0 text-[13px] text-sheet-muted data-[error=true]:text-rust">
          {note}
        </p>
        {state === "failed" && (
          <button
            type="button"
            onClick={() => retryChannel("link")}
            aria-label="Retry the link"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-sheet-ink px-3.5 text-[14px] font-semibold transition-[background-color,scale] duration-150 hover:bg-ink/8 active:scale-[0.97]"
          >
            <RotateCw aria-hidden="true" className="size-3.5" />
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
