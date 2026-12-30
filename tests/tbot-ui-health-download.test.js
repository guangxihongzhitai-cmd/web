const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../tbot-ui.html"), "utf8");
const health = html.slice(html.indexOf('data-panel="health"'), html.indexOf('data-panel="talk"'));

test("health page keeps the existing controls and adds Download below them", () => {
  assert.match(health, /Refresh QR/);
  assert.match(health, /Switch to grokbot/);
  assert.match(health, /AWS billing/);
  assert.match(health, /AWS console/);
  assert.match(health, /Tailscale/);
  assert.match(health, /Cursor billing/);
  assert.match(health, /Gmail/);
  assert.match(health, /Opening this page does not start or stop the gateway/);
  const consoles = health.indexOf("desk-consoles");
  const download = health.indexOf('id="desk-usb-download"');
  assert.ok(consoles >= 0 && download > consoles);
  assert.match(health, /href="\.\/downloads\/AWSTBot-USB-Phone-Control\.zip"/);
  assert.match(health, />Download</);
  assert.match(health, /id="desk-usb-download" class="desk-action"/);
});

test("the download zip is present and has no token file", () => {
  const zip = path.join(__dirname, "../downloads/AWSTBot-USB-Phone-Control.zip");
  assert.equal(fs.existsSync(zip), true);
  const buf = fs.readFileSync(zip);
  assert.equal(buf.subarray(0, 2).toString(), "PK");
  assert.equal(buf.includes(Buffer.from("bridge.token")), false);
});
