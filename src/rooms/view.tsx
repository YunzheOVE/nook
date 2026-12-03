"use client";
// The room on screen (owned by the cabin feature, PLAN §6b, M4): the current room printed by
// the engine, and its touchable objects. A tap or click on an object toggles it (hit testing
// on the room), each object has a faint marker that is also its keyboard chip, and a tap
// anywhere else only wakes the faded controls (nook-app listens for that, and passes `away`
// down so markers fade with the controls). If the canvas can't start, the flat placeholder
// room stands in.
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { DEFAULT_PET, PET_META, type PetKind } from "@/core/pet";
import type { RoomId } from "@/core/room-alias";
import { decorStore } from "@/store/decor";
import { currentRoom, sessionStore, settingsStore, useSettings } from "@/store/nook";
import { isOn, objectsIn, objectsStore, toggleObject, useObjects } from "@/store/objects";
import { petStore, usePet } from "@/store/pet";
import { RoomPlaceholder } from "@/ui/room-placeholder";
import { hitTest } from "./engine/hit";
import { mountRoom } from "./engine/loop";
import { ROOMS } from "./index";
import type { RoomDef, RoomLayout, RoomObject } from "./types";

const roomOf = (id: RoomId): RoomDef => ROOMS[id] ?? ROOMS.cabin!;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function visibleObjects(room: RoomDef, pet: PetKind): RoomObject[] {
  const out: RoomObject[] = [];
  for (const o of room.objects) {
    if (o.id === "pet") {
      if (pet === "off") continue;
      const meta = PET_META[pet];
      out.push({ ...o, label: meta.label, on: meta.on, off: meta.off });
    } else {
      out.push(o);
    }
  }
  return out;
}

export function RoomView({ away }: { away: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const [layout, setLayout] = useState<RoomLayout | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const settings = useSettings();
  const pet = usePet() ?? DEFAULT_PET;
  const roomId = settings ? currentRoom() : "cabin";
  const room = roomOf(roomId);
  const activeObjects = visibleObjects(room, pet);

  useEffect(() => {
    const stop = mountRoom(canvas.current!, {
      room: () => roomOf(currentRoom()),
      session: () => sessionStore.get(),
      objects: () => objectsIn(objectsStore.get(), currentRoom()),
      calm: () => settingsStore.get().calmMotion || reducedMotion(),
      pet: () => petStore.get(),
      decor: () => decorStore.get(),
      onLayout: setLayout,
    });
    if (!stop) {
      setFailed(true);
      return;
    }
    return stop;
  }, []);

  if (failed) return <RoomPlaceholder />;

  const at = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return layout ? hitTest(layout, activeObjects, e.clientX - r.left, e.clientY - r.top) : undefined;
  };
  return (
    <div
      className="absolute inset-0"
      data-room={room.id}
      style={{ cursor: hover ? "pointer" : undefined }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const id = at(e)?.id ?? null;
        if (id !== hover) setHover(id);
      }}
      onPointerLeave={() => setHover(null)}
      onClick={(e) => {
        if (e.target !== canvas.current) return; // markers handle their own clicks
        const hit = at(e);
        if (hit) toggleObject(roomId, hit.id);
      }}
    >
      <canvas ref={canvas} className="absolute inset-0 block size-full" aria-hidden="true" />
      {layout && <Markers objects={activeObjects} roomId={roomId} layout={layout} hover={hover} away={away} />}
    </div>
  );
}

/** One faint marker per object: always shown on touch screens, with the controls on desktop. */
function Markers({ objects: list, roomId, layout, hover, away }: { objects: RoomObject[]; roomId: RoomId; layout: RoomLayout; hover: string | null; away: boolean }) {
  const objects = useObjects();
  return (
    <div data-away={away} className="pointer-events-none absolute inset-0 z-[5] [@media(pointer:coarse)]:!opacity-100">
      {list.map((o) => {
        const mark = layout.anchors[`${o.anchor}Mark`] ?? layout.anchors[o.anchor];
        if (!mark) return null;
        const on = objects ? isOn(objects, roomId, o.id) : o.initial;
        return <Marker key={o.id} object={o} x={mark.x + mark.w / 2} y={mark.y + mark.h / 2} w={layout.w} on={on} lit={hover === o.id} onToggle={() => toggleObject(roomId, o.id)} />;
      })}
    </div>
  );
}

function Marker({ object, x, y, w, on, lit, onToggle }: { object: RoomObject; x: number; y: number; w: number; on: boolean; lit: boolean; onToggle: () => void }) {
  const action = on ? object.off : object.on;
  // the label centres on its marker but stays 8 px inside the room at either edge (a stove by
  // the left edge of a 320 px phone)
  const shift = `translateX(clamp(${8 - x}px, -50%, calc(${w - 8 - x}px - 100%)))`;
  return (
    <button
      type="button"
      data-object={object.id}
      data-on={on}
      data-lit={lit}
      aria-pressed={on}
      aria-label={`${object.label}: ${action}`}
      onClick={onToggle}
      className="group pointer-events-auto absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-offset-0"
      style={{ left: x, top: y }}
    >
      <span
        aria-hidden="true"
        className="block size-3.5 rounded-full border-[1.5px] border-[#efe6d2]/70 bg-[#efe6d2]/15 shadow-[0_0_0_3px_rgb(10_12_30/0.25)] transition-[scale,background-color,border-color,box-shadow] duration-200 ease-[var(--ease-out)] group-hover:scale-125 group-hover:border-[#efe6d2] group-hover:bg-[#e2a145]/70 group-focus-visible:scale-125 group-focus-visible:bg-[#e2a145]/70 group-active:scale-90 group-active:duration-100 group-data-[lit=true]:scale-125 group-data-[lit=true]:border-[#efe6d2] group-data-[lit=true]:bg-[#e2a145]/70 group-data-[on=true]:border-[#efe6d2] group-data-[on=true]:bg-[#e2a145] group-data-[on=true]:shadow-[0_0_0_3px_rgb(10_12_30/0.25),0_0_14px_3px_rgb(226_161_69/0.6)] group-data-[lit=true]:group-active:scale-90"
      />
      <span
        aria-hidden="true"
        className="glass pointer-events-none absolute bottom-full left-1/2 mb-1 translate-y-1 rounded-full px-2.5 py-1 text-[13px] leading-none font-medium whitespace-nowrap opacity-0 transition-[opacity,translate] duration-200 ease-[var(--ease-out)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 group-data-[lit=true]:translate-y-0 group-data-[lit=true]:opacity-100"
        style={{ transform: shift }}
      >
        {action}
      </span>
    </button>
  );
}
