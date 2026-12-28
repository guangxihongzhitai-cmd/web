(function () {
  "use strict";
  var API = "https://api.hongzhtaichina.com";
  var state = { messages: [], sending: false, pollTimer: 0, healthTimer: 0, dutySig: "", healthSeq: 0, qrSeq: 0 };
  var dutyCtl = window.tbotDuty && window.tbotDuty.createController
    ? window.tbotDuty.createController({ brain: "cursor" })
    : null;

  function el(id) { return document.getElementById(id); }
  function active(name) {
    var panel = document.querySelector('.module-panel.active');
    return Boolean(panel && panel.getAttribute("data-panel") === name);
  }
  function note(text, isError) {
    var node = el("desk-status");
    if (!node) return;
    node.textContent = text || "";
    node.classList.toggle("is-error", Boolean(isError));
  }
  function post(path, body) {
    return fetch(API + path, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body || {})
    }).then(function (response) {
      return response.json().catch(function () { return { ok: false, error: "invalid_response" }; }).then(function (data) {
        if (response.status === 401 && data && data.error === "unauthorized") {
          location.replace("./tbot-login.html");
          throw new Error("unauthorized");
        }
        data._status = response.status;
        return data;
      });
    });
  }
  function stamp(at) {
    if (window.tbotPerthTime) return window.tbotPerthTime(at) || "";
    var raw = String(at || "");
    if (raw.length < 16) return "";
    return raw.slice(0, 10) + " " + raw.slice(11, 16);
  }
  function renderThread() {
    var box = el("desk-thread");
    if (!box) return;
    box.textContent = "";
    if (!state.messages.length) {
      var empty = document.createElement("p");
      empty.className = "desk-line who";
      empty.textContent = "This window is empty until you send a message.";
      box.appendChild(empty);
      return;
    }
    state.messages.forEach(function (item) {
      var who = document.createElement("p");
      who.className = "desk-line who";
      var when = stamp(item.at);
      who.textContent = (item.role === "user" ? "You" : "Tbot") + (when ? " · " + when : "");
      var body = document.createElement("p");
      body.className = "desk-line " + (item.role === "user" ? "owner" : "tbot");
      body.textContent = item.content;
      box.appendChild(who);
      box.appendChild(body);
    });
    box.scrollTop = box.scrollHeight;
  }
  function sameThread(left, right) {
    if (left.length !== right.length) return false;
    for (var i = 0; i < left.length; i += 1) {
      if (left[i].role !== right[i].role || left[i].content !== right[i].content) return false;
    }
    return true;
  }
  function loadTranscript() {
    if (!active("talk")) return;
    post("/api/ui/owner/transcript", {}).then(function (data) {
      var remote = Array.isArray(data.messages) ? data.messages : [];
      if (state.sending) {
        var last = state.messages[state.messages.length - 1];
        var seen = remote.some(function (item) { return item.role === "user" && last && item.content === last.content; });
        if (!seen && last && last.local) remote = remote.concat([last]);
      }
      if (!sameThread(state.messages, remote)) {
        state.messages = remote;
        renderThread();
      }
    }).catch(function (error) {
      if (error && error.message !== "unauthorized") note("The shared thread is unavailable.", true);
    });
  }
  function laptopRows(laptop) {
    if (!laptop || !laptop.data_api) return [];
    var api = laptop.data_api;
    var rows = [{
      key: "laptop_data_api",
      tier: api.up ? "green" : "red",
      line: "This PC data api " + (api.port || "") + " " + (api.up ? "up" : "down")
    }];
    (Array.isArray(laptop.gateway) ? laptop.gateway : []).forEach(function (row) {
      var unused = row.expected === false;
      var name = unused ? "not used" : (row.up ? "up" : "down");
      rows.push({
        key: "laptop_gateway",
        tier: unused ? "yellow" : (row.up ? "green" : "red"),
        line: "This PC gateway " + (row.port || "") + " " + name
      });
    });
    var tail = Array.isArray(laptop.log_tail) ? laptop.log_tail : [];
    rows.push({
      key: "laptop_log",
      tier: tail.length ? "yellow" : "gray",
      line: tail.length ? ("This PC log: " + tail[tail.length - 1]) : "This PC offline log: no lines"
    });
    return rows;
  }
  function paintRows(data, seenEpoch) {
    var host = el("desk-health-rows");
    var summary = el("desk-health-summary");
    if (!host) return;
    var rows = Array.isArray(data.rows) ? data.rows.slice() : [];
    if (!rows.length && data.probe) {
      var api = data.probe.data_api || {};
      var gates = Array.isArray(data.probe.gateway) ? data.probe.gateway : [];
      rows.push({ key: "aws_data_api", tier: api.up ? "green" : "red", line: "AWS data api " + (api.port || "") + " " + (api.up ? "up" : "down") });
      gates.forEach(function (row) {
        var stateName = row.expected === false ? "not used" : (row.up ? "up" : "down");
        rows.push({ key: "aws_gateway", tier: row.expected === false ? "yellow" : (row.up ? "green" : "red"), line: "AWS gateway " + (row.port || "") + " " + stateName });
      });
    }
    var pcKeys = { gateway: "This PC · Gateway", whatsapp: "This PC · WhatsApp", logtail: "This PC · Logtail", data_api: "This PC · Data API", heal: "This PC · Self-heal" };
    var hasPc = rows.some(function (row) { return Object.prototype.hasOwnProperty.call(pcKeys, row.key); });
    if (hasPc) {
      rows = rows.map(function (row) {
        if (!pcKeys[row.key]) return row;
        return { key: row.key, tier: row.tier, line: pcKeys[row.key] + ": " + (row.line || "") };
      });
    } else {
      rows = laptopRows(data.laptop).concat(rows);
    }
    host.textContent = "";
    var worst = "green";
    rows.forEach(function (row) {
      if (row.tier === "red") worst = "red";
      else if (row.tier === "yellow" && worst !== "red") worst = "yellow";
      var line = document.createElement("div");
      line.className = "desk-row";
      var dot = document.createElement("span");
      dot.className = "desk-dot " + (row.tier || "gray");
      var text = document.createElement("span");
      text.textContent = row.line || "";
      line.appendChild(dot);
      line.appendChild(text);
      host.appendChild(line);
    });
    if (summary) {
      summary.textContent = worst === "red" ? "Overview · Needs attention" : (worst === "yellow" ? "Overview · Degraded" : (rows.length ? "Overview · OK" : "Overview · Probing"));
    }
    if (dutyCtl && dutyCtl.applyHealth(seenEpoch, data)) paintDutyDom();
  }
  function setDutyLine(id, text) {
    var node = el(id);
    if (!node) return;
    node.textContent = text || "";
    node.hidden = !text;
  }
  function paintDutyDom() {
    if (!dutyCtl) return;
    var view = dutyCtl.view(stamp);
    var sig = [view.brain, view.title, view.phase, view.writing, view.failure, view.switchError, view.switchLabel, view.pending ? "1" : "0", view.cursorModel, view.showCursorModel ? "1" : "0"].join("|");
    if (sig === state.dutySig) return;
    state.dutySig = sig;
    var node = el("desk-duty-state");
    if (node) {
      node.textContent = view.title;
      node.setAttribute("data-duty", view.brain);
    }
    var phase = el("desk-duty-phase");
    if (phase) phase.textContent = view.phase;
    setDutyLine("desk-duty-writing", view.writing);
    setDutyLine("desk-duty-failure", view.failure);
    setDutyLine("desk-duty-switch-error", view.switchError);
    var modelWrap = el("desk-duty-cursor-model-wrap");
    var modelSelect = el("desk-duty-cursor-model");
    if (modelWrap) modelWrap.hidden = !view.showCursorModel;
    if (modelSelect) {
      modelSelect.value = view.cursorModel === "grok-4.7" ? "grok-4.7" : "auto";
      modelSelect.disabled = view.pending || !view.showCursorModel;
    }
    var button = el("desk-duty-switch");
    if (button) {
      button.textContent = view.switchLabel;
      button.disabled = view.pending;
      button.setAttribute("aria-busy", view.pending ? "true" : "false");
    }
    var root = el("desk-duty");
    if (root) root.classList.toggle("is-pending", view.pending);
  }
  function postDuty(action) {
    var body = { duty: action.duty };
    if (action.duty === "cursor" && action.cursor_model) body.cursor_model = action.cursor_model;
    post("/api/ui/owner/duty", body).then(function (data) {
      dutyCtl.settleSwitch(action.epoch, data);
      paintDutyDom();
    }).catch(function (error) {
      if (error && error.message === "unauthorized") {
        dutyCtl.cancelSwitch(action.epoch);
        paintDutyDom();
        return;
      }
      dutyCtl.settleSwitch(action.epoch, { ok: false });
      paintDutyDom();
    });
  }
  function switchDuty(event) {
    if (event && event.preventDefault) event.preventDefault();
    if (!dutyCtl) return;
    var action = dutyCtl.beginSwitch();
    paintDutyDom();
    if (!action.send) return;
    postDuty(action);
  }
  function changeCursorModel(event) {
    if (!dutyCtl) return;
    var select = event && event.target ? event.target : el("desk-duty-cursor-model");
    var action = dutyCtl.beginModelChange(select ? select.value : "");
    paintDutyDom();
    if (!action.send) return;
    postDuty(action);
  }
  function healthQrView(data) {
    var raw = String((data && data.image_b64) || "");
    var linked = Boolean(data && data.state === "linked");
    var show = !linked && Boolean(data && data.state === "qr" && raw.length > 32);
    var message = (data && data.message) || "";
    return {
      show: show,
      src: show ? (raw.indexOf("data:image/") === 0 ? raw : ("data:image/png;base64," + raw)) : "",
      holdText: linked ? "Linked" : (message || "Waiting for signal..."),
      noteText: show ? message : ""
    };
  }
  function paintQr(data) {
    var image = el("desk-qr");
    var hold = el("desk-qr-hold");
    var caption = el("desk-qr-note");
    if (!image || !hold) return;
    var view = healthQrView(data);
    image.hidden = !view.show;
    hold.hidden = view.show;
    if (view.show) image.src = view.src;
    else image.removeAttribute("src");
    hold.textContent = view.holdText;
    if (caption) {
      caption.textContent = view.noteText;
      caption.hidden = !view.noteText;
    }
  }
  function loadHealth(wait) {
    if (!active("health")) return;
    var seq = state.healthSeq + 1;
    state.healthSeq = seq;
    var seenEpoch = dutyCtl ? dutyCtl.epoch() : 0;
    post("/api/ui/owner/health", {}).then(function (data) {
      if (seq !== state.healthSeq) return;
      paintRows(data, seenEpoch);
    }).catch(function (error) {
      if (seq !== state.healthSeq) return;
      if (error && error.message !== "unauthorized") paintRows({ rows: [{ key: "aws", tier: "red", line: "AWS health is unavailable" }] }, seenEpoch);
    });
    var qseq = state.qrSeq + 1;
    state.qrSeq = qseq;
    post("/api/ui/owner/wa-qr", { wait: Boolean(wait) }).then(function (data) {
      if (qseq !== state.qrSeq) return;
      paintQr(data);
    }).catch(function (error) {
      if (qseq !== state.qrSeq) return;
      if (error && error.message !== "unauthorized") paintQr({ state: "waiting", message: "AWS code is unavailable." });
    });
  }
  function historyForSend() {
    return state.messages.filter(function (item) { return !item.local; }).slice(-12).map(function (item) {
      return { role: item.role === "assistant" ? "assistant" : "user", content: String(item.content || "").slice(0, 2000) };
    });
  }
  function pollJob(requestId, tries) {
    if (tries > 90) {
      state.sending = false;
      note("Tbot did not answer in time. Nothing was sent.", true);
      return;
    }
    post("/api/ui/owner/talk/poll", { request_id: requestId }).then(function (data) {
      if (data.pending) {
        state.pollTimer = window.setTimeout(function () { pollJob(requestId, tries + 1); }, 2000);
        return;
      }
      state.sending = false;
      if (!data.ok) {
        note(data.error || "Tbot did not answer. Nothing was sent.", true);
        state.messages = state.messages.filter(function (item) { return !item.local; });
        renderThread();
        return;
      }
      note("");
      loadTranscript();
    }).catch(function (error) {
      state.sending = false;
      if (!error || error.message !== "unauthorized") note("Tbot did not answer. Nothing was sent.", true);
    });
  }
  function send(event) {
    event.preventDefault();
    if (state.sending) return;
    var input = el("desk-input");
    var text = input ? input.value.trim() : "";
    if (!text || text.charAt(0) === "/") {
      note(text ? "Slash commands stay on their existing path." : "Type a message first.", true);
      return;
    }
    var prior = historyForSend();
    state.sending = true;
    state.messages = state.messages.concat([{ role: "user", content: text, at: new Date().toISOString(), local: true }]);
    if (input) input.value = "";
    renderThread();
    note("Waiting for Tbot…");
    post("/api/ui/owner/talk", { text: text, history: prior }).then(function (data) {
      if (!data.ok || !data.request_id) {
        state.sending = false;
        state.messages = state.messages.filter(function (item) { return !item.local; });
        renderThread();
        note("Tbot did not accept the turn. Nothing was sent.", true);
        return;
      }
      pollJob(data.request_id, 0);
    }).catch(function (error) {
      state.sending = false;
      if (!error || error.message !== "unauthorized") note("Tbot did not answer. Nothing was sent.", true);
    });
  }
  function tick() {
    if (active("health")) loadHealth(false);
    if (active("talk")) loadTranscript();
  }
  var refresh = el("desk-qr-refresh");
  if (refresh) refresh.addEventListener("click", function () { loadHealth(true); });
  var dutySwitch = el("desk-duty-switch");
  if (dutySwitch) dutySwitch.addEventListener("click", switchDuty);
  var cursorModel = el("desk-duty-cursor-model");
  if (cursorModel) cursorModel.addEventListener("change", changeCursorModel);
  var form = el("desk-form");
  if (form) form.addEventListener("submit", send);
  window.addEventListener("hashchange", tick);
  state.healthTimer = window.setInterval(tick, 8000);
  renderThread();
  paintDutyDom();
  tick();
})();
