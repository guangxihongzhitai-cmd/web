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

test("VPN page lists Xray accounts and does not restore the Tailscale table", () => {
  assert.match(html, /data-module="vpn"/);
  assert.match(html, /备注名/);
  assert.match(html, /二维码\/URL/);
  assert.match(html, /月流量/);
  assert.match(html, /流量查询/);
  assert.match(html, /连接状态/);
  assert.match(html, /<th>月流量<\/th><th>流量查询<\/th><th>连接状态<\/th>/);
  assert.match(html, /id="vpn-account-rows"/);
  assert.doesNotMatch(html, /Remark name/);
  assert.doesNotMatch(html, /Tailscale network/);
  assert.match(html, /tbot-ui-vpn\.js\?v=20261229-hist1/);
  assert.match(html, /id="vpn-add"/);
  assert.match(html, /添加设备/);
  assert.match(nav, /"vpn":\["VPN"/);
});

test("VPN page can edit remarks, expiry, and revoke through the owner routes", () => {
  assert.match(vpn, /\/api\/ui\/owner\/vpn"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/remark"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/expire"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/revoke"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/add"/);
  assert.match(vpn, /vpn-add/);
  assert.match(vpn, /永久/);
  assert.match(vpn, /注销/);
  assert.match(vpn, /data\.accounts/);
});

test("VPN table opens a login-protected normal-size QR window instead of a thumbnail", () => {
  assert.match(vpn, /查看二维码/);
  assert.match(vpn, /tbot-ui-vpn-qr\.html\?account=/);
  assert.match(vpn, /target = "_blank"/);
  assert.match(vpn, /复制\/导入 URL/);
  assert.doesNotMatch(vpn, /image\.width = 72/);
  assert.doesNotMatch(vpn, /data:image\/svg\+xml/);
  assert.doesNotMatch(vpn, /share_url.*tbot-ui-vpn-qr/);
  assert.match(qrHtml, /tbot-ui-vpn-qr-session\.js/);
  assert.match(qrHtml, /tbot-ui-vpn-qr\.js/);
  assert.match(qrHtml, /img-src 'self' data: blob:/);
  assert.match(qrSession, /\/api\/ui\/session/);
  assert.match(qrSession, /tbot-login\.html/);
  assert.match(qrJs, /\/api\/ui\/owner\/vpn/);
  assert.match(qrJs, /credentials: "include"/);
  assert.match(qrJs, /account/);
  assert.match(qrJs, /\[1-4\]\[0-9\]\|50/);
  assert.doesNotMatch(qrJs, /share_url/);
  assert.match(qrJs, /data:image\/svg\+xml/);
  assert.match(css, /\.vpn-qr-image\{[^}]*width:min\(360px,86vw\)/);
  assert.match(css, /aspect-ratio:1\/1/);
});

test("VPN table opens a login-protected monthly traffic query page", () => {
  assert.match(vpn, /流量查询/);
  assert.match(vpn, /textContent = "查询"/);
  assert.match(vpn, /tbot-ui-vpn-traffic\.html\?account=/);
  assert.match(vpn, /window\.open/);
  assert.doesNotMatch(vpn, /share_url.*tbot-ui-vpn-traffic/);
  assert.match(trafficHtml, /tbot-ui-vpn-qr-session\.js/);
  assert.match(trafficHtml, /type="month"/);
  assert.match(trafficHtml, /流量查询/);
  assert.match(trafficJs, /\/api\/ui\/owner\/vpn\/traffic/);
  assert.match(trafficJs, /credentials: "include"/);
  assert.match(trafficJs, /无记录/);
  assert.doesNotMatch(trafficJs, /share_url/);
  assert.match(css, /vpn-traffic-month/);
});
