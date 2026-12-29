(function () {
  "use strict";
  var API = "https://api.hongzhtaichina.com";
  var LIST_PATH = "/api/ui/owner/vpn";
  var REMARK_PATH = "/api/ui/owner/vpn/remark";
  var EXPIRE_PATH = "/api/ui/owner/vpn/expire";
  var REVOKE_PATH = "/api/ui/owner/vpn/revoke";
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
    if (!account || account.month_ready !== true || account.month_bytes == null) return "统计未启用";
    var bytes = Number(account.month_bytes || 0);
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }
  function statusText(account) {
    if (account && account.expired) return "已到期";
    if (account && account.connected) return "已连接";
    if (account && account.reload_required) return "待重载";
    return "未连接";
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
    mode.setAttribute("aria-label", "到期");
    var permanent = !account.expires_on;
    mode.appendChild(option("permanent", "永久", permanent));
    mode.appendChild(option("date", "日期", !permanent));
    var year = document.createElement("select");
    var month = document.createElement("select");
    var day = document.createElement("select");
    year.setAttribute("aria-label", "年");
    month.setAttribute("aria-label", "月");
    day.setAttribute("aria-label", "日");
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
      var expires = mode.value === "permanent" ? "永久" : (
        year.value + "-" + String(month.value).padStart(2, "0") + "-" + String(day.value).padStart(2, "0")
      );
      busy = account.id;
      post(EXPIRE_PATH, { id: account.id, expires_on: expires }).then(function (data) {
        busy = "";
        if (!data || data.ok === false) {
          setStatus((data && data.error) || "到期日未保存。", true);
          return;
        }
        renderAll(data);
        setStatus("到期日已保存。");
      }).catch(function (err) {
        busy = "";
        if (String(err && err.message) === "unauthorized") return;
        setStatus("到期日未保存。", true);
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
    input.type = "text";
    input.maxLength = 40;
    input.className = "vpn-remark";
    input.value = account.remark || "";
    input.setAttribute("aria-label", "备注名");
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        input.blur();
      }
    });
    input.addEventListener("blur", function () {
      if (busy === account.id) return;
      busy = account.id;
      post(REMARK_PATH, { id: account.id, remark: input.value || "" }).then(function (data) {
        busy = "";
        if (!data || data.ok === false) {
          setStatus((data && data.error) || "备注名未保存。", true);
          return;
        }
        renderAll(data);
        setStatus("备注名已保存。");
      }).catch(function (err) {
        busy = "";
        if (String(err && err.message) === "unauthorized") return;
        setStatus("备注名未保存。", true);
      });
    });
    td.appendChild(input);
    return td;
  }
  function shareCell(account) {
    var td = document.createElement("td");
    td.className = "vpn-share";
    if (!account.share_url) {
      td.textContent = account.expired ? "已到期" : "分享参数未就绪";
      return td;
    }
    var qrLink = document.createElement("a");
    qrLink.href = "./tbot-ui-vpn-qr.html?account=" + encodeURIComponent(String(account.id || ""));
    qrLink.target = "_blank";
    qrLink.rel = "noopener";
    qrLink.textContent = "查看二维码";
    td.appendChild(qrLink);
    var link = document.createElement("a");
    link.href = "#";
    link.textContent = "复制/导入 URL";
    link.addEventListener("click", function (event) {
      event.preventDefault();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(account.share_url).then(function () {
          setStatus("URL 已复制。");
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
  function revokeCell(account) {
    var td = document.createElement("td");
    var button = document.createElement("button");
    button.type = "button";
    button.className = "module-action";
    button.textContent = "注销";
    button.addEventListener("click", function () {
      if (busy) return;
      busy = account.id;
      post(REVOKE_PATH, { id: account.id }).then(function (data) {
        busy = "";
        if (!data || data.ok === false) {
          setStatus((data && data.error) || "注销未完成。", true);
          return;
        }
        renderAll(data);
        setStatus("已签发新的二维码和 URL。若 API 已启用，旧凭证已从节点移除。");
      }).catch(function (err) {
        busy = "";
        if (String(err && err.message) === "unauthorized") return;
        setStatus("注销未完成。", true);
      });
    });
    td.appendChild(button);
    return td;
  }
  function renderAccounts(accounts) {
    var body = el("vpn-account-rows");
    if (!body) return;
    body.textContent = "";
    var rows = Array.isArray(accounts) ? accounts : [];
    if (!rows.length) {
      var empty = document.createElement("tr");
      var td = document.createElement("td");
      td.colSpan = 8;
      td.className = "vpn-empty";
      td.textContent = "账号列表尚未就绪。";
      empty.appendChild(td);
      body.appendChild(empty);
      return;
    }
    rows.forEach(function (account) {
      var tr = document.createElement("tr");
      var remark = remarkCell(account || {});
      var share = shareCell(account || {});
      var ip = document.createElement("td");
      ip.textContent = (account && (account.ip || account.last_seen)) ? (account.ip || stamp(account.last_seen)) : "";
      var expiry = expiryCell(account || {});
      var revoke = revokeCell(account || {});
      var traffic = document.createElement("td");
      traffic.textContent = trafficText(account || {});
      var query = document.createElement("td");
      var queryButton = document.createElement("button");
      queryButton.type = "button";
      queryButton.className = "module-action";
      queryButton.textContent = "查询";
      queryButton.addEventListener("click", function () {
        window.open("./tbot-ui-vpn-traffic.html?account=" + encodeURIComponent(String((account && account.id) || "")), "_blank", "noopener");
      });
      query.appendChild(queryButton);
      var status = document.createElement("td");
      status.textContent = statusText(account || {});
      remark.dataset.label = "备注名";
      share.dataset.label = "二维码/URL";
      ip.dataset.label = "IP";
      expiry.dataset.label = "到期";
      revoke.dataset.label = "注销";
      traffic.dataset.label = "月流量";
      query.dataset.label = "流量查询";
      status.dataset.label = "连接状态";
      tr.appendChild(remark);
      tr.appendChild(share);
      tr.appendChild(ip);
      tr.appendChild(expiry);
      tr.appendChild(revoke);
      tr.appendChild(traffic);
      tr.appendChild(query);
      tr.appendChild(status);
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
      return;
    }
    setText("vpn-xray-state", yn(row.xray_active, "Active", "Down"));
    setText("vpn-listen-state", yn(row.listen_443, "Listening", "Closed"));
    setText("vpn-protocol", [row.protocol || "unknown", row.security || "unknown", row.network || ""].filter(Boolean).join(" / "));
    setText("vpn-connections", String(row.connections || 0));
    setText("vpn-version", row.xray_version || "");
    setText("vpn-bind", row.bind || "127.0.0.1:19090");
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
          setStatus((data && data.error) || "添加设备未完成。", true);
          return;
        }
        renderAll(data);
        setStatus("已添加新设备。");
      }).catch(function (err) {
        busy = "";
        if (String(err && err.message) === "unauthorized") return;
        setStatus("添加设备未完成。", true);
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
