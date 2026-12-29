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
  function setStatus(text, isError) {
    var node = el("vpn-qr-status");
    if (!node) return;
    node.textContent = text || "";
    node.classList.toggle("is-error", Boolean(isError));
  }
  function showQr(account) {
    var image = el("vpn-qr-image");
    var title = el("vpn-qr-title");
    if (title) title.textContent = (account.remark || ("账号 " + account.id)) + " 二维码";
    if (!account.qr_svg) {
      setStatus(account.expired ? "该账号已到期。" : "二维码尚未就绪。", true);
      if (image) image.hidden = true;
      return;
    }
    if (image) {
      image.hidden = false;
      image.src = "data:image/svg+xml;utf8," + encodeURIComponent(account.qr_svg);
    }
    setStatus("请用 Shadowrocket 扫描此二维码。");
  }
  function load() {
    var id = accountId();
    if (!id) {
      setStatus("账号编号无效。", true);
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
          setStatus((data && data.error) || "二维码暂时无法读取。", true);
          return;
        }
        var rows = Array.isArray(data.accounts) ? data.accounts : [];
        var account = rows.filter(function (row) { return row && String(row.id) === id; })[0];
        if (!account) {
          setStatus("找不到该账号。", true);
          return;
        }
        showQr(account);
      });
    }).catch(function () {
      setStatus("二维码暂时无法读取。", true);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
