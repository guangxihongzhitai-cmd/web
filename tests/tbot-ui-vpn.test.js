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
  assert.match(html, /<th>Monthly traffic<\/th><th>Traffic query<\/th><th>Status<\/th>/);
  assert.match(html, /id="vpn-account-rows"/);
  assert.doesNotMatch(html, /Tailscale network/);
  assert.match(html, /tbot-ui-vpn\.js\?v=20261229-en1/);
  assert.match(html, /tbot-ui-modules\.css\?v=20261229-en1/);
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
  assert.match(qrHtml, /tbot-ui-vpn-qr\.js\?v=20261229-en1/);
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
  assert.match(trafficHtml, /tbot-ui-vpn-traffic\.js\?v=20261229-en3/);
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
  assert.match(vpn, /账号 /);
  assert.match(qrJs, /账号 /);
  assert.match(trafficJs, /账号 /);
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
