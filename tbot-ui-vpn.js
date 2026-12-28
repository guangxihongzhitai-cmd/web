(function () {
  "use strict";
  var API = "https://api.hongzhtaichina.com";
  var LIST_PATH = "/api/ui/owner/vpn";
  var REMARK_PATH = "/api/ui/owner/vpn/remark";
  var timer = 0;
  var saving = "";

  function el(id) { return document.getElementById(id); }
  function panelActive() {
    var panel = document.querySelector('.module-panel.active');
    return Boolean(panel && panel.getAttribute("data-panel") === "vpn");
  }
  function stamp(at) {
    if (window.tbotPerthTime) return window.tbotPerthTime(at) || "";
    var raw = String(at || "");
    if (raw.length < 16) return raw;
    return raw.slice(0, 10) + " " + raw.slice(11, 16);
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
  function setStatus(text, isError) {
    var node = el("vpn-status");
    if (!node) return;
    node.textContent = text || "";
    node.classList.toggle("is-error", Boolean(isError));
  }
  function cell(text) {
    var td = document.createElement("td");
    td.textContent = text == null ? "" : String(text);
    return td;
  }
  function statusCell(device) {
    var td = document.createElement("td");
    var connected = device && (device.status === "connected" || device.online);
    var pill = document.createElement("span");
    pill.className = "vpn-state" + (connected ? " is-connected" : " is-offline");
    pill.textContent = connected ? "Connected" : "Offline";
    td.appendChild(pill);
    return td;
  }
  function remarkCell(device) {
    var td = document.createElement("td");
    var input = document.createElement("input");
    input.type = "text";
    input.maxLength = 40;
    input.className = "vpn-remark";
    input.value = device.remark || "";
    input.setAttribute("aria-label", "Remark name");
    input.dataset.deviceId = device.id || "";
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        input.blur();
      }
    });
    input.addEventListener("blur", function () {
      saveRemark(input);
    });
    td.appendChild(input);
    return td;
  }
  function lastSeenText(device) {
    if (device && (device.status === "connected" || device.online)) return "Connected";
    return stamp(device && device.last_seen);
  }
  function render(devices, connectedCount) {
    var body = el("vpn-rows");
    var count = el("vpn-count");
    var connected = el("vpn-connected");
    if (!body) return;
    body.textContent = "";
    var rows = Array.isArray(devices) ? devices : [];
    if (count) count.textContent = String(rows.length);
    if (connected) {
      var live = connectedCount;
      if (live == null) live = rows.filter(function (row) { return row && (row.status === "connected" || row.online); }).length;
      connected.textContent = String(live);
    }
    if (!rows.length) {
      var empty = document.createElement("tr");
      var td = document.createElement("td");
      td.colSpan = 6;
      td.className = "vpn-empty";
      td.textContent = "No machine is listed on the Sydney VPN.";
      empty.appendChild(td);
      body.appendChild(empty);
      return;
    }
    rows.forEach(function (device) {
      var tr = document.createElement("tr");
      tr.appendChild(remarkCell(device || {}));
      tr.appendChild(cell(device.device_name || device.address || ""));
      tr.appendChild(cell(device.os || ""));
      tr.appendChild(statusCell(device || {}));
      tr.appendChild(cell(lastSeenText(device || {})));
      tr.appendChild(cell(device.address || device.source_ip || ""));
      body.appendChild(tr);
    });
  }
  function load() {
    if (!panelActive()) return;
    post(LIST_PATH, {}).then(function (data) {
      if (!data || data.ok === false) {
        setStatus((data && data.error) || "VPN list is unavailable.", true);
        return;
      }
      render(data.devices || [], data.connected);
      setStatus(data.generated_at ? ("Updated " + stamp(data.generated_at)) : "");
    }).catch(function (err) {
      if (String(err && err.message) === "unauthorized") return;
      setStatus("VPN list is unavailable.", true);
    });
  }
  function saveRemark(input) {
    var id = input && input.dataset.deviceId;
    if (!id || saving === id) return;
    saving = id;
    post(REMARK_PATH, { id: id, remark: input.value || "" }).then(function (data) {
      saving = "";
      if (!data || data.ok === false) {
        setStatus((data && data.error) || "Remark was not saved.", true);
        return;
      }
      render(data.devices || [], data.connected);
      setStatus("Remark saved.");
    }).catch(function (err) {
      saving = "";
      if (String(err && err.message) === "unauthorized") return;
      setStatus("Remark was not saved.", true);
    });
  }
  function start() {
    if (timer) window.clearInterval(timer);
    load();
    timer = window.setInterval(load, 8000);
  }
  function mount() {
    var refresh = el("vpn-refresh");
    if (refresh) refresh.addEventListener("click", function (event) {
      event.preventDefault();
      load();
    });
    window.addEventListener("hashchange", function () {
      if (panelActive()) start();
    });
    document.addEventListener("click", function (event) {
      var link = event.target.closest && event.target.closest('.side-link[data-module="vpn"]');
      if (link) window.setTimeout(start, 0);
    });
    if (panelActive()) start();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
