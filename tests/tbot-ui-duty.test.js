// node --test tests/   (no dependencies)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const duty = require("../tbot-ui-duty.js");
const time = require("../tbot-ui-time.js");

test("labels name the duty brain without a model suffix", () => {
  assert.equal(duty.brainLabel("cursor"), "cursor");
  assert.equal(duty.brainLabel("grokbot"), "grokbot");
  assert.equal(duty.cursorModelLabel("auto"), "auto");
  assert.equal(duty.cursorModelLabel("grok-4.7"), "grok4.7");
  assert.equal(duty.normalizeCursorModel("grok4.7"), "grok-4.7");
  assert.deepEqual(duty.CURSOR_MODELS, ["auto", "grok-4.7"]);
  assert.match(duty.SCOPE_NOTE, /WhatsApp, Instagram, Messenger, website chat, and staff WeChat/);
  assert.match(duty.SCOPE_NOTE, /Talk to Tbot/);
  assert.match(duty.SCOPE_NOTE, /Customer profiles/);
});

test("a second click does not send, and the headline updates before the response", () => {
  const box = duty.createController({ brain: "cursor" });
  const first = box.beginSwitch();
  const second = box.beginSwitch();
  assert.equal(first.send, true);
  assert.equal(first.duty, "grokbot");
  assert.equal(second.send, false);
  assert.equal(second.duty, "");
  assert.equal(second.epoch, first.epoch);
  const shown = box.view();
  assert.equal(shown.brain, "grokbot");
  assert.equal(shown.title, "grokbot");
  assert.equal(shown.showCursorModel, false);
  assert.equal(shown.pending, true);
  assert.equal(shown.switchLabel, "Switching…");
  assert.equal(shown.phase, "On duty for the next customer message");
});

test("a failed switch restores the previous brain and does not name a takeover", () => {
  const box = duty.createController({ brain: "cursor" });
  const action = box.beginSwitch();
  const settled = box.settleSwitch(action.epoch, { ok: false, error: "busy" });
  assert.equal(settled.ok, false);
  const shown = box.view();
  assert.equal(shown.brain, "cursor");
  assert.equal(shown.pending, false);
  assert.equal(shown.switchLabel, "Switch to grokbot");
  assert.equal(shown.showCursorModel, true);
  assert.match(shown.switchError, /Duty did not change/);
  assert.match(shown.switchError, /cursor/);
  assert.equal(shown.failure, "");
  assert.doesNotMatch(shown.switchError, /took over|failover|grokbot is now/i);
});

test("a confirmed switch sticks through one stale health read", () => {
  const box = duty.createController({ brain: "cursor" });
  const seen = box.epoch();
  const action = box.beginSwitch();
  assert.equal(box.applyHealth(seen, { duty: "cursor" }), false);
  box.settleSwitch(action.epoch, { ok: true, duty: "grokbot" });
  assert.equal(box.view().brain, "grokbot");
  assert.equal(box.view().pending, false);
  const epoch = box.epoch();
  assert.equal(box.applyHealth(epoch, { duty: "cursor" }), false);
  assert.equal(box.view().brain, "grokbot");
  assert.equal(box.applyHealth(epoch, { duty: "cursor" }), true);
  assert.equal(box.view().brain, "cursor");
});

test("health without a duty field does not reset the choice to cursor", () => {
  const box = duty.createController({ brain: "cursor" });
  const action = box.beginSwitch();
  box.settleSwitch(action.epoch, { ok: true, duty: "grokbot" });
  const epoch = box.epoch();
  assert.equal(box.applyHealth(epoch, { ok: true, rows: [{ key: "aws", tier: "red", line: "AWS health is unavailable" }] }), false);
  assert.equal(box.applyHealth(epoch, { ok: true, probe: { data_api: { up: true } } }), false);
  assert.equal(box.view().title, "grokbot");
});

test("an in-flight reply shows the writing brain and keeps the next-message brain", () => {
  const box = duty.createController({ brain: "cursor" });
  const action = box.beginSwitch();
  box.settleSwitch(action.epoch, { ok: true, duty: "grokbot", writing: "cursor" });
  const shown = box.view();
  assert.equal(shown.title, "grokbot");
  assert.equal(shown.writing, "cursor is writing this reply");
  assert.match(shown.phase, /next customer message/);
  const epoch = box.epoch();
  assert.equal(box.applyHealth(epoch, { ok: true, probe: {} }), false);
  assert.equal(box.view().writing, "cursor is writing this reply");
  assert.equal(box.applyHealth(epoch, { duty: "grokbot", writing: null, failure: null }), true);
  assert.equal(box.view().writing, "");
  assert.equal(box.view().failure, "");
  assert.equal(box.view().brain, "grokbot");
});

