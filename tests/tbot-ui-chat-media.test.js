// node --test tests/   (no dependencies)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");

const mediaPath = path.join(__dirname, "../tbot-ui-chat-media.js");
const htmlPath = path.join(__dirname, "../tbot-ui.html");
const media = fs.readFileSync(mediaPath, "utf8");
const html = fs.readFileSync(htmlPath, "utf8");

test("chat media script parses", () => {
  const checked = spawnSync(process.execPath, ["--check", mediaPath], {encoding: "utf8"});
  assert.equal(checked.status, 0, checked.stderr);
});

test("images and documents open as native links for iOS Safari", () => {
  assert.doesNotMatch(media, /about:blank/);
  assert.doesNotMatch(media, /openAttachment/);
  assert.doesNotMatch(media, /getFull/);
  assert.match(media, /frame\.target = "_blank"/);
  assert.match(media, /frame\.rel = "noopener noreferrer"/);
  assert.match(media, /a\.target = "_blank"/);
  assert.match(media, /a\.rel = "noopener noreferrer"/);
  assert.match(media, /kind === "image"/);
  assert.match(media, /client-message-attachment/);
});

test("Play video mounts an inline player on the media URL during the tap", () => {
  assert.match(media, /▶ Play video/);
  assert.match(media, /video\.setAttribute\("playsinline", ""\)/);
  assert.match(media, /video\.setAttribute\("webkit-playsinline", ""\)/);
  assert.match(media, /video\.preload = "metadata"/);
  assert.match(media, /video\.src = url/);
  assert.match(media, /video\.play\(\)/);
  assert.match(media, /Open video/);
  assert.doesNotMatch(media, /Loading video/);
  assert.doesNotMatch(media, /Could not load video/);
});

test("thumbnails still load through the desk session fetch", () => {
  assert.match(media, /credentials: "include"/);
  assert.match(media, /thumb", "1"/);
  assert.match(media, /URL\.createObjectURL\(blob\)/);
});

test("staff desk cache-busts the iOS media script", () => {
  assert.match(html, /tbot-ui-chat-media\.js\?v=20261229-ios2/);
  assert.match(html, /media-src 'self' blob: https:\/\/api\.hongzhtaichina\.com/);
});
