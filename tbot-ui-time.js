(function (root) {
  "use strict";
  function perthTime(value) {
    var text = String(value == null ? "" : value).trim();
    if (!text || text === "--" || text === "—" || text === "-") return "";
    var zoned = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text) || text.indexOf("T") !== -1;
    var ms = zoned ? Date.parse(text) : NaN;
    if (isNaN(ms)) return text.length > 32 ? text.slice(0, 32) : text;
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Australia/Perth",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date(ms));
    var map = {};
    parts.forEach(function (part) { map[part.type] = part.value; });
    var hour = map.hour === "24" ? "00" : map.hour;
    return map.year + "-" + map.month + "-" + map.day + " " + hour + ":" + map.minute + " (UTC+8)";
  }
  root.tbotPerthTime = perthTime;
  if (typeof module !== "undefined" && module.exports) module.exports = { perthTime: perthTime };
})(typeof globalThis !== "undefined" ? globalThis : this);