test("a duty failure stays on the selected brain and drops customer text and failover", () => {
  const box = duty.createController({ brain: "cursor" });
  assert.equal(box.applyHealth(0, {
    duty: "cursor",
    writing: null,
    failover: "grokbot",
    fallback: "grokbot",
    failure: {
      brain: "cursor",
      channel: "whatsapp",
      at: "2026-12-07T10:08:48Z",
      code: "DutyBrainError",
      body: "Sorry, a colleague will reply shortly. Please WhatsApp us.",
      message: "Sorry, please try again later"
    }
  }), true);
  const shown = box.view(time.perthTime);
  assert.equal(shown.brain, "cursor");
  assert.equal(shown.writing, "");
  assert.match(shown.failure, /cursor failed on WhatsApp/);
  assert.match(shown.failure, /2026-12-07 18:08 \(UTC\+8\)/);
  assert.match(shown.failure, /DutyBrainError/);
  assert.match(shown.failure, /Nothing was sent/);
  assert.match(shown.failure, /Next customer message stays on cursor/);
  assert.doesNotMatch(shown.failure, /Sorry|WhatsApp us|took over|grokbot/);
});

test("nested duty and a late settle from an older click are ignored", () => {
  const snap = duty.readDuty({
    duty: { brain: "grokbot", writing: "grokbot", failure: null },
    duty_brain: "cursor"
  });
  assert.equal(snap.brain, "grokbot");
  assert.equal(snap.writing, "grokbot");
  assert.equal(snap.failure, null);
  const box = duty.createController({ brain: "cursor" });
  const action = box.beginSwitch();
  assert.deepEqual(box.settleSwitch(action.epoch - 1, { ok: true, duty: "cursor" }), { applied: false, ok: false });
  assert.equal(box.view().pending, true);
  assert.equal(box.settleSwitch(action.epoch, { ok: true }).ok, true);
  assert.equal(box.view().brain, "grokbot");
});

test("cursor duty shows the model menu and grokbot duty hides it", () => {
  const box = duty.createController({ brain: "cursor", cursorModel: "auto" });
  assert.equal(box.view().showCursorModel, true);
  assert.equal(box.view().cursorModel, "auto");
  const change = box.beginModelChange("grok4.7");
  assert.equal(change.send, true);
  assert.equal(change.duty, "cursor");
  assert.equal(change.cursor_model, "grok-4.7");
  box.settleSwitch(change.epoch, { ok: true, duty: "cursor", cursor_model: "grok-4.7" });
  assert.equal(box.view().cursorModel, "grok-4.7");
  assert.equal(box.view().cursorModelLabel, "grok4.7");
  const toGrok = box.beginSwitch();
  box.settleSwitch(toGrok.epoch, { ok: true, duty: "grokbot", cursor_model: "grok-4.7" });
  assert.equal(box.view().brain, "grokbot");
  assert.equal(box.view().showCursorModel, false);
  const back = box.beginSwitch();
  assert.equal(back.duty, "cursor");
  assert.equal(back.cursor_model, "grok-4.7");
  box.settleSwitch(back.epoch, { ok: true, duty: "cursor", cursor_model: "grok-4.7" });
  assert.equal(box.view().showCursorModel, true);
  assert.equal(box.view().cursorModelLabel, "grok4.7");
});

test("the desk posts one explicit brain and does not reload health from the switch", () => {
  const desk = fs.readFileSync(path.join(__dirname, "../tbot-ui-desk.js"), "utf8");
  const html = fs.readFileSync(path.join(__dirname, "../tbot-ui.html"), "utf8");
  assert.match(desk, /createController/);
  assert.match(desk, /duty:\s*action\.duty/);
  assert.match(desk, /cursor_model/);
  assert.match(desk, /beginModelChange/);
  assert.match(desk, /cancelSwitch/);
  const switchFn = desk.slice(desk.indexOf("function switchDuty"), desk.indexOf("function changeCursorModel"));
  assert.doesNotMatch(switchFn, /loadHealth/);
  assert.match(html, /id="desk-duty-state"[^>]*>cursor</);
  assert.match(html, /Switch to grokbot/);
  assert.match(html, /desk-duty-cursor-model/);
  assert.match(html, />auto</);
  assert.match(html, />grok4\.7</);
  assert.match(html, /Does not change Talk to Tbot or Customer profiles/);
  assert.match(html, /tbot-ui-duty\.js/);
  assert.match(html, /AWS billing/);
  assert.match(html, /AWS console/);
  assert.match(html, /Tailscale/);
  assert.match(html, /Cursor billing/);
  assert.match(html, /Australia\/Perth|tbot-ui-time\.js/);
  assert.doesNotMatch(html, /composer-2\.5/);
});
