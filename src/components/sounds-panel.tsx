"use client";
import { useRef } from "react";
import { AudioLines, CloudRain, Coffee, FileAudio, Flame, Music2, Volume2, Waves, X } from "lucide-react";
import { SOUND_LABELS, SOUND_PRESETS, type SoundId, type SoundSettings } from "@/config";
import { embedUrl } from "@/lib/music-link";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sounds: SoundSettings;
  onChange: (next: SoundSettings) => void;
  fileName: string | null;
  onFile: (file: File | null) => void;
};

const ICONS: Record<SoundId, typeof CloudRain> = { rain: CloudRain, fire: Flame, cafe: Coffee, brown: Waves, lofi: Music2 };
const pct = (v: number) => `${Math.round(v * 100)}%`;
const sameMix = (a: Record<SoundId, number>, b: Record<SoundId, number>) =>
  (Object.keys(a) as SoundId[]).every((k) => Math.abs(a[k] - b[k]) < 0.01);

function SoundRow({ id, label, icon: Icon, value, onValue }: { id: string; label: string; icon: typeof CloudRain; value: number; onValue: (v: number) => void }) {
  return (
    <div className="sound-row">
      <span className="tile" data-on={value > 0} aria-hidden="true">
        <Icon />
      </span>
      <label className="row-label" htmlFor={id}>{label}</label>
      <span className="row-value" style={{ alignSelf: "end" }}>{value > 0 ? pct(value) : "Off"}</span>
      <Slider
        id={id}
        aria-label={label}
        min={0}
        max={100}
        value={[Math.round(value * 100)]}
        onValueChange={(v) => onValue((Array.isArray(v) ? v[0] : v) / 100)}
      />
    </div>
  );
}

export function SoundsPanel({ open, onOpenChange, sounds, onChange, fileName, onFile }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const setLevel = (id: SoundId, v: number) => onChange({ ...sounds, levels: { ...sounds.levels, [id]: v } });
  const linkOk = sounds.musicLink === "" || embedUrl(sounds.musicLink) !== null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="panel overflow-y-auto">
        <div className="panel-head">
          <SheetTitle>Sounds</SheetTitle>
          <SheetDescription>Made in your browser, so they work offline. They fade in when you start.</SheetDescription>
        </div>

        <p className="group-label" id="mix-label">Mixes</p>
        <div className="choices" role="group" aria-labelledby="mix-label">
          {SOUND_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              className="choice"
              aria-pressed={sameMix(p.levels, sounds.levels)}
              onClick={() => onChange({ ...sounds, levels: p.levels })}
            >
              {p.name}
            </button>
          ))}
        </div>

        <p className="group-label">Volume</p>
        <div className="group">
          <SoundRow id="master" label="Overall" icon={Volume2} value={sounds.master} onValue={(v) => onChange({ ...sounds, master: v })} />
        </div>

        <p className="group-label">Sounds</p>
        <div className="group">
          {(Object.keys(SOUND_LABELS) as SoundId[]).map((id) => (
            <SoundRow key={id} id={`sound-${id}`} label={SOUND_LABELS[id]} icon={ICONS[id]} value={sounds.levels[id]} onValue={(v) => setLevel(id, v)} />
          ))}
        </div>

        <p className="group-label">Your music</p>
        <div className="group">
          <div className="row">
            <span className="tile" data-on={!!fileName} aria-hidden="true">
              <FileAudio />
            </span>
            <span className="row-text file-chip">
              <span className="row-label">{fileName ?? "Your own audio file"}</span>
            </span>
            {fileName ? (
              <button type="button" className="step" aria-label={`Remove ${fileName}`} onClick={() => { onFile(null); if (fileInput.current) fileInput.current.value = ""; }}>
                <X />
              </button>
            ) : (
              <button type="button" className="text-button" onClick={() => fileInput.current?.click()}>
                Choose file
              </button>
            )}
            <input ref={fileInput} type="file" accept="audio/*" hidden onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
          </div>
          {fileName && (
            <SoundRow id="custom" label="Its volume" icon={AudioLines} value={sounds.custom} onValue={(v) => onChange({ ...sounds, custom: v })} />
          )}
          <div className="row" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
            <label className="row-label" htmlFor="music-link">YouTube or Spotify link</label>
            <input
              id="music-link"
              name="music-link"
              className="link-field"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="Paste a video, playlist or album link…"
              value={sounds.musicLink}
              aria-invalid={!linkOk || undefined}
              aria-describedby="music-link-note"
              onChange={(e) => onChange({ ...sounds, musicLink: e.target.value })}
            />
          </div>
        </div>
        <p className="field-note" id="music-link-note" data-error={!linkOk}>
          {linkOk
            ? fileName
              ? "Your file loops while a session runs. Choose it again on your next visit."
              : "A link opens a small player in the corner, with its own volume."
            : "That isn't a YouTube video or playlist, or a Spotify track, album or playlist."}
        </p>
      </SheetContent>
    </Sheet>
  );
}
