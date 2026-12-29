(function () {
  "use strict";
  var API = "https://api.hongzhtaichina.com";
  var LIST_PATH = "/api/ui/owner/vpn";
  var REMARK_PATH = "/api/ui/owner/vpn/remark";
  var EXPIRE_PATH = "/api/ui/owner/vpn/expire";
  var DELETE_PATH = "/api/ui/owner/vpn/delete";
  var ADD_PATH = "/api/ui/owner/vpn/add";
  var timer = 0;
  var busy = "";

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
  function displayRemark(remark, id) {
    var text = String(remark || "").trim();
    var key = String(id || "").trim();
    var generated = text.match(/^账号\s*(\d+)$/);
    if (!text) return key ? ("Account " + key) : text;
    if (generated) return "Account " + generated[1];
    return text;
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
  function trafficText(account) {
    if (!account || account.month_ready !== true || account.month_bytes == null) return "Stats off";
    var bytes = Number(account.month_bytes || 0);
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }
  function statusText(account) {
    if (account && account.expired) return "Expired";
    if (account && account.connected) return "Connected";
    if (account && account.reload_required) return "Reload needed";
    return "Not connected";
  }
  function option(value, label, selected) {
    var node = document.createElement("option");
    node.value = value;
    node.textContent = label;
    node.selected = Boolean(selected);
    return node;
  }
  function expiryCell(account) {
    var td = document.createElement("td");
    var wrap = document.createElement("div");
    wrap.className = "vpn-expiry";
    var mode = document.createElement("select");
    mode.setAttribute("aria-label", "Expiry");
    var permanent = !account.expires_on;
    mode.appendChild(option("permanent", "Never", permanent));
    mode.appendChild(option("date", "Date", !permanent));
    var year = document.createElement("select");
    var month = document.createElement("select");
    var day = document.createElement("select");
    year.setAttribute("aria-label", "Year");
    month.setAttribute("aria-label", "Month");
    day.setAttribute("aria-label", "Day");
    var current = String(account.expires_on || "");
    var now = new Date();
    var selectedYear = current ? Number(current.slice(0, 4)) : now.getFullYear();
    var selectedMonth = current ? Number(current.slice(5, 7)) : now.getMonth() + 1;
    var selectedDay = current ? Number(current.slice(8, 10)) : now.getDate();
    for (var y = now.getFullYear(); y <= now.getFullYear() + 5; y += 1) year.appendChild(option(String(y), String(y), y === selectedYear));
    for (var m = 1; m <= 12; m += 1) month.appendChild(option(String(m), String(m), m === selectedMonth));
    for (var d = 1; d <= 31; d += 1) day.appendChild(option(String(d), String(d), d === selectedDay));
    function syncDisabled() {
      var locked = mode.value === "permanent";
      year.disabled = locked;
      month.disabled = locked;
      day.disabled = locked;
    }
    function save() {
      if (busy) return;
      var expires = mode.value === "permanent" ? "never" : (
        year.value + "-" + String(month.value).padStart(2, "0") + "-" + String(day.value).padStart(2, "0")
      );
      busy = account.id;
      post(EXPIRE_PATH, { id: account.id, expires_on: expires }).then(function (data) {
        busy = "";
        if (!data || data.ok === false) {
          setStatus((data && data.error) || "Expiry was not saved.", true);
          return;
        }
        renderAll(data);
        setStatus("Expiry saved.");
      }).catch(function (err) {
        busy = "";
        if (String(err && err.message) === "unauthorized") return;
        setStatus("Expiry was not saved.", true);
      });
    }
    mode.addEventListener("change", function () { syncDisabled(); save(); });
    year.addEventListener("change", save);
    month.addEventListener("change", save);
    day.addEventListener("change", save);
    syncDisabled();
    wrap.appendChild(mode);
    wrap.appendChild(year);
    wrap.appendChild(month);
    wrap.appendChild(day);
    td.appendChild(wrap);
    return td;
  }
  function remarkCell(account) {
    var td = document.createElement("td");
    var input = document.createElement("input");
    var stored = account.remark || "";
    var shown = displayRemark(stored, account.id);
    input.type = "text";
    input.maxLength = 40;
    input.className = "vpn-remark";
    input.value = shown;
    input.setAttribute("aria-label", "Remark");
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        input.blur();
      }
    });
    input.addEventListener("blur", function () {
      if (busy === account.id) return;
      var next = input.value || "";
      if (next === shown && next !== stored) return;
      busy = account.id;
      post(REMARK_PATH, { id: account.id, remark: next }).then(function (data) {
        busy = "";
        if (!data || data.ok === false) {
          setStatus((data && data.error) || "Remark was not saved.", true);
          return;
        }
        renderAll(data);
        setStatus("Remark saved.");
      }).catch(function (err) {
        busy = "";
        if (String(err && err.message) === "unauthorized") return;
        setStatus("Remark was not saved.", true);
      });
    });
    td.appendChild(input);
    return td;
  }
  function shareCell(account) {
    var td = document.createElement("td");
    td.className = "vpn-share";
    if (!account.share_url) {
      td.textContent = account.expired ? "Expired" : "Share link not ready";
      return td;
    }
    var qrLink = document.createElement("a");
    qrLink.href = "./tbot-ui-vpn-qr.html?account=" + encodeURIComponent(String(account.id || ""));
    qrLink.target = "_blank";
    qrLink.rel = "noopener";
    qrLink.textContent = "View QR";
    td.appendChild(qrLink);
    var link = document.createElement("a");
    link.href = "#";
    link.textContent = "Copy / import URL";
    link.addEventListener("click", function (event) {
      event.preventDefault();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(account.share_url).then(function () {
          setStatus("URL copied.");
        }).catch(function () {
          setStatus(account.share_url);
        });
      } else {
        setStatus(account.share_url);
      }
    });
    td.appendChild(link);
    return td;
  }
  function confirmDeleteReady(value) {
    return String(value || "").trim().toLowerCase() === "delete";
  }
  function readDeleteConfirms() {
    var saved = {};
    var body = el("vpn-account-rows");
    if (!body || !body.querySelectorAll) return saved;
    Array.prototype.forEach.call(body.querySelectorAll("tr[data-account-id]"), function (tr) {
      var id = tr.getAttribute("data-account-id");
      var input = tr.querySelector(".vpn-delete-confirm");
      if (id && input) saved[id] = input.value || "";
    });
    return saved;
  }
  function deleteCell(account, savedConfirm) {
    var td = document.createElement("td");
    var wrap = document.createElement("div");
    wrap.className = "vpn-delete";
    var input = document.createElement("input");
    input.type = "text";
    input.className = "vpn-delete-confirm";
    input.placeholder = "delete";
    input.setAttribute("autocomplete", "off");
    input.setAttribute("spellcheck", "false");
    input.setAttribute("aria-label", "Type delete to confirm");
    input.value = savedConfirm || "";
    var button = document.createElement("button");
    button.type = "button";
    button.className = "module-action";
    button.textContent = "Delete";
    function syncDeleteButton() {
      button.disabled = Boolean(busy) || !confirmDeleteReady(input.value);
    }
    input.addEventListener("input", syncDeleteButton);
    button.addEventListener("click", function () {
      if (busy) return;
      if (!confirmDeleteReady(input.value)) return;
      busy = account.id;
      button.disabled = true;
      input.disabled = true;
      post(DELETE_PATH, { id: account.id }).then(function (data) {
        busy = "";
        if (!data || data.ok === false) {
          input.disabled = false;
          syncDeleteButton();
          setStatus((data && data.error) || "Delete did not finish.", true);
          return;
        }
        renderAll(data);
        setStatus("Device deleted.");
      }).catch(function (err) {
        busy = "";
        input.disabled = false;
        syncDeleteButton();
        if (String(err && err.message) === "unauthorized") return;
        setStatus("Delete did not finish.", true);
      });
    });
    syncDeleteButton();
    wrap.appendChild(input);
    wrap.appendChild(button);
    td.appendChild(wrap);
    return td;
  }
  function renderAccounts(accounts) {
    var body = el("vpn-account-rows");
    if (!body) return;
    var savedConfirms = readDeleteConfirms();
    body.textContent = "";
    var rows = Array.isArray(accounts) ? accounts : [];
    if (!rows.length) {
      var empty = document.createElement("tr");
      var td = document.createElement("td");
      td.colSpan = 8;
      td.className = "vpn-empty";
      td.textContent = "Account list is not ready.";
      empty.appendChild(td);
      body.appendChild(empty);
      return;
    }
    rows.forEach(function (account) {
      var tr = document.createElement("tr");
      var accountId = String((account && account.id) || "");
      if (accountId) tr.setAttribute("data-account-id", accountId);
      var remark = remarkCell(account || {});
      var share = shareCell(account || {});
      var ip = document.createElement("td");
      ip.textContent = (account && (account.ip || account.last_seen)) ? (account.ip || stamp(account.last_seen)) : "";
      var expiry = expiryCell(account || {});
      var traffic = document.createElement("td");
      traffic.textContent = trafficText(account || {});
      var query = document.createElement("td");
      var queryButton = document.createElement("button");
      queryButton.type = "button";
      queryButton.className = "module-action";
      queryButton.textContent = "Query";
      queryButton.addEventListener("click", function () {
        window.open("./tbot-ui-vpn-traffic.html?account=" + encodeURIComponent(String((account && account.id) || "")), "_blank", "noopener");
      });
      query.appendChild(queryButton);
      var status = document.createElement("td");
      status.textContent = statusText(account || {});
      var revoke = deleteCell(account || {}, savedConfirms[accountId] || "");
      remark.dataset.label = "Remark";
      share.dataset.label = "QR / URL";
      ip.dataset.label = "IP";
      expiry.dataset.label = "Expiry";
      traffic.dataset.label = "Monthly traffic";
      query.dataset.label = "Traffic query";
      status.dataset.label = "Status";
      revoke.dataset.label = "Delete device";
      tr.appendChild(remark);
      tr.appendChild(share);
      tr.appendChild(ip);
      tr.appendChild(expiry);
      tr.appendChild(traffic);
      tr.appendChild(query);
      tr.appendChild(status);
      tr.appendChild(revoke);
      body.appendChild(tr);
    });
  }
  function renderPanel(panel) {
    var row = panel && typeof panel === "object" ? panel : null;
    if (!row) {
      setText("vpn-xray-state", "Unavailable");
      setText("vpn-listen-state", "Unavailable");
      setText("vpn-protocol", "Unavailable");
      setText("vpn-connections", "0");
      setText("vpn-version", "");
      setText("vpn-bind", "127.0.0.1:19090");
      setText("vpn-transfer-remaining", "Unavailable");
      setText("vpn-transfer-note", "Monthly transfer, updated daily");
      return;
    }
    setText("vpn-xray-state", yn(row.xray_active, "Active", "Down"));
    setText("vpn-listen-state", yn(row.listen_443, "Listening", "Closed"));
    setText("vpn-protocol", [row.protocol || "unknown", row.security || "unknown", row.network || ""].filter(Boolean).join(" / "));
    setText("vpn-connections", String(row.connections || 0));
    setText("vpn-version", row.xray_version || "");
    setText("vpn-bind", row.bind || "127.0.0.1:19090");
    var transfer = row.transfer && typeof row.transfer === "object" ? row.transfer : null;
    if (!transfer || transfer.ok !== true || transfer.remaining_gb == null) {
      setText("vpn-transfer-remaining", "Unavailable");
      setText("vpn-transfer-note", "Monthly transfer, updated daily");
      return;
    }
    var remaining = Number(transfer.remaining_gb);
    var label = remaining >= 1000 ? ((remaining / 1000).toFixed(2) + " TB") : (remaining.toFixed(1) + " GB");
    setText("vpn-transfer-remaining", label);
    setText("vpn-transfer-note", transfer.stale ? "Last daily reading" : "Monthly transfer, updated daily");
  }
  function renderAll(data) {
    renderPanel(data && data.panel);
    renderAccounts(data && data.accounts);
  }
  function load() {
    if (!panelActive()) return;
    post(LIST_PATH, {}).then(function (data) {
      if (!data || data.ok === false) {
        renderAll(null);
        setStatus((data && data.error) || "Xray dashboard is unavailable.", true);
        return;
      }
      renderAll(data);
      setStatus(data.generated_at ? ("Updated " + stamp(data.generated_at)) : "");
    }).catch(function (err) {
      if (String(err && err.message) === "unauthorized") return;
      renderAll(null);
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
    var add = el("vpn-add");
    if (add) add.addEventListener("click", function (event) {
      event.preventDefault();
      if (busy) return;
      busy = "add";
      post(ADD_PATH, {}).then(function (data) {
        busy = "";
        if (!data || data.ok === false) {
          setStatus((data && data.error) || "Add device did not finish.", true);
          return;
        }
        renderAll(data);
        setStatus("New device added.");
      }).catch(function (err) {
        busy = "";
        if (String(err && err.message) === "unauthorized") return;
        setStatus("Add device did not finish.", true);
      });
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
