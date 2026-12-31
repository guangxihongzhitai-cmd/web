const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../tbot-ui.html"), "utf8");
const nav = fs.readFileSync(path.join(__dirname, "../tbot-ui-nav-20260810.js"), "utf8");
const vpn = fs.readFileSync(path.join(__dirname, "../tbot-ui-vpn.js"), "utf8");
const qrHtml = fs.readFileSync(path.join(__dirname, "../tbot-ui-vpn-qr.html"), "utf8");
const qrJs = fs.readFileSync(path.join(__dirname, "../tbot-ui-vpn-qr.js"), "utf8");
const qrSession = fs.readFileSync(path.join(__dirname, "../tbot-ui-vpn-qr-session.js"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "../tbot-ui-modules.css"), "utf8");
const trafficHtml = fs.readFileSync(path.join(__dirname, "../tbot-ui-vpn-traffic.html"), "utf8");
const trafficJs = fs.readFileSync(path.join(__dirname, "../tbot-ui-vpn-traffic.js"), "utf8");

const chineseUi = /[\u4e00-\u9fff]/;

test("VPN page lists Xray accounts and does not restore the Tailscale table", () => {
  assert.match(html, /data-module="vpn"/);
  assert.match(html, />Remark /);
  assert.match(html, /QR \/ URL/);
  assert.match(html, /Monthly traffic/);
  assert.match(html, /Traffic query/);
  assert.match(html, />Status</);
  assert.match(html, /<th>Monthly traffic<\/th><th>Traffic query<\/th><th>Status<\/th><th>Delete device<\/th>/);
  assert.doesNotMatch(html, /<th>Delete device<\/th><th>Monthly traffic<\/th>/);
  assert.match(html, /id="vpn-account-rows"/);
  assert.match(html, /colspan="8"/);
  assert.doesNotMatch(html, /Tailscale network/);
  assert.match(html, /tbot-ui-vpn\.js\?v=20261229-en6/);
  assert.match(html, /tbot-ui-modules\.css\?v=20261231-vpn1/);
  assert.match(html, /id="vpn-v2rayn-download"/);
  assert.match(html, /id="vpn-v2rayn-download"[^>]*>Download</);
  assert.match(html, /https:\/\/github\.com\/2dust\/v2rayN\/releases\/latest\/download\/v2rayN-windows-64\.zip/);
  assert.match(css, /\.client-toolbar a\.module-action/);
  assert.match(html, /Lightsail remaining/);
  assert.match(html, /vpn-transfer-remaining/);
  assert.match(vpn, /vpn-transfer-remaining/);
  assert.match(css, /repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(html, /id="vpn-add"/);
  assert.match(html, /Add device/);
  assert.match(nav, /"vpn":\["VPN"/);
  const vpnPanel = html.slice(html.indexOf('data-panel="vpn"'), html.indexOf('data-panel="keypool"'));
  assert.doesNotMatch(vpnPanel, chineseUi);
});

test("VPN page can edit remarks, expiry, and delete a device through the owner routes", () => {
  assert.match(html, /Delete device/);
  assert.doesNotMatch(html, />Revoke</);
  assert.match(vpn, /\/api\/ui\/owner\/vpn"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/remark"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/expire"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/delete"/);
  assert.doesNotMatch(vpn, /\/api\/ui\/owner\/vpn\/revoke"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/add"/);
  assert.match(vpn, /vpn-add/);
  assert.match(vpn, /Never/);
  assert.match(vpn, /textContent = "Delete"/);
  assert.match(vpn, /placeholder = "delete"/);
  assert.match(vpn, /autocomplete", "off"/);
  assert.match(vpn, /spellcheck", "false"/);
  assert.match(vpn, /trim\(\)\.toLowerCase\(\) === "delete"/);
  assert.match(vpn, /button\.disabled = Boolean\(busy\) \|\| !confirmDeleteReady\(input\.value\)/);
  assert.match(vpn, /if \(!confirmDeleteReady\(input\.value\)\) return;/);
  assert.match(vpn, /tr\.appendChild\(status\);\s*tr\.appendChild\(revoke\);/);
  assert.match(vpn, /td\.colSpan = 8/);
  assert.match(css, /\.vpn-delete-confirm\{[^}]*width:78px/);
  assert.match(css, /\.vpn-account-table th:last-child,\.vpn-account-table td:last-child\{position:sticky/);
  assert.doesNotMatch(vpn, /Revoke/);
  assert.match(vpn, /Device deleted/);
  assert.match(vpn, /data\.accounts/);
  assert.match(vpn, /expires_on: expires/);
  assert.match(vpn, /"never"/);
  assert.match(vpn, /Account " \+ key/);
  assert.match(vpn, /next === shown && next !== stored/);
  assert.doesNotMatch(vpn.replace(/账号/g, ""), chineseUi);
});

test("VPN table opens a login-protected normal-size QR window instead of a thumbnail", () => {
  assert.match(vpn, /View QR/);
  assert.match(vpn, /tbot-ui-vpn-qr\.html\?account=/);
  assert.match(vpn, /target = "_blank"/);
  assert.match(vpn, /Copy \/ import URL/);
  assert.doesNotMatch(vpn, /image\.width = 72/);
  assert.doesNotMatch(vpn, /data:image\/svg\+xml/);
  assert.doesNotMatch(vpn, /share_url.*tbot-ui-vpn-qr/);
  assert.match(qrHtml, /tbot-ui-vpn-qr-session\.js/);
  assert.match(qrHtml, /tbot-ui-vpn-qr\.js\?v=20261229-en4/);
  assert.match(qrHtml, /Account QR/);
  assert.match(qrHtml, /img-src 'self' data: blob:/);
  assert.match(qrSession, /\/api\/ui\/session/);
  assert.match(qrSession, /tbot-login\.html/);
  assert.match(qrJs, /\/api\/ui\/owner\/vpn/);
  assert.match(qrJs, /credentials: "include"/);
  assert.match(qrJs, /account/);
  assert.match(qrJs, /\[1-4\]\[0-9\]\|50/);
  assert.doesNotMatch(qrJs, /share_url/);
  assert.match(qrJs, /data:image\/svg\+xml/);
  assert.match(qrJs, /Scan this QR code with Shadowrocket/);
  assert.match(css, /\.vpn-qr-image\{[^}]*width:min\(360px,86vw\)/);
  assert.match(css, /aspect-ratio:1\/1/);
  assert.doesNotMatch(qrHtml, chineseUi);
});

test("VPN table opens a login-protected monthly traffic query page", () => {
  assert.match(vpn, /Traffic query/);
  assert.match(vpn, /textContent = "Query"/);
  assert.match(vpn, /tbot-ui-vpn-traffic\.html\?account=/);
  assert.match(vpn, /window\.open/);
  assert.doesNotMatch(vpn, /share_url.*tbot-ui-vpn-traffic/);
  assert.match(trafficHtml, /tbot-ui-vpn-qr-session\.js/);
  assert.doesNotMatch(trafficHtml, /type="month"/);
  assert.match(trafficHtml, /id="vpn-traffic-year"/);
  assert.match(trafficHtml, /id="vpn-traffic-year" type="text"/);
  assert.doesNotMatch(trafficHtml, /<select id="vpn-traffic-year"/);
  assert.match(trafficHtml, /id="vpn-traffic-month"/);
  assert.match(trafficHtml, /<label>Year/);
  assert.match(trafficHtml, /<label>Month/);
  assert.match(trafficHtml, /Traffic query/);
  assert.match(trafficHtml, /tbot-ui-vpn-traffic\.js\?v=20261229-en4/);
  assert.match(vpn, /Account " \+ generated\[1\]/);
  assert.match(trafficHtml, /tbot-ui-modules\.css\?v=20261229-en3/);
  assert.match(trafficJs, /\/api\/ui\/owner\/vpn\/traffic/);
  assert.match(trafficJs, /credentials: "include"/);
  assert.match(trafficJs, /January/);
  assert.match(trafficJs, /December/);
  assert.match(trafficJs, /year \+ "-" \+ month/);
  assert.match(trafficJs, /Enter a 4-digit year/);
  assert.doesNotMatch(trafficJs, /year \+ 1/);
  assert.match(trafficJs, /No record/);
  assert.doesNotMatch(trafficJs, /share_url/);
  assert.match(css, /vpn-traffic-month/);
  assert.doesNotMatch(css, /input\[type="month"\]/);
  assert.doesNotMatch(trafficHtml, chineseUi);
});

test("VPN pages keep stored remarks and only display the generated default in English", () => {
  assert.match(vpn, /账号/);
  assert.match(qrJs, /账号/);
  assert.match(trafficJs, /账号/);
  assert.match(vpn, /displayRemark/);
  assert.match(qrJs, /displayRemark/);
  assert.match(trafficJs, /displayRemark/);
  const vpnUi = vpn.replace(/账号/g, "");
  const qrUi = qrJs.replace(/账号/g, "");
  const trafficUi = trafficJs.replace(/账号/g, "");
  assert.doesNotMatch(vpnUi, chineseUi);
  assert.doesNotMatch(qrUi, chineseUi);
  assert.doesNotMatch(trafficUi, chineseUi);
});

test("Delete stays locked until the row types delete, and a re-render does not copy that text to another row", async () => {
  const ids = {};
  function walk(node, visit) {
    visit(node);
    (node.children || []).forEach((child) => walk(child, visit));
  }
  function matches(node, selector) {
    if (selector === "tr[data-account-id]") return node.tagName === "TR" && Boolean(node.getAttribute("data-account-id"));
    if (selector === ".vpn-delete-confirm") return String(node.className || "").split(/\s+/).includes("vpn-delete-confirm");
    if (selector === ".module-panel.active") return String(node.className || "").split(/\s+/).includes("module-panel") && String(node.className || "").split(/\s+/).includes("active");
    return false;
  }
  function makeEl(tag) {
    const node = {
      tagName: String(tag || "div").toUpperCase(),
      children: [],
      attrs: {},
      listeners: {},
      className: "",
      value: "",
      disabled: false,
      type: "",
      placeholder: "",
      colSpan: 1,
      dataset: {},
      classList: {
        toggle(name, on) {
          const parts = new Set(String(node.className || "").split(/\s+/).filter(Boolean));
          if (on) parts.add(name); else parts.delete(name);
          node.className = Array.from(parts).join(" ");
        },
      },
      setAttribute(key, value) { node.attrs[key] = String(value); },
      getAttribute(key) { return Object.prototype.hasOwnProperty.call(node.attrs, key) ? node.attrs[key] : null; },
      appendChild(child) { node.children.push(child); child.parentNode = node; return child; },
      addEventListener(type, fn) {
        node.listeners[type] = node.listeners[type] || [];
        node.listeners[type].push(fn);
      },
      querySelector(selector) { return node.querySelectorAll(selector)[0] || null; },
      querySelectorAll(selector) {
        const found = [];
        walk(node, (item) => { if (item !== node && matches(item, selector)) found.push(item); });
        return found;
      },
    };
    Object.defineProperty(node, "textContent", {
      get() { return node._text || ""; },
      set(value) {
        node._text = String(value);
        if (value === "") node.children.length = 0;
      },
    });
    return node;
  }
  function register(id, extra) {
    const node = Object.assign(makeEl("div"), extra || {});
    ids[id] = node;
    return node;
  }
  [
    "vpn-status", "vpn-xray-state", "vpn-listen-state", "vpn-protocol", "vpn-connections",
    "vpn-version", "vpn-bind", "vpn-transfer-remaining", "vpn-transfer-note",
    "vpn-refresh", "vpn-add",
  ].forEach((id) => register(id));
  const rows = register("vpn-account-rows");
  const panel = makeEl("section");
  panel.className = "module-panel active";
  panel.setAttribute("data-panel", "vpn");

  const accounts = [
    { id: "1", remark: "账号 1", ip: "10.0.0.1", connected: true, month_ready: true, month_bytes: 2048 },
    { id: "2", remark: "账号 2", ip: "10.0.0.2", connected: false, month_ready: true, month_bytes: 1024 },
  ];
  const calls = [];
  const prev = {
    document: global.document,
    location: global.location,
    window: global.window,
    fetch: global.fetch,
    addEventListener: global.addEventListener,
    setInterval: global.setInterval,
    clearInterval: global.clearInterval,
  };
  global.document = {
    readyState: "complete",
    getElementById(id) { return ids[id] || null; },
    querySelector(selector) { return selector === ".module-panel.active" ? panel : null; },
    createElement(tag) { return makeEl(tag); },
    addEventListener() {},
  };
  global.location = { hash: "#vpn", replace() { throw new Error("unexpected redirect"); } };
  global.window = global;
  global.addEventListener = () => {};
  global.setInterval = () => 1;
  global.clearInterval = () => {};
  global.fetch = async (url, options) => {
    const pathName = String(url).replace("https://api.hongzhtaichina.com", "");
    const body = options && options.body ? JSON.parse(options.body) : {};
    calls.push({ path: pathName, body });
    if (pathName === "/api/ui/owner/vpn/delete") {
      const remaining = accounts.filter((account) => account.id !== body.id);
      accounts.splice(0, accounts.length, ...remaining);
    }
    return {
      status: 200,
      json: async () => ({
        ok: true,
        generated_at: "2026-12-29T10:00:00Z",
        panel: { xray_active: true, listen_443: true, protocol: "vless", security: "reality", network: "tcp", connections: 1, transfer: { ok: true, remaining_gb: 1200 } },
        accounts: accounts.slice(),
      }),
    };
  };

  function rowById(id) {
    return rows.children.find((tr) => tr.getAttribute("data-account-id") === id);
  }
  function deleteControls(id) {
    const tr = rowById(id);
    const labels = tr.children.map((td) => td.dataset.label);
    const cell = tr.children[tr.children.length - 1];
    const wrap = cell.children[0];
    return { labels, input: wrap.children[0], button: wrap.children[1] };
  }
  async function fire(node, type) {
    const list = node.listeners[type] || [];
    for (const fn of list) fn({ preventDefault() {}, target: node });
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  try {
    require("node:vm").runInThisContext(vpn, { filename: "tbot-ui-vpn.js" });
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(rows.children.length, 2);
    const first = deleteControls("1");
    assert.deepEqual(first.labels, ["Remark", "QR / URL", "IP", "Expiry", "Monthly traffic", "Traffic query", "Status", "Delete device"]);
    assert.equal(first.input.placeholder, "delete");
    assert.equal(first.input.getAttribute("autocomplete"), "off");
    assert.equal(first.input.getAttribute("spellcheck"), "false");
    assert.equal(first.button.disabled, true);
    await fire(first.button, "click");
    assert.equal(calls.filter((call) => call.path === "/api/ui/owner/vpn/delete").length, 0);

    first.input.value = "Delete ";
    await fire(first.input, "input");
    assert.equal(first.button.disabled, false);
    first.button.disabled = true;
    await fire(first.button, "click");
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(calls.filter((call) => call.path === "/api/ui/owner/vpn/delete").length, 1);
    assert.equal(calls.find((call) => call.path === "/api/ui/owner/vpn/delete").body.id, "1");
    assert.equal(rows.children.length, 1);
    const remaining = deleteControls("2");
    assert.equal(remaining.input.value, "");
    assert.equal(remaining.button.disabled, true);
    remaining.input.value = "nope";
    await fire(remaining.input, "input");
    assert.equal(remaining.button.disabled, true);
    remaining.button.disabled = false;
    await fire(remaining.button, "click");
    assert.equal(calls.filter((call) => call.path === "/api/ui/owner/vpn/delete").length, 1);
  } finally {
    if (prev.document === undefined) delete global.document; else global.document = prev.document;
    if (prev.location === undefined) delete global.location; else global.location = prev.location;
    if (prev.window === undefined) delete global.window; else global.window = prev.window;
    if (prev.fetch === undefined) delete global.fetch; else global.fetch = prev.fetch;
    if (prev.addEventListener === undefined) delete global.addEventListener; else global.addEventListener = prev.addEventListener;
    if (prev.setInterval === undefined) delete global.setInterval; else global.setInterval = prev.setInterval;
    if (prev.clearInterval === undefined) delete global.clearInterval; else global.clearInterval = prev.clearInterval;
  }
});
