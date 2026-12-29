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
  function displayRemark(remark, id) {
    var text = String(remark || "").trim();
    var key = String(id || "").trim();
    if (!text || text === ("账号 " + key) || text === ("账号" + key)) return key ? ("Account " + key) : text;
    return text;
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
  var MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function selectedMonth() {
    var yearNode = el("vpn-traffic-year");
    var monthNode = el("vpn-traffic-month");
    var year = yearNode ? String(yearNode.value || "") : "";
    var month = monthNode ? String(monthNode.value || "") : "";
    if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month)) return "";
    return year + "-" + month;
  }
  function fillMonthChoices() {
    var yearNode = el("vpn-traffic-year");
    var monthNode = el("vpn-traffic-month");
    if (!yearNode || !monthNode) return;
    var now = new Date();
    var year = now.getFullYear();
    var month = String(now.getMonth() + 1).padStart(2, "0");
    yearNode.textContent = "";
    monthNode.textContent = "";
    for (var y = year - 5; y <= year + 1; y += 1) {
      var yearOption = document.createElement("option");
      yearOption.value = String(y);
      yearOption.textContent = String(y);
      yearOption.selected = y === year;
      yearNode.appendChild(yearOption);
    }
    for (var m = 1; m <= 12; m += 1) {
      var monthOption = document.createElement("option");
      var value = String(m).padStart(2, "0");
      monthOption.value = value;
      monthOption.textContent = MONTH_NAMES[m - 1];
      monthOption.selected = value === month;
      monthNode.appendChild(monthOption);
    }
  }
  function query() {
    var id = accountId();
    var month = selectedMonth();
    if (!id) {
      setText("vpn-traffic-status", "Invalid account number.", true);
      return;
    }
    if (!/^\d{4}-\d{2}$/.test(month)) {
      setText("vpn-traffic-status", "Choose a month.", true);
      return;
    }
    setText("vpn-traffic-status", "Querying…");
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
          setText("vpn-traffic-status", (data && data.error) || "Traffic cannot be queried right now.", true);
          return;
        }
        var title = el("vpn-traffic-title");
        if (title) title.textContent = displayRemark(data.remark, id) + " traffic query";
        if (data.recorded !== true || data.bytes == null) {
          setText("vpn-traffic-status", month + " No record.");
          setText("vpn-traffic-result", "No traffic record is stored for that month.");
          return;
        }
        setText("vpn-traffic-status", month + (data.current ? " This month" : ""));
        setText("vpn-traffic-result", trafficText(data.bytes));
      });
    }).catch(function () {
      setText("vpn-traffic-status", "Traffic cannot be queried right now.", true);
    });
  }
  function mount() {
    var button = el("vpn-traffic-query");
    fillMonthChoices();
    if (button) button.addEventListener("click", query);
    if (!accountId()) setText("vpn-traffic-status", "Invalid account number.", true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
