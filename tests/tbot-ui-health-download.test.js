const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const PRIVATE_WHATSAPP_SHA256 = new Set([
  "9adee3c1905c036cf934de4512b8b00451355a264a3356e0c7d65ac20fef37cf",
  "874f490f14ad6860663556793cc00ed096b85fbfbf9bf2351b4c58c2fa16125e",
]);

function containsPrivateWhatsapp(buf) {
  const text = buf.toString("latin1");
  const sources = text.match(/[0-9]+/g) || [];
  sources.push(text.replace(/[^0-9]/g, ""));
  for (const source of sources) {
    for (let start = 0; start < source.length; start += 1) {
      const limit = Math.min(source.length, start + 16);
      for (let end = start + 8; end <= limit; end += 1) {
        const digest = crypto.createHash("sha256").update(source.slice(start, end), "ascii").digest("hex");
        if (PRIVATE_WHATSAPP_SHA256.has(digest)) return true;
      }
    }
  }
  return false;
}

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
  assert.match(health, /href="\.\/downloads\/AWSTBot-USB-Phone-Control\.zip\?v=20270102-usb9"/);
  assert.match(health, />Download</);
  assert.match(health, /id="desk-usb-download" class="desk-action"/);
  assert.match(health, /Install-AWSTBotUsbPhone\.cmd/);
  assert.match(health, /Python 3 and adb must already be on that computer/);
  assert.match(health, /auto-starts the private tunnel/);
});

test("the download zip is present and has no token file", () => {
  const zip = path.join(__dirname, "../downloads/AWSTBot-USB-Phone-Control.zip");
  assert.equal(fs.existsSync(zip), true);
  const buf = fs.readFileSync(zip);
  assert.equal(buf.subarray(0, 2).toString(), "PK");
  assert.equal(buf.includes(Buffer.from("bridge.token")), false);
  assert.equal(buf.includes(Buffer.from("Install-AWSTBotUsbPhone.cmd")), true);
  assert.equal(buf.includes(Buffer.from("usb_phone_bridge.py")), true);
  assert.equal(buf.includes(Buffer.from("usb_ocr.ps1")), true);
  assert.equal(buf.includes(Buffer.from("hzt_clip.jar")), true);
  const bridge = zipRead(zip, "AWSTBot-USB-Phone-Control/scripts/windows/usb_phone_bridge.py");
  const installer = zipRead(zip, "AWSTBot-USB-Phone-Control/AWSTBotUsbPhone.py").toString("utf8");
  assert.equal(bridge.includes(Buffer.from("ocr_screencap")), true);
  assert.match(installer, /bridge_restarted/);
  assert.match(installer, /def ensure_link/);
  assert.match(installer, /def watch_link/);
  assert.match(installer, /ServerAliveInterval=30/);
  const extracted = zipReadAll(zip);
  assert.equal(containsPrivateWhatsapp(buf), false);
  assert.equal(containsPrivateWhatsapp(extracted), false);
});

function zipRead(zip, member) {
  try {
    return execFileSync("unzip", ["-p", zip, member]);
  } catch (err) {
    return execFileSync("python", ["-c", "import sys,zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))", zip, member]);
  }
}

function zipReadAll(zip) {
  try {
    return execFileSync("unzip", ["-p", zip]);
  } catch (err) {
    return execFileSync("python", ["-c", "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]);\n[sys.stdout.buffer.write(z.read(n)) for n in z.namelist()]", zip]);
  }
}

