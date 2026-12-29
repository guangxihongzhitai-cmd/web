const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../tbot-ui.html"), "utf8");
const nav = fs.readFileSync(path.join(__dirname, "../tbot-ui-nav-20260810.js"), "utf8");
const vpn = fs.readFileSync(path.join(__dirname, "../tbot-ui-vpn.js"), "utf8");

test("sidebar Access page is VPN and the Tailscale machine table is gone", () => {
  assert.match(html, /data-module="vpn"/);
  assert.match(html, />VPN</);
  assert.doesNotMatch(html, /Remark name/);
  assert.doesNotMatch(html, /Tailscale network/);
  assert.match(html, /id="vpn-xray-state"/);
  assert.match(html, /id="vpn-peer-rows"/);
  assert.match(html, /tbot-ui-vpn\.js\?v=20261229-xray1/);
  assert.match(nav, /"vpn":\["VPN"/);
  assert.doesNotMatch(nav, /Sydney Tailscale machines/);
});

test("VPN page reads the owner Xray panel and does not save Tailscale remarks", () => {
  assert.match(vpn, /\/api\/ui\/owner\/vpn"/);
  assert.doesNotMatch(vpn, /\/api\/ui\/owner\/vpn\/remark"/);
  assert.doesNotMatch(vpn, /remarkCell/);
  assert.match(vpn, /data\.panel/);
  assert.match(vpn, /vpn-peer-rows/);
  assert.match(vpn, /Xray dashboard/);
});
