const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../tbot-ui.html"), "utf8");
const nav = fs.readFileSync(path.join(__dirname, "../tbot-ui-nav-20260810.js"), "utf8");
const vpn = fs.readFileSync(path.join(__dirname, "../tbot-ui-vpn.js"), "utf8");

test("sidebar Access page is VPN and the table starts with remark then device name", () => {
  assert.match(html, /data-module="vpn"/);
  assert.match(html, />VPN</);
  assert.doesNotMatch(html, /Whitelist &amp; Depts/);
  assert.match(html, /<th>Remark name<\/th><th>Device name<\/th><th>OS<\/th><th>Status<\/th><th>Last seen<\/th><th>Address<\/th>/);
  assert.match(html, /tbot-ui-vpn\.js/);
  assert.match(nav, /"vpn":\["VPN"/);
});

test("VPN page reads the Sydney machine list and saves the first-column remark", () => {
  assert.match(vpn, /\/api\/ui\/owner\/vpn"/);
  assert.match(vpn, /\/api\/ui\/owner\/vpn\/remark"/);
  assert.match(vpn, /remarkCell/);
  assert.match(vpn, /device\.device_name/);
  assert.match(vpn, /device\.os/);
  assert.match(vpn, /Connected/);
  assert.match(vpn, /saveRemark/);
});
