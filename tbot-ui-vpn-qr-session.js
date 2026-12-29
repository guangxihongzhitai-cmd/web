(function () {
  "use strict";
  fetch("https://api.hongzhtaichina.com/api/ui/session", { credentials: "include", cache: "no-store" })
    .then(function (response) {
      if (!response.ok) throw new Error("unauthorized");
    })
    .catch(function () {
      location.replace("./tbot-login.html");
    });
})();
