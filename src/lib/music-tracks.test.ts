import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULT_SOUNDS, switchSound } from "../config.ts";
import { DEFAULT_MUSIC_TRACK, MUSIC_TRACKS, musicTrack } from "./music-tracks.ts";

test("saved music selection defaults to a valid full track and survives sound controls", () => {
  assert.equal(musicTrack(undefined).id, DEFAULT_MUSIC_TRACK);
  assert.equal(musicTrack("missing-track").id, DEFAULT_MUSIC_TRACK);
  assert.equal(DEFAULT_SOUNDS.musicTrack, DEFAULT_MUSIC_TRACK);
  assert.equal(new Set(MUSIC_TRACKS.map((track) => track.id)).size, MUSIC_TRACKS.length);
  for (const track of MUSIC_TRACKS) {
    assert.equal(musicTrack(track.id).id, track.id);
    const sound = { ...DEFAULT_SOUNDS, musicTrack: track.id };
    assert.equal(switchSound(switchSound(sound, "lofi", false), "lofi", true).musicTrack, track.id);
  }
});

test("each bundled music track exists and the original WAVs are long, restrained stereo loops", () => {
  for (const track of MUSIC_TRACKS) {
    if (!track.url) continue;
    const data = readFileSync(new URL(`../../public${track.url}`, import.meta.url));
    assert.ok(data.length > 100_000, track.name);
    if (track.url.endsWith(".mp3")) {
      assert.equal(data.subarray(0, 3).toString("ascii"), "ID3");
      continue;
    }
    assert.equal(data.subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(data.subarray(8, 12).toString("ascii"), "WAVE");
    assert.equal(data.readUInt16LE(22), 2);
    assert.equal(data.readUInt32LE(24), 24000);
    assert.equal(data.readUInt16LE(34), 16);
    const count = data.readUInt32LE(40) / 2;
    assert.ok(count / 2 / 24000 > 60, track.name);
    let peak = 0;
    for (let i = 0; i < count; i++) peak = Math.max(peak, Math.abs(data.readInt16LE(44 + i * 2) / 32768));
    assert.ok(peak > .05 && peak <= .28, track.name);
  }
});
