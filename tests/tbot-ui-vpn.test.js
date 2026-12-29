const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../tbot-ui.html"), "utf8");
const nav = fs.readFileSync(path.join(__dirname, "../tbot-ui-nav-20260810.js"), "utf8");
const vpn = fs.readFileSync(path.join(__dirname, "../tbot-ui-vpn.js"), "utf8");

test("VPN page lists Xray accounts and does not restore the Tailscale table", () => {
  assert.match(html, /data-module="vpn"/);
  assert.match(html, /备注名/);
  assert.match(html, /二维码\/URL/);
  assert.match(html, /月流量/);
  assert.match(html, /连接状态/);
  assert.match(html, /id="vpn-account-rows"/);
  assert.doesNotMatch(html, /Remark name/);
  assert.doesNotMatch(html, /Tailscale network/);
  assert.match(html, /tbot-ui-vpn\.js\?v=20261229-acct2/);
  assert.match(nav, /"vpn":\["VPN"/);
});

test("VPN page can edit remarks, expiry, and revoke through the owner routes", () => {
  assert.match(vpn, /\/api\/ui\/owner\/vpn"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/remark"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/expire"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/revoke"/);
  assert.match(vpn, /永久/);
  assert.match(vpn, /注销/);
  assert.match(vpn, /data\.accounts/);
});
