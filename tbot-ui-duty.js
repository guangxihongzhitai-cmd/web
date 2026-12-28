/* Staff Health duty switch.
   Duty stays cursor or grokbot. grokbot hands the customer turn to Grok Bot.
   cursor uses the Health model choice: auto or grok-4.7.
   The choice applies to the next customer message on WhatsApp, Instagram,
   Messenger, and website chat. It does not change Talk to Tbot or Customer profiles.
   POST /api/ui/owner/duty {"duty":"cursor"|"grokbot","cursor_model":"auto"|"grok-4.7"}.
   Health may repeat duty, plus cursor_model, writing (brain in flight, or null)
   and failure (null, or {brain, channel, at, code}). A health body with no duty
   leaves the current choice alone. failover / fallback / customer reply text are ignored.
*/
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.tbotDuty = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CURSOR_MODELS = ["auto", "grok-4.7"];
  var SCOPE_NOTE = "Sets the brain for the next message on WhatsApp, Instagram, Messenger, website chat, and staff WeChat. Does not change Talk to Tbot or Customer profiles.";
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
    if (text === "grokbot" || text === "grok" || text === "grok-4.7" || text === "grok4.7" || text === "grok-4") return "grokbot";
    if (text === "cursor" || text === "composer" || text === "composer-2.5" || text === "composer-2" || text === "auto") return "cursor";
    return "";
  }

  function normalizeCursorModel(value) {
    var text = String(value == null ? "" : value).trim().toLowerCase().replace(/_/g, "-");
    if (text === "auto" || text === "default") return "auto";
    if (text === "grok-4.7" || text === "grok4.7" || text === "grok-4") return "grok-4.7";
    return "";
  }

  function cursorModelLabel(value) {
    return normalizeCursorModel(value) === "grok-4.7" ? "grok4.7" : "auto";
  }

  function otherBrain(brain) {
    return brain === "grokbot" ? "cursor" : "grokbot";
  }

  function brainLabel(brain) {
    return brain === "grokbot" ? "grokbot" : "cursor";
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
    var empty = {
      known: false,
      brain: "",
      writingKnown: false,
      writing: "",
      failureKnown: false,
      failure: null,
      cursorModelKnown: false,
      cursorModel: ""
    };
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
    var modelPick = pick(payload, ["cursor_model", "cursorModel"]);
    if (!modelPick.found && nested) modelPick = pick(nested, ["cursor_model", "cursorModel", "model"]);

    return {
      known: true,
      brain: brain,
      writingKnown: writingPick.found,
      writing: writingPick.found ? normalizeBrain(writingPick.value) : "",
      failureKnown: failurePick.found,
      failure: failurePick.found ? normalizeFailure(failurePick.value, brain) : null,
      cursorModelKnown: modelPick.found,
      cursorModel: modelPick.found ? (normalizeCursorModel(modelPick.value) || "auto") : ""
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
      cursorModel: normalizeCursorModel(initial && (initial.cursorModel || initial.cursor_model)) || "auto",
      writing: "",
      failure: null,
      pending: false,
      switchError: "",
      epoch: 0,
      inflight: null,
      skipDisagree: 0
    };

    function applyCursorModel(snap) {
      if (snap && snap.cursorModelKnown && snap.cursorModel) state.cursorModel = snap.cursorModel;
    }

    function view(stamp) {
      return {
        brain: state.brain,
        title: brainLabel(state.brain),
        phase: PHASE,
        writing: state.writing ? (brainLabel(state.writing) + " is writing this reply") : "",
        failure: failureLine(state.failure, state.brain, stamp),
        switchError: state.switchError,
        switchLabel: state.pending ? "Switching…" : ("Switch to " + brainLabel(otherBrain(state.brain))),
        pending: state.pending,
        cursorModel: state.cursorModel,
        cursorModelLabel: cursorModelLabel(state.cursorModel),
        showCursorModel: state.brain === "cursor"
      };
    }

    function beginSwitch() {
      if (state.pending) return { send: false, duty: "", cursor_model: "", epoch: state.epoch };
      var next = otherBrain(state.brain);
      state.pending = true;
      state.epoch += 1;
      state.switchError = "";
      state.inflight = { epoch: state.epoch, requested: next, previous: state.brain, kind: "duty" };
      state.brain = next;
      return {
        send: true,
        duty: next,
        cursor_model: next === "cursor" ? state.cursorModel : "",
        epoch: state.epoch
      };
    }

    function beginModelChange(model) {
      var next = normalizeCursorModel(model);
      if (!next || state.pending || state.brain !== "cursor") {
        return { send: false, duty: "", cursor_model: "", epoch: state.epoch };
      }
      if (next === state.cursorModel) {
        return { send: false, duty: "cursor", cursor_model: next, epoch: state.epoch };
      }
      state.pending = true;
      state.epoch += 1;
      state.switchError = "";
      state.inflight = {
        epoch: state.epoch,
        requested: "cursor",
        previous: state.brain,
        previousModel: state.cursorModel,
        kind: "model"
      };
      state.cursorModel = next;
      return { send: true, duty: "cursor", cursor_model: next, epoch: state.epoch };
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
      if (flight.kind === "model" && flight.previousModel) state.cursorModel = flight.previousModel;
      state.switchError = "";
      return true;
    }

    function settleSwitch(epoch, data) {
      var flight = finishInflight(epoch);
      if (!flight) return { applied: false, ok: false };
      var snap = readDuty(data);
      if (!data || data.ok === false || (snap.known && snap.brain !== flight.requested)) {
        state.brain = snap.known && data && data.ok !== false ? snap.brain : flight.previous;
        if (flight.kind === "model" && flight.previousModel) state.cursorModel = flight.previousModel;
        if (data && data.ok !== false) applyCursorModel(snap);
        if (data && data.ok !== false && snap.writingKnown) state.writing = snap.writing;
        if (data && data.ok !== false && snap.failureKnown) state.failure = snap.failure;
        state.switchError = stayText(state.brain);
        state.skipDisagree = 0;
        return { applied: true, ok: false };
      }
      state.brain = snap.known ? snap.brain : flight.requested;
      applyCursorModel(snap);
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
      applyCursorModel(snap);
      state.writing = snap.writingKnown ? snap.writing : "";
      state.failure = snap.failureKnown ? snap.failure : null;
      return true;
    }

    return {
      beginSwitch: beginSwitch,
      beginModelChange: beginModelChange,
      settleSwitch: settleSwitch,
      cancelSwitch: cancelSwitch,
      applyHealth: applyHealth,
      view: view,
      epoch: function () { return state.epoch; }
    };
  }

  return {
    CURSOR_MODELS: CURSOR_MODELS,
    SCOPE_NOTE: SCOPE_NOTE,
    normalizeBrain: normalizeBrain,
    normalizeCursorModel: normalizeCursorModel,
    cursorModelLabel: cursorModelLabel,
    otherBrain: otherBrain,
    brainLabel: brainLabel,
    readDuty: readDuty,
    failureLine: failureLine,
    createController: createController
  };
});
