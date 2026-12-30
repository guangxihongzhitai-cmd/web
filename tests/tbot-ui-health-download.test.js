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
  assert.match(health, /href="\.\/downloads\/AWSTBot-USB-Phone-Control\.zip\?v=20261230-usb4"/);
  assert.match(health, />Download</);
  assert.match(health, /id="desk-usb-download" class="desk-action"/);
  assert.match(health, /Install-AWSTBotUsbPhone\.cmd/);
  assert.match(health, /Python 3 and adb must already be on that computer/);
});

test("the download zip is present and has no token file", () => {
  const zip = path.join(__dirname, "../downloads/AWSTBot-USB-Phone-Control.zip");
  assert.equal(fs.existsSync(zip), true);
  const buf = fs.readFileSync(zip);
  assert.equal(buf.subarray(0, 2).toString(), "PK");
  assert.equal(buf.includes(Buffer.from("bridge.token")), false);
  assert.equal(buf.includes(Buffer.from("Install-AWSTBotUsbPhone.cmd")), true);
  assert.equal(buf.includes(Buffer.from("usb_phone_bridge.py")), true);
  assert.equal(buf.includes(Buffer.from("hzt_clip.jar")), true);
});

