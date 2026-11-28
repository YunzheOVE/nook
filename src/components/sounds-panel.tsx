"use client";
import { SOUND_LABELS, SOUND_PRESETS, type SoundId, type SoundSettings } from "@/config";
import { embedUrl } from "@/lib/music-link";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sounds: SoundSettings;
  onChange: (next: SoundSettings) => void;
  fileName: string | null;
  onFile: (file: File | null) => void;
};

const pct = (v: number) => `${Math.round(v * 100)}%`;

function Level({ id, label, value, onValue }: { id: string; label: string; value: number; onValue: (v: number) => void }) {
  return (
    <Field>
      <div className="flex items-baseline justify-between">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <span className="text-sm text-muted-foreground tabular-nums">{pct(value)}</span>
      </div>
      <Slider
        id={id}
        aria-label={label}
        min={0}
        max={100}
        value={[Math.round(value * 100)]}
        onValueChange={(v) => onValue((Array.isArray(v) ? v[0] : v) / 100)}
      />
    </Field>
  );
}

export function SoundsPanel({ open, onOpenChange, sounds, onChange, fileName, onFile }: Props) {
  const setLevel = (id: SoundId, v: number) => onChange({ ...sounds, levels: { ...sounds.levels, [id]: v } });
  const linkOk = sounds.musicLink === "" || embedUrl(sounds.musicLink) !== null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading text-xl">Sounds</SheetTitle>
          <SheetDescription>Made in your browser, so they work offline. They fade in when a session starts.</SheetDescription>
        </SheetHeader>

        <FieldGroup className="px-4 pb-6">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Presets">
            {SOUND_PRESETS.map((p) => (
              <Button key={p.name} variant="outline" size="sm" onClick={() => onChange({ ...sounds, levels: p.levels })}>
                {p.name}
              </Button>
            ))}
          </div>

          <Level id="master" label="Overall volume" value={sounds.master} onValue={(v) => onChange({ ...sounds, master: v })} />
          <FieldSeparator />
          {(Object.keys(SOUND_LABELS) as SoundId[]).map((id) => (
            <Level key={id} id={`sound-${id}`} label={SOUND_LABELS[id]} value={sounds.levels[id]} onValue={(v) => setLevel(id, v)} />
          ))}

          <FieldSeparator />
          <Field>
            <FieldLabel htmlFor="own-file">Your own audio</FieldLabel>
            <Input id="own-file" type="file" accept="audio/*" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
            <FieldDescription>
              {fileName ? `Playing ${fileName} on a loop.` : "An MP3 or other audio file from your computer. Choose it again on your next visit."}
            </FieldDescription>
          </Field>
          {fileName && (
            <Level id="custom" label="Your audio" value={sounds.custom} onValue={(v) => onChange({ ...sounds, custom: v })} />
          )}

          <Field data-invalid={!linkOk || undefined}>
            <FieldLabel htmlFor="music-link">YouTube or Spotify link</FieldLabel>
            <Input
              id="music-link"
              name="music-link"
              type="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://www.youtube.com/watch?v=…"
              value={sounds.musicLink}
              aria-invalid={!linkOk || undefined}
              onChange={(e) => onChange({ ...sounds, musicLink: e.target.value })}
            />
            <FieldDescription>
              {linkOk
                ? "Opens a small player in the corner. Use its own controls for volume."
                : "That link isn't a YouTube video or playlist, or a Spotify track, album or playlist."}
            </FieldDescription>
          </Field>
        </FieldGroup>
      </SheetContent>
    </Sheet>
  );
}
