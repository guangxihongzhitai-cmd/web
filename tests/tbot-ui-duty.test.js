// node --test tests/   (no dependencies)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const duty = require("../tbot-ui-duty.js");
const time = require("../tbot-ui-time.js");

test("labels name the model for each brain", () => {
  assert.equal(duty.brainLabel("cursor"), "cursor · composer-2.5");
  assert.equal(duty.brainLabel("grokbot"), "grokbot · grok-4.7");
  assert.equal(duty.MODELS.cursor, "composer-2.5");
  assert.equal(duty.MODELS.grokbot, "grok-4.7");
  assert.match(duty.SCOPE_NOTE, /WhatsApp, Instagram, Messenger, and website chat/);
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
  assert.equal(shown.title, "grokbot · grok-4.7");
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
  assert.equal(shown.switchLabel, "Switch to grokbot · grok-4.7");
  assert.match(shown.switchError, /Duty did not change/);
  assert.match(shown.switchError, /cursor · composer-2\.5/);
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
  assert.equal(box.view().title, "grokbot · grok-4.7");
});

test("an in-flight reply shows the writing brain and keeps the next-message brain", () => {
  const box = duty.createController({ brain: "cursor" });
  const action = box.beginSwitch();
  box.settleSwitch(action.epoch, { ok: true, duty: "grokbot", writing: "cursor" });
  const shown = box.view();
  assert.equal(shown.title, "grokbot · grok-4.7");
  assert.equal(shown.writing, "cursor · composer-2.5 is writing this reply");
  assert.match(shown.phase, /next customer message/);
  const epoch = box.epoch();
  assert.equal(box.applyHealth(epoch, { ok: true, probe: {} }), false);
  assert.equal(box.view().writing, "cursor · composer-2.5 is writing this reply");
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
  assert.match(shown.failure, /cursor · composer-2\.5 failed on WhatsApp/);
  assert.match(shown.failure, /2026-12-07 18:08 \(UTC\+8\)/);
  assert.match(shown.failure, /DutyBrainError/);
  assert.match(shown.failure, /Nothing was sent/);
  assert.match(shown.failure, /Next customer message stays on cursor · composer-2\.5/);
  assert.doesNotMatch(shown.failure, /Sorry|WhatsApp us|took over|grokbot · grok-4\.7/);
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

test("the desk posts one explicit brain and does not reload health from the switch", () => {
  const desk = fs.readFileSync(path.join(__dirname, "../tbot-ui-desk.js"), "utf8");
  const html = fs.readFileSync(path.join(__dirname, "../tbot-ui.html"), "utf8");
  assert.match(desk, /createController/);
  assert.match(desk, /duty:\s*action\.duty/);
  assert.match(desk, /cancelSwitch/);
  const switchFn = desk.slice(desk.indexOf("function switchDuty"), desk.indexOf("function paintQr"));
  assert.doesNotMatch(switchFn, /loadHealth/);
  assert.match(html, /cursor · composer-2\.5/);
  assert.match(html, /Switch to grokbot · grok-4\.7/);
  assert.match(html, /Does not change Talk to Tbot or Customer profiles/);
  assert.match(html, /tbot-ui-duty\.js/);
  assert.match(html, /AWS billing/);
  assert.match(html, /AWS console/);
  assert.match(html, /Tailscale/);
  assert.match(html, /Cursor billing/);
  assert.match(html, /Australia\/Perth|tbot-ui-time\.js/);
});
