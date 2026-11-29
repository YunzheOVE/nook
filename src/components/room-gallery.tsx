"use client";
import { useState } from "react";
import { AVAILABLE_ROOMS, CATEGORIES, ROOMS, type Category } from "@/rooms";
import type { Sky } from "@/config";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CodeThumb } from "@/components/scene-canvas";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: string;
  onPick: (id: string) => void;
  sky: Sky;
};

export function RoomGallery({ open, onOpenChange, current, onPick, sky }: Props) {
  const [filter, setFilter] = useState<Category | "All">("All");
  const present = CATEGORIES.filter((c) => AVAILABLE_ROOMS.some((r) => r.category === c));
  const rooms = AVAILABLE_ROOMS.filter((r) => filter === "All" || r.category === filter);
  const coming = ROOMS.length - AVAILABLE_ROOMS.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gallery">
        <div className="gallery-head">
          <DialogTitle>Choose a room</DialogTitle>
          <DialogDescription className="sr-only">Each room brings its own view and sounds.</DialogDescription>
        </div>
        {present.length > 1 && (
          <div className="segmented" role="group" aria-label="Show rooms">
            {(["All", ...present] as const).map((c) => (
              <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>
                {c}
              </button>
            ))}
          </div>
        )}
        <div className="gallery-grid">
          {rooms.map((r) => (
            <button
              key={r.id}
              type="button"
              className="room-pick"
              aria-pressed={r.id === current}
              onClick={() => {
                onPick(r.id);
                onOpenChange(false);
              }}
            >
              <span className="room-pick-art">
                {r.code && <CodeThumb code={r.code} hybrid={r.hybrid} sky={sky} />}
                {r.id === current && <span className="room-pick-badge">Active</span>}
              </span>
              <span className="room-pick-name">{r.name}</span>
              <span className="room-pick-line">{r.line}</span>
            </button>
          ))}
        </div>
        {coming > 0 && <p className="gallery-note">{coming} more rooms are on their way.</p>}
      </DialogContent>
    </Dialog>
  );
}
