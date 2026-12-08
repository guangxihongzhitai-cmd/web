/* Staff Health duty switch.
   cursor uses composer-2.5. grokbot uses grok-4.7.
   The choice applies to the next customer message on WhatsApp, Instagram,
   Messenger, and website chat. It does not change Talk to Tbot or Customer profiles.
   POST /api/ui/owner/duty {"duty":"cursor"|"grokbot"}.
   Health may repeat duty, plus writing (brain in flight, or null) and failure
   (null, or {brain, channel, at, code}). A health body with no duty leaves the
   current choice alone. failover / fallback / customer reply text are ignored.
*/
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.tbotDuty = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var MODELS = { cursor: "composer-2.5", grokbot: "grok-4.7" };
  var SCOPE_NOTE = "Sets the brain for the next customer message on WhatsApp, Instagram, Messenger, and website chat. Does not change Talk to Tbot or Customer profiles.";
  var PHASE = "On duty for the next customer message";
  var CHANNELS = {
    whatsapp: "WhatsApp",
    wa: "WhatsApp",
    instagram: "Instagram",
    ig: "Instagram",
    messenger: "Messenger",
    facebook: "Messenger",
    fb: "Messenger",
    website: "website chat",
    web: "website chat",
    site: "website chat"
  };

  function normalizeBrain(value) {
    if (value && typeof value === "object") {
      return normalizeBrain(value.brain || value.duty || value.name || value.id || "");
    }
    var text = String(value == null ? "" : value).trim().toLowerCase();
    if (text === "grokbot" || text === "grok" || text === "grok-4.7" || text === "grok-4") return "grokbot";
    if (text === "cursor" || text === "composer" || text === "composer-2.5" || text === "composer-2") return "cursor";
    return "";
  }

  function otherBrain(brain) {
    return brain === "grokbot" ? "cursor" : "grokbot";
  }

  function brainLabel(brain) {
    var who = brain === "grokbot" ? "grokbot" : "cursor";
    return who + " · " + MODELS[who];
  }

  function channelLabel(value) {
    return CHANNELS[String(value || "").trim().toLowerCase()] || "";
  }

  function safeCode(value) {
    var text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
    if (!text || text.length > 80) return "";
    if (/sorry|please\s+(contact|try|whatsapp)|temporarily unavailable/i.test(text)) return "";
    if (/\d{8,}/.test(text)) return "";
    if (/[<>]/.test(text)) return "";
    if (text.split(" ").length > 6) return "";
    return text;
  }

  function own(obj, key) {
    return Boolean(obj) && Object.prototype.hasOwnProperty.call(obj, key);
  }

  function pick(obj, keys) {
    if (!obj) return { found: false, value: undefined };
    for (var i = 0; i < keys.length; i += 1) {
      if (own(obj, keys[i])) return { found: true, value: obj[keys[i]] };
    }
    return { found: false, value: undefined };
  }

  function normalizeFailure(value, dutyBrain) {
    if (value == null || value === false || value === "") return null;
    if (typeof value === "string" || typeof value === "number") {
      return { brain: dutyBrain, channel: "", at: "", code: safeCode(value) };
    }
    if (typeof value !== "object") return null;
    var brain = normalizeBrain(value.brain || value.duty) || dutyBrain;
    var at = "";
    if (typeof value.at === "string") at = value.at;
    else if (typeof value.time === "string") at = value.time;
    else if (typeof value.ts === "string") at = value.ts;
    return {
      brain: brain,
      channel: channelLabel(value.channel || value.source),
      at: at,
      code: safeCode(value.code || value.reason || value.error || value.name || "")
    };
  }

  function readDuty(payload) {
    var empty = { known: false, brain: "", writingKnown: false, writing: "", failureKnown: false, failure: null };
    if (!payload || typeof payload !== "object") return empty;
    var duty = payload.duty;
    var nested = duty && typeof duty === "object" ? duty : null;
    var brain = "";
    if (typeof duty === "string" || typeof duty === "number") brain = normalizeBrain(duty);
    else if (nested) brain = normalizeBrain(nested.brain || nested.duty || nested.name || nested.id);
    if (!brain) brain = normalizeBrain(payload.duty_brain || payload.next_brain || payload.selected_brain);
    if (!brain) return empty;

    var writingPick = pick(payload, ["writing", "writing_brain", "answering", "replying"]);
    if (!writingPick.found && nested) writingPick = pick(nested, ["writing", "writing_brain", "answering", "replying"]);
    var failurePick = pick(payload, ["failure", "duty_failure", "last_failure", "duty_error"]);
    if (!failurePick.found && nested) failurePick = pick(nested, ["failure", "duty_failure", "last_failure", "duty_error"]);

    return {
      known: true,
      brain: brain,
      writingKnown: writingPick.found,
      writing: writingPick.found ? normalizeBrain(writingPick.value) : "",
      failureKnown: failurePick.found,
      failure: failurePick.found ? normalizeFailure(failurePick.value, brain) : null
    };
  }

  function failureLine(failure, dutyBrain, stamp) {
    if (!failure) return "";
    var brain = failure.brain === "cursor" || failure.brain === "grokbot" ? failure.brain : (dutyBrain === "grokbot" ? "grokbot" : "cursor");
    var duty = dutyBrain === "grokbot" ? "grokbot" : "cursor";
    var lead = brainLabel(brain) + " failed";
    if (failure.channel) lead += " on " + failure.channel;
    var bits = [lead];
    var when = stamp ? stamp(failure.at) : "";
    if (when) bits.push(when);
    if (failure.code) bits.push(failure.code);
    bits.push("Nothing was sent");
    bits.push("Next customer message stays on " + brainLabel(duty));
    return bits.join(" · ");
  }

  function stayText(brain) {
    return "Duty did not change. Next customer message stays on " + brainLabel(brain) + ".";
  }

  function createController(initial) {
    var state = {
      brain: normalizeBrain(initial && initial.brain) || "cursor",
      writing: "",
      failure: null,
      pending: false,
      switchError: "",
      epoch: 0,
      inflight: null,
      skipDisagree: 0
    };

    function view(stamp) {
      return {
        brain: state.brain,
        title: brainLabel(state.brain),
        phase: PHASE,
        writing: state.writing ? (brainLabel(state.writing) + " is writing this reply") : "",
        failure: failureLine(state.failure, state.brain, stamp),
        switchError: state.switchError,
        switchLabel: state.pending ? "Switching…" : ("Switch to " + brainLabel(otherBrain(state.brain))),
        pending: state.pending
      };
    }

    function beginSwitch() {
      if (state.pending) return { send: false, duty: "", epoch: state.epoch };
      var next = otherBrain(state.brain);
      state.pending = true;
      state.epoch += 1;
      state.switchError = "";
      state.inflight = { epoch: state.epoch, requested: next, previous: state.brain };
      state.brain = next;
      return { send: true, duty: next, epoch: state.epoch };
    }

    function finishInflight(epoch) {
      if (!state.inflight || state.inflight.epoch !== epoch) return null;
      var flight = state.inflight;
      state.pending = false;
      state.inflight = null;
      return flight;
    }

    function cancelSwitch(epoch) {
      var flight = finishInflight(epoch);
      if (!flight) return false;
      state.brain = flight.previous;
      state.switchError = "";
      return true;
    }

    function settleSwitch(epoch, data) {
      var flight = finishInflight(epoch);
      if (!flight) return { applied: false, ok: false };
      var snap = readDuty(data);
      if (!data || data.ok === false || (snap.known && snap.brain !== flight.requested)) {
        state.brain = snap.known && data && data.ok !== false ? snap.brain : flight.previous;
        if (data && data.ok !== false && snap.writingKnown) state.writing = snap.writing;
        if (data && data.ok !== false && snap.failureKnown) state.failure = snap.failure;
        state.switchError = stayText(state.brain);
        state.skipDisagree = 0;
        return { applied: true, ok: false };
      }
      state.brain = snap.known ? snap.brain : flight.requested;
      state.switchError = "";
      if (snap.writingKnown) state.writing = snap.writing;
      if (snap.failureKnown) state.failure = snap.failure;
      state.skipDisagree = 1;
      return { applied: true, ok: true };
    }

    function applyHealth(seenEpoch, data) {
      if (state.pending || seenEpoch !== state.epoch) return false;
      var snap = readDuty(data);
      if (!snap.known) return false;
      if (snap.brain !== state.brain && state.skipDisagree > 0) {
        state.skipDisagree -= 1;
        return false;
      }
      state.skipDisagree = 0;
      state.brain = snap.brain;
      state.writing = snap.writingKnown ? snap.writing : "";
      state.failure = snap.failureKnown ? snap.failure : null;
      return true;
    }

    return {
      beginSwitch: beginSwitch,
      settleSwitch: settleSwitch,
      cancelSwitch: cancelSwitch,
      applyHealth: applyHealth,
      view: view,
      epoch: function () { return state.epoch; }
    };
  }

  return {
    MODELS: MODELS,
    SCOPE_NOTE: SCOPE_NOTE,
    normalizeBrain: normalizeBrain,
    otherBrain: otherBrain,
    brainLabel: brainLabel,
    readDuty: readDuty,
    failureLine: failureLine,
    createController: createController
  };
});
