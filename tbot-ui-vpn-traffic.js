(function () {
  "use strict";
  var API = "https://api.hongzhtaichina.com";
  var TRAFFIC_PATH = "/api/ui/owner/vpn/traffic";

  function el(id) { return document.getElementById(id); }
  function accountId() {
    var params = new URLSearchParams(window.location.search || "");
    var value = String(params.get("account") || "").trim();
    return /^(?:[1-9]|[1-4][0-9]|50)$/.test(value) ? value : "";
  }
  function setText(id, text, isError) {
    var node = el(id);
    if (!node) return;
    node.textContent = text || "";
    node.classList.toggle("is-error", Boolean(isError));
  }
  function trafficText(bytes) {
    var value = Number(bytes || 0);
    if (value < 1024) return value + " B";
    if (value < 1024 * 1024) return (value / 1024).toFixed(1) + " KB";
    if (value < 1024 * 1024 * 1024) return (value / (1024 * 1024)).toFixed(1) + " MB";
    return (value / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }
  function query() {
    var id = accountId();
    var monthNode = el("vpn-traffic-month");
    var month = monthNode ? String(monthNode.value || "") : "";
    if (!id) {
      setText("vpn-traffic-status", "账号编号无效。", true);
      return;
    }
    if (!/^\d{4}-\d{2}$/.test(month)) {
      setText("vpn-traffic-status", "请选择月份。", true);
      return;
    }
    setText("vpn-traffic-status", "正在查询…");
    setText("vpn-traffic-result", "");
    fetch(API + TRAFFIC_PATH, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: id, month: month })
    }).then(function (response) {
      return response.json().catch(function () { return { ok: false, error: "invalid_response" }; }).then(function (data) {
        if (response.status === 401 || (data && data.error === "unauthorized")) {
          location.replace("./tbot-login.html");
          return;
        }
        if (!data || data.ok === false) {
          setText("vpn-traffic-status", (data && data.error) || "流量暂时无法查询。", true);
          return;
        }
        var title = el("vpn-traffic-title");
        if (title) title.textContent = (data.remark || ("账号 " + id)) + " 流量查询";
        if (data.recorded !== true || data.bytes == null) {
          setText("vpn-traffic-status", month + " 无记录。");
          setText("vpn-traffic-result", "该月没有保存的流量记录。");
          return;
        }
        setText("vpn-traffic-status", month + (data.current ? " 本月" : ""));
        setText("vpn-traffic-result", trafficText(data.bytes));
      });
    }).catch(function () {
      setText("vpn-traffic-status", "流量暂时无法查询。", true);
    });
  }
  function mount() {
    var button = el("vpn-traffic-query");
    var monthNode = el("vpn-traffic-month");
    if (monthNode && !monthNode.value) {
      var now = new Date();
      monthNode.value = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
    }
    if (button) button.addEventListener("click", query);
    if (!accountId()) setText("vpn-traffic-status", "账号编号无效。", true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
