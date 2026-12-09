// node --test tests/   (no dependencies)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const desk = fs.readFileSync(path.join(__dirname, "../tbot-ui-desk.js"), "utf8");

function extract(name, until) {
  const start = desk.indexOf("function " + name);
  const end = desk.indexOf("function " + until);
  assert.ok(start >= 0 && end > start, name + " is present before " + until);
  return new Function(desk.slice(start, end) + "\nreturn " + name + ";")();
}

const laptopRows = extract("laptopRows", "paintRows");
const healthQrView = extract("healthQrView", "paintQr");

test("a missing laptop probe does not add This PC: not measured", () => {
  assert.doesNotMatch(desk, /This PC: not measured/);
  assert.deepEqual(laptopRows(null), []);
  assert.deepEqual(laptopRows({}), []);
  assert.deepEqual(laptopRows({ gateway: [] }), []);
  const measured = laptopRows({
    data_api: { port: 8787, up: true },
    gateway: [{ port: 18789, up: false, expected: true }],
    log_tail: []
  });
  assert.equal(measured.length, 3);
  assert.match(measured[0].line, /This PC data api 8787 up/);
  assert.match(measured[1].line, /This PC gateway 18789 down/);
  assert.match(measured[2].line, /This PC offline log: no lines/);
});

test("real AWS status rows are still painted when this PC was not measured", () => {
  const paintRows = desk.slice(desk.indexOf("function paintRows"), desk.indexOf("function setDutyLine"));
  assert.match(paintRows, /AWS data api/);
  assert.match(paintRows, /AWS gateway/);
  assert.match(paintRows, /laptopRows\(data\.laptop\)\.concat\(rows\)/);
  assert.match(desk, /AWS health is unavailable/);
});

test("QR status is shown once, and Linked is only the API linked state", () => {
  const unconfirmed = "Channel status is not confirmed. QR refresh was not started.";
  const waiting = healthQrView({ state: "waiting", message: unconfirmed });
  assert.equal(waiting.show, false);
  assert.equal(waiting.holdText, unconfirmed);
  assert.equal(waiting.noteText, "");
  assert.equal(waiting.src, "");

  const bare = healthQrView({ message: unconfirmed });
  assert.notEqual(bare.holdText, "Linked");
  assert.equal(bare.noteText, "");
  assert.equal(bare.show, false);

  const linked = healthQrView({
    state: "linked",
    message: unconfirmed,
    image_b64: "A".repeat(80)
  });
  assert.equal(linked.holdText, "Linked");
  assert.equal(linked.noteText, "");
  assert.equal(linked.show, false);
  assert.equal(linked.src, "");

  const qr = healthQrView({ state: "qr", image_b64: "A".repeat(40), message: "Scan this code" });
  assert.equal(qr.show, true);
  assert.equal(qr.holdText, "Scan this code");
  assert.equal(qr.noteText, "Scan this code");
  assert.equal(qr.src, "data:image/png;base64," + "A".repeat(40));

  const short = healthQrView({ state: "qr", image_b64: "short", message: "Not a code yet" });
  assert.equal(short.show, false);
  assert.equal(short.noteText, "");
  assert.equal(short.holdText, "Not a code yet");

  const paintQr = desk.slice(desk.indexOf("function paintQr"), desk.indexOf("function loadHealth"));
  assert.match(paintQr, /healthQrView\(data\)/);
  assert.match(paintQr, /view\.holdText/);
  assert.match(paintQr, /view\.noteText/);
  assert.doesNotMatch(paintQr, /caption\.textContent = data\.message/);
});
