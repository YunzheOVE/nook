/** A small, locally hosted instrumental library. The old pad remains an option. */
export const MUSIC_TRACKS = [
  { id: "cat-cafe", name: "Cat Café", style: "Lo-fi hip-hop", artist: "TAD", url: "/sounds/music/cat-cafe.mp3" },
  { id: "moonlit-piano", name: "Moonlit Piano", style: "Slow, gentle instrumental", artist: "Nook original", url: "/sounds/music/moonlit-piano.wav" },
  { id: "golden-hour", name: "Golden Hour", style: "Soft beats & electric piano", artist: "Nook original", url: "/sounds/music/golden-hour.wav" },
  { id: "blue-hour-jazz", name: "Blue Hour Jazz", style: "Mellow jazz & brushed rhythm", artist: "Nook original", url: "/sounds/music/blue-hour-jazz.wav" },
  { id: "ambient-pad", name: "Ambient Pad", style: "Beatless original warm lo-fi", artist: "Nook original", url: null },
] as const;

export type MusicTrackId = (typeof MUSIC_TRACKS)[number]["id"];
export const DEFAULT_MUSIC_TRACK: MusicTrackId = "cat-cafe";

export function musicTrack(id: unknown) {
  return MUSIC_TRACKS.find((track) => track.id === id) ?? MUSIC_TRACKS[0];
}
