(function () {
  "use strict";
  var API = "https://api.hongzhtaichina.com";
  var LIST_PATH = "/api/ui/owner/vpn";
  var timer = 0;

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
  function setText(id, value) {
    var node = el(id);
    if (node) node.textContent = value == null ? "" : String(value);
  }
  function yn(value, yes, no) {
    return value ? yes : no;
  }
  function renderPeers(peers) {
    var body = el("vpn-peer-rows");
    if (!body) return;
    body.textContent = "";
    var rows = Array.isArray(peers) ? peers : [];
    if (!rows.length) {
      var empty = document.createElement("tr");
      var td = document.createElement("td");
      td.colSpan = 3;
      td.className = "vpn-empty";
      td.textContent = "No client is connected to the Sydney Xray node.";
      empty.appendChild(td);
      body.appendChild(empty);
      return;
    }
    rows.forEach(function (peer) {
      var tr = document.createElement("tr");
      [peer.address || "", String(peer.connections || 0), stamp(peer.last_seen)].forEach(function (value) {
        var td = document.createElement("td");
        td.textContent = value;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  }
  function render(panel) {
    var row = panel && typeof panel === "object" ? panel : null;
    if (!row) {
      setText("vpn-xray-state", "Unavailable");
      setText("vpn-listen-state", "Unavailable");
      setText("vpn-protocol", "Unavailable");
      setText("vpn-connections", "0");
      setText("vpn-version", "");
      setText("vpn-bind", "127.0.0.1:19090");
      renderPeers([]);
      setStatus("Xray dashboard data is not available yet.", true);
      return;
    }
    setText("vpn-xray-state", yn(row.xray_active, "Active", "Down"));
    setText("vpn-listen-state", yn(row.listen_443, "Listening", "Closed"));
    setText("vpn-protocol", [row.protocol || "unknown", row.security || "unknown", row.network || ""].filter(Boolean).join(" / "));
    setText("vpn-connections", String(row.connections || 0));
    setText("vpn-version", row.xray_version || "");
    setText("vpn-bind", row.bind || "127.0.0.1:19090");
    renderPeers(row.peers || []);
    setStatus(row.generated_at ? ("Updated " + stamp(row.generated_at)) : "");
  }
  function load() {
    if (!panelActive()) return;
    post(LIST_PATH, {}).then(function (data) {
      if (!data || data.ok === false) {
        render(null);
        setStatus((data && data.error) || "Xray dashboard is unavailable.", true);
        return;
      }
      render(data.panel);
    }).catch(function (err) {
      if (String(err && err.message) === "unauthorized") return;
      render(null);
      setStatus("Xray dashboard is unavailable.", true);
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
