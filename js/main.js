(function () {
  "use strict";

  if (typeof hztApplyMedia === "function") {
    hztApplyMedia();
  }

  var header = document.getElementById("site-header");
  var navLinks = document.querySelectorAll("[data-nav]");
  var sections = ["home", "products", "services", "about", "gallery", "contact"];
  var sectionEls = sections.map(function (id) {
    return document.getElementById(id);
  });

  function updateHeader() {
    if (header) {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    }
  }
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  function setActiveNav() {
    var current = "home";
    var scrollPos = window.scrollY + 140;
    sectionEls.forEach(function (el, i) {
      if (el && el.offsetTop <= scrollPos) {
        current = sections[i];
      }
    });
    navLinks.forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("data-nav") === current);
    });
  }
  window.addEventListener("scroll", setActiveNav, { passive: true });
  setActiveNav();

  var mobileBtn = document.getElementById("mobile-menu-btn");
  var mobileClose = document.getElementById("mobile-close-btn");
  var mobileNav = document.getElementById("mobile-nav");
  var mobileOverlay = document.getElementById("mobile-overlay");

  function openMobile() {
    mobileNav.classList.add("is-open");
    mobileOverlay.classList.add("is-open");
    mobileBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }

  function closeMobile() {
    mobileNav.classList.remove("is-open");
    mobileOverlay.classList.remove("is-open");
    mobileBtn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  if (mobileBtn) mobileBtn.addEventListener("click", openMobile);
  if (mobileClose) mobileClose.addEventListener("click", closeMobile);
  if (mobileOverlay) mobileOverlay.addEventListener("click", closeMobile);
  document.querySelectorAll(".mobile-nav-link").forEach(function (link) {
    link.addEventListener("click", closeMobile);
  });

  document.querySelectorAll(".btn-card[data-product]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var select = document.getElementById("equipment");
      if (select) {
        select.value = btn.getAttribute("data-product");
      }
    });
  });

  var quickForm = document.getElementById("quick-inquiry");
  if (quickForm) {
    quickForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var cat = document.getElementById("qi-category");
      var cond = document.getElementById("qi-condition");
      var brand = document.getElementById("qi-brand");
      var equip = document.getElementById("equipment");
      var msg = document.getElementById("message");
      if (equip && cat) equip.value = cat.value;
      if (msg) {
        msg.value =
          "Condition: " +
          (cond ? cond.value : "") +
          (brand && brand.value ? "\nBrand/Model: " + brand.value : "");
      }
      document.getElementById("contact").scrollIntoView({ behavior: "smooth" });
    });
  }

  var contactForm = document.getElementById("contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("name");
      var email = document.getElementById("email");
      var equipment = document.getElementById("equipment");
      var message = document.getElementById("message");
      var text = [
        "Hello, I am " + (name && name.value ? name.value : "a customer") + ".",
        "Equipment: " + (equipment ? equipment.value : ""),
        message && message.value ? "Details: " + message.value : "",
        email && email.value ? "Email: " + email.value : "",
      ].filter(Boolean).join("\n");
      // Static GitHub Pages has no backend. Route the secondary inquiry to the
      // same local WhatsApp contact instead of falsely claiming it was stored.
      window.open("https://wa.me/8613557716777?text=" + encodeURIComponent(text), "_blank", "noopener");
      alert("Your message is ready in WhatsApp. Please send it there for the fastest reply.");
    });
  }

  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    revealEls.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  var tbotFab = document.getElementById("tbot-fab");
  var tbotWrapper = document.getElementById("tbot-chat-wrapper");
  var tbotClose = document.getElementById("tbot-close-btn");

  function toggleChat(open) {
    var isOpen = open !== undefined ? open : !tbotWrapper.classList.contains("is-open");
    tbotWrapper.classList.toggle("is-open", isOpen);
    tbotFab.classList.toggle("is-active", isOpen);
    tbotFab.setAttribute("aria-expanded", String(isOpen));
    tbotWrapper.setAttribute("aria-hidden", String(!isOpen));
    tbotFab.innerHTML = isOpen
      ? '<i class="fa-solid fa-xmark"></i>'
      : '<i class="fa-solid fa-comment-dots"></i>';
  }

  if (tbotFab) tbotFab.addEventListener("click", function () { toggleChat(); });
  if (tbotClose) tbotClose.addEventListener("click", function () { toggleChat(false); });

  var supportForm = document.getElementById("public-support-form");
  var supportMessages = document.getElementById("tbot-chat-messages");
  // Anonymous identity is long-lived but random. It is deliberately
  // separate from the short-lived chat session and never derived from IP.
  // Safari/iPad privacy mode and blocked storage can throw synchronously from
  // both getItem and setItem. Storage failure must not abort the rest of the
  // customer-chat bootstrap; the in-memory fallback keeps this page usable.
  function safeStorage(name) {
    try {
      var store = window[name];
      if (!store) return null;
      var probe = "__hzt_probe__";
      store.setItem(probe, "1");
      store.removeItem(probe);
      return store;
    } catch (e) {
      return null;
    }
  }
  function safeGet(store, key, fallback) {
    try {
      var value = store && store.getItem(key);
      return value || fallback;
    } catch (e) {
      return fallback;
    }
  }
  function safeSet(store, key, value) {
    try {
      if (store) store.setItem(key, String(value));
    } catch (e) {
      // The browser may reject storage after the initial probe; keep the
      // in-memory value and continue using the public chat for this page.
    }
  }
  var hztLocalStorage = safeStorage("localStorage");
  var hztSessionStorage = safeStorage("sessionStorage");
  var publicVisitorId = safeGet(hztLocalStorage, "hzt_public_visitor_id", "");
  if (!publicVisitorId) {
    publicVisitorId = "v_" + ((window.crypto && crypto.randomUUID) ? crypto.randomUUID().replace(/-/g, "") : String(Date.now()) + Math.random().toString(16).slice(2));
    safeSet(hztLocalStorage, "hzt_public_visitor_id", publicVisitorId);
  }
  var supportSession = safeGet(hztSessionStorage, "hzt_support_session", "");
  if (!supportSession) {
    supportSession = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random();
    safeSet(hztSessionStorage, "hzt_support_session", supportSession);
  }
  function appendSupport(text, kind) {
    if (!supportMessages) return null;
    var row = document.createElement("p");
    row.className = "support-message " + (kind || "");
    row.textContent = text;
    supportMessages.appendChild(row);
    supportMessages.scrollTop = supportMessages.scrollHeight;
    return row;
  }
  function appendSupportFiles(item) {
    var files = item && Array.isArray(item.attachments) ? item.attachments : [];
    if (!files.length || !supportMessages) return;
    files.forEach(function (file) {
      var fileId = String((file && file.id) || "");
      if (!fileId) return;
      fetch("https://api.hongzhtaichina.com/api/clients/chat/file", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: supportSession, visitor_id: publicVisitorId, file_id: fileId })
      }).then(function (response) { return response.ok ? response.blob() : null; }).then(function (blob) {
        if (!blob) return;
        var url = URL.createObjectURL(blob);
        var kind = String((file && file.kind) || "");
        var name = String((file && file.name) || "file");
        var row = document.createElement("p");
        row.className = "support-message from-system";
        if (kind === "image") {
          var img = document.createElement("img");
          img.src = url;
          img.alt = name;
          img.style.maxWidth = "100%";
          row.appendChild(img);
        } else if (kind === "video") {
          var video = document.createElement("video");
          video.src = url;
          video.controls = true;
          video.style.maxWidth = "100%";
          row.appendChild(video);
        } else {
          var link = document.createElement("a");
          link.href = url;
          link.download = name;
          link.textContent = name;
          row.appendChild(link);
        }
        supportMessages.appendChild(row);
        supportMessages.scrollTop = supportMessages.scrollHeight;
      }).catch(function () {});
    });
  }
  var lastSupportReplyId = Number(safeGet(hztSessionStorage, "hzt_support_reply_cursor", "0") || 0);
  var supportPollInFlight = false;
  var seenSupportReplyIds = Object.create(null);
  var pendingSupportRows = Object.create(null);
  var pendingSupportTimers = Object.create(null);

  function startSupportPending(requestId) {
    var row = document.createElement("p");
    row.className = "support-message from-system support-pending";
    row.dataset.requestId = requestId;
    row.appendChild(document.createTextNode("Replying, please wait"));
    var dots = document.createElement("span");
    dots.className = "support-pending-dots";
    dots.setAttribute("aria-hidden", "true");
    row.appendChild(dots);
    if (supportMessages) {
      supportMessages.appendChild(row);
      supportMessages.scrollTop = supportMessages.scrollHeight;
    }
    var count = 0;
    pendingSupportRows[requestId] = row;
    pendingSupportTimers[requestId] = window.setInterval(function () {
      count = (count + 1) % 4;
      dots.textContent = ".".repeat(count);
    }, 450);
  }

  function stopSupportPending(requestId) {
    var key = String(requestId || "");
    if (pendingSupportTimers[key]) window.clearInterval(pendingSupportTimers[key]);
    var row = pendingSupportRows[key];
    if (row && row.parentNode) row.parentNode.removeChild(row);
    delete pendingSupportTimers[key];
    delete pendingSupportRows[key];
  }

  function stopPendingForReply(item) {
    var requestId = String((item && item.request_id) || "");
    if (requestId && pendingSupportRows[requestId]) {
      stopSupportPending(requestId);
      return;
    }
    // Older gateways may omit request_id in a poll row.  Remove the oldest
    // visible indicator rather than leaving a permanent “replying” bubble.
    var keys = Object.keys(pendingSupportRows);
    if (keys.length) stopSupportPending(keys[0]);
  }

  function pollSupportReplies() {
    // The timer and the post-submit retry can overlap while Brain is working.
    // Without a single-flight guard, both requests use the same cursor and
    // append the same outbound row twice when they return together.
    if (supportPollInFlight) return;
    supportPollInFlight = true;
    fetch("https://api.hongzhtaichina.com/api/clients/chat/poll", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: supportSession, visitor_id: publicVisitorId, after_id: lastSupportReplyId })
    }).then(function (response) { return response.ok ? response.json() : null; }).then(function (data) {
      if (!data || !Array.isArray(data.messages)) return;
      data.messages.forEach(function (item) {
        var id = Number(item.id || 0);
        if (!id || seenSupportReplyIds[id] || id <= lastSupportReplyId) return;
        seenSupportReplyIds[id] = true;
        if (id > lastSupportReplyId) lastSupportReplyId = id;
        stopPendingForReply(item);
        appendSupport(String(item.body || ""), "from-system");
        appendSupportFiles(item);
      });
      safeSet(hztSessionStorage, "hzt_support_reply_cursor", String(lastSupportReplyId));
    }).catch(function () {}).then(function () {
      supportPollInFlight = false;
    });
  }
  window.setInterval(pollSupportReplies, 2500);
  pollSupportReplies();
  if (supportForm) supportForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var field = document.getElementById("public-support-message");
    var message = field ? field.value.trim() : "";
    if (!message) return;
    var requestId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random();
    appendSupport(message, "from-customer");
    field.value = "";
    startSupportPending(requestId);
    /* The Cloudflare edge signs this request server-side before forwarding.
       No gateway secret or internal token is ever present in browser code. */
    fetch("https://api.hongzhtaichina.com/api/clients/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: supportSession, visitor_id: publicVisitorId, request_id: requestId, message: message })
    }).then(function (response) {
      if (!response || !response.ok) {
        stopSupportPending(requestId);
        appendSupport("The online channel is temporarily unavailable. Please WhatsApp +8613557716777 or visit our yard at Beihuaipo, Diyuan Road, Shajing Subdistrict, Jiangnan District, Nanning, Guangxi, China.", "from-system");
      }
      window.setTimeout(pollSupportReplies, 400);
    }).catch(function () {
      stopSupportPending(requestId);
      appendSupport("The online channel is temporarily unavailable. Please WhatsApp +8613557716777 or visit our yard at Beihuaipo, Diyuan Road, Shajing Subdistrict, Jiangnan District, Nanning, Guangxi, China.", "from-system");
    });
  });

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  if (typeof Swiper !== "undefined") {
    new Swiper(".hero-swiper", {
      loop: true,
      speed: 900,
      autoplay: { delay: 7000, disableOnInteraction: false },
      pagination: { el: ".hero-pagination", clickable: true },
      navigation: {
        nextEl: ".hero-nav-next",
        prevEl: ".hero-nav-prev",
      },
    });
  }

  var galleryEl = document.getElementById("media-gallery");
  if (galleryEl && "IntersectionObserver" in window) {
    var galObs = new IntersectionObserver(
      function (entries, obs) {
        if (entries[0].isIntersecting) {
          galleryEl.querySelectorAll(".reveal").forEach(function (el) {
            el.classList.add("is-visible");
          });
          obs.disconnect();
        }
      },
      { threshold: 0.05 }
    );
    galObs.observe(galleryEl);
  }
})();
