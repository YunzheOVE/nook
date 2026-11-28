import { test } from "node:test";
import assert from "node:assert/strict";
import { embedUrl } from "./music-link.ts";

test("turns share links into embed URLs", () => {
  assert.equal(embedUrl("https://www.youtube.com/watch?v=jfKfPfyJRdk"), "https://www.youtube-nocookie.com/embed/jfKfPfyJRdk");
  assert.equal(embedUrl("https://youtu.be/jfKfPfyJRdk?si=x"), "https://www.youtube-nocookie.com/embed/jfKfPfyJRdk");
  assert.equal(embedUrl("https://www.youtube.com/playlist?list=PL123abc"), "https://www.youtube-nocookie.com/embed/videoseries?list=PL123abc");
  assert.equal(embedUrl("https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn?si=1"), "https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn");
});

test("rejects anything else", () => {
  assert.equal(embedUrl("not a link"), null);
  assert.equal(embedUrl("https://example.com/watch?v=abcdefg"), null);
  assert.equal(embedUrl("javascript:alert(1)"), null);
});
