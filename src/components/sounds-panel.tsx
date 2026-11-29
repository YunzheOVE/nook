"use client";
import { useRef } from "react";
import { AudioLines, Bug, CloudRain, Coffee, FileAudio, Flame, Music2, TrainFront, Waves, Wind, X } from "lucide-react";
import { switchSound, type SoundId, type SoundSettings } from "@/config";
import { embedUrl } from "@/lib/music-link";
import { MUSIC_TRACKS, musicTrack } from "@/lib/music-tracks";
import type { Room } from "@/rooms";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room: Room;
  sounds: SoundSettings;
  onChange: (next: SoundSettings) => void;
  fileName: string | null;
  onFile: (file: File | null) => void;
};

const ICONS: Record<SoundId, typeof CloudRain> = {
  rain: CloudRain, fire: Flame, cafe: Coffee, brown: Waves, lofi: Music2, wind: Wind, train: TrainFront, crickets: Bug,
};
const pct = (v: number) => `${Math.round(v * 100)}%`;
const toPct = (v: number | readonly number[]) => (Array.isArray(v) ? v[0] : (v as number)) / 100;

export function SoundsPanel({ open, onOpenChange, room, sounds, onChange, fileName, onFile }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const isOn = (id: SoundId) => !sounds.off.includes(id) && sounds.levels[id] > 0;
  const effective = (id: SoundId) => (sounds.off.includes(id) ? 0 : sounds.levels[id]);
  const activePreset = room.presets.find((p) => room.channels.every((c) => Math.abs(p.levels[c.id] - effective(c.id)) < 0.01));
  const linkOk = sounds.musicLink === "" || embedUrl(sounds.musicLink) !== null;
  const selectedMusic = musicTrack(sounds.musicTrack);

  const setLevel = (id: SoundId, v: number) =>
    onChange({ ...sounds, levels: { ...sounds.levels, [id]: v }, off: sounds.off.filter((x) => x !== id) });
  const setOn = (id: SoundId, on: boolean) => onChange(switchSound(sounds, id, on));

  return (
    <Sheet modal={false} disablePointerDismissal open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="drawer overflow-y-auto">
        <div className="drawer-head">
          <SheetTitle>Ambient sounds</SheetTitle>
          <SheetDescription className="sr-only">Mix the sounds of {room.name}. They fade in when you start.</SheetDescription>
        </div>

        <div className="drawer-section">
          <div className="row-between">
            <label className="drawer-label" htmlFor="master">Master volume</label>
            <span className="value">{pct(sounds.master)}</span>
          </div>
          <Slider id="master" aria-label="Master volume" min={0} max={100} value={[Math.round(sounds.master * 100)]} onValueChange={(v) => onChange({ ...sounds, master: toPct(v) })} />
        </div>

        <div className="drawer-section">
          <p className="drawer-label" id="presets-label">Presets</p>
          <div className="chips" role="group" aria-labelledby="presets-label">
            {room.presets.map((p) => (
              <button
                key={p.name}
                type="button"
                className="chip"
                aria-pressed={activePreset?.name === p.name}
                onClick={() => onChange({ ...sounds, levels: { ...sounds.levels, ...p.levels }, off: [] })}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="drawer-section channels">
          {room.channels.map(({ id, label }) => {
            const Icon = ICONS[id];
            const channelLabel = id === "lofi" ? "Lo-fi music" : label;
            return (
              <div key={id} className="channel" data-on={isOn(id)}>
                <span className="channel-icon" aria-hidden="true"><Icon /></span>
                <div className="channel-body">
                  <div className="row-between">
                    <label className="channel-name" htmlFor={`sound-${id}`}>{channelLabel}</label>
                    <Switch checked={isOn(id)} onCheckedChange={(v) => setOn(id, v)} aria-label={`${channelLabel} on`} />
                  </div>
                  <div className="row-between">
                    <Slider id={`sound-${id}`} aria-label={`${channelLabel} volume`} min={0} max={100} value={[Math.round(effective(id) * 100)]} onValueChange={(v) => setLevel(id, toPct(v))} />
                    <span className="value">{pct(effective(id))}</span>
                  </div>
                  {id === "lofi" && (
                    <div className="music-track-picker">
                      <label className="sr-only" htmlFor="music-track">Choose a music track</label>
                      <select id="music-track" value={selectedMusic.id} onChange={(e) => {
                        onChange({ ...switchSound(sounds, "lofi", true), musicTrack: musicTrack(e.target.value).id });
                      }}>
                        {MUSIC_TRACKS.map((track) => (
                          <option key={track.id} value={track.id}>{track.name}</option>
                        ))}
                      </select>
                      <p className="music-track-meta">{selectedMusic.style} · {selectedMusic.artist}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="drawer-section">
          <div className="row-between">
            <label className="drawer-label plain" htmlFor="pause-breaks">Pause sounds during breaks</label>
            <Switch id="pause-breaks" checked={sounds.pauseOnBreak} onCheckedChange={(v) => onChange({ ...sounds, pauseOnBreak: v })} />
          </div>
        </div>

        <div className="drawer-section">
          <p className="drawer-label">Your music</p>
          <div className="channel" data-on={!!fileName}>
            <span className="channel-icon" aria-hidden="true"><FileAudio /></span>
            <div className="channel-body">
              <div className="row-between">
                <span className="channel-name truncate">{fileName ?? "Your own audio file"}</span>
                {fileName ? (
                  <button type="button" className="icon-button" aria-label={`Remove ${fileName}`} onClick={() => { onFile(null); if (fileInput.current) fileInput.current.value = ""; }}>
                    <X aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" className="text-button" onClick={() => fileInput.current?.click()}>Choose file</button>
                )}
              </div>
              {fileName && (
                <div className="row-between">
                  <Slider aria-label="Your audio volume" min={0} max={100} value={[Math.round(sounds.custom * 100)]} onValueChange={(v) => onChange({ ...sounds, custom: toPct(v) })} />
                  <span className="value">{pct(sounds.custom)}</span>
                </div>
              )}
            </div>
            <input ref={fileInput} type="file" accept="audio/*" hidden onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
          </div>
          <label className="sr-only" htmlFor="music-link">YouTube or Spotify link</label>
          <div className="link-row">
            <AudioLines aria-hidden="true" />
            <input
              id="music-link"
              name="music-link"
              className="link-field"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="Paste a YouTube or Spotify link…"
              value={sounds.musicLink}
              aria-invalid={!linkOk || undefined}
              aria-describedby="music-link-note"
              onChange={(e) => onChange({ ...sounds, musicLink: e.target.value })}
            />
          </div>
          <p className="field-note" id="music-link-note" data-error={!linkOk}>
            {linkOk ? "Plays in a small player in the corner, with its own volume." : "That isn't a YouTube or Spotify link Nook can play."}
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
