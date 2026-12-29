(function () {
  "use strict";
  var API = "https://api.hongzhtaichina.com";
  var LIST_PATH = "/api/ui/owner/vpn";

  function el(id) { return document.getElementById(id); }
  function accountId() {
    var params = new URLSearchParams(window.location.search || "");
    var value = String(params.get("account") || "").trim();
    return /^(?:[1-9]|[1-4][0-9]|50)$/.test(value) ? value : "";
  }
  function displayRemark(remark, id) {
    var text = String(remark || "").trim();
    var key = String(id || "").trim();
    var generated = text.match(/^账号\s*(\d+)$/);
    if (!text) return key ? ("Account " + key) : text;
    if (generated) return "Account " + generated[1];
    return text;
  }
  function setStatus(text, isError) {
    var node = el("vpn-qr-status");
    if (!node) return;
    node.textContent = text || "";
    node.classList.toggle("is-error", Boolean(isError));
  }
  function showQr(account) {
    var image = el("vpn-qr-image");
    var title = el("vpn-qr-title");
    if (title) title.textContent = displayRemark(account.remark, account.id) + " QR";
    if (!account.qr_svg) {
      setStatus(account.expired ? "This account has expired." : "QR is not ready yet.", true);
      if (image) image.hidden = true;
      return;
    }
    if (image) {
      image.hidden = false;
      image.src = "data:image/svg+xml;utf8," + encodeURIComponent(account.qr_svg);
    }
    setStatus("Scan this QR code with Shadowrocket.");
  }
  function load() {
    var id = accountId();
    if (!id) {
      setStatus("Invalid account number.", true);
      return;
    }
    fetch(API + LIST_PATH, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: "{}"
    }).then(function (response) {
      return response.json().catch(function () { return { ok: false, error: "invalid_response" }; }).then(function (data) {
        if (response.status === 401 || (data && data.error === "unauthorized")) {
          location.replace("./tbot-login.html");
          return;
        }
        if (!data || data.ok === false) {
          setStatus((data && data.error) || "QR cannot be read right now.", true);
          return;
        }
        var rows = Array.isArray(data.accounts) ? data.accounts : [];
        var account = rows.filter(function (row) { return row && String(row.id) === id; })[0];
        if (!account) {
          setStatus("Account not found.", true);
          return;
        }
        showQr(account);
      });
    }).catch(function () {
      setStatus("QR cannot be read right now.", true);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
