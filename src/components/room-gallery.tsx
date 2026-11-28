"use client";
import { useState } from "react";
import { AVAILABLE_ROOMS, ROOMS, type Category } from "@/rooms";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: string;
  onPick: (id: string) => void;
};

const CATEGORIES: Category[] = ["Cities", "Nature", "Wonder"];

export function RoomGallery({ open, onOpenChange, current, onPick }: Props) {
  const [filter, setFilter] = useState<Category | "All">("All");
  const present = CATEGORIES.filter((c) => AVAILABLE_ROOMS.some((r) => r.category === c));
  const rooms = AVAILABLE_ROOMS.filter((r) => filter === "All" || r.category === filter);
  const coming = ROOMS.length - AVAILABLE_ROOMS.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gallery">
        <div className="gallery-head">
          <DialogTitle>Rooms</DialogTitle>
          <DialogDescription>Pick where you study. Each room changes as you focus and brings its own sounds.</DialogDescription>
        </div>
        {present.length > 1 && (
          <div className="gallery-filters" role="group" aria-label="Show rooms">
            {(["All", ...present] as const).map((c) => (
              <button key={c} type="button" className="filter" aria-pressed={filter === c} onClick={() => setFilter(c)}>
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
                {/* eslint-disable-next-line @next/next/no-img-element -- small local art, already compressed */}
                <img src={r.art} alt="" loading="lazy" decoding="async" />
                {r.id === current && <span className="room-pick-badge">Active</span>}
              </span>
              <span className="room-pick-name">{r.name}</span>
              <span className="room-pick-line">{r.line} as you focus</span>
            </button>
          ))}
        </div>
        {coming > 0 && <p className="gallery-note">{coming} more rooms are on their way.</p>}
      </DialogContent>
    </Dialog>
  );
}
