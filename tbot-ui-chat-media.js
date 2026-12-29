(function (root) {
  "use strict";
  var thumbs = new Map();
  var full = new Map();
  var observer = null;
  var observed = new Map();
  var queue = [];
  var active = 0;

  function delay(ms) { return new Promise(function (resolve) { root.setTimeout(resolve, ms); }); }

  function download(url, attempt, stillNeeded) {
    var controller = root.AbortController ? new root.AbortController() : null;
    var timer = controller ? root.setTimeout(function () { controller.abort(); }, 45000) : 0;
    var options = {credentials: "include", cache: "default"};
    if (controller) options.signal = controller.signal;
    return Promise.resolve().then(function () { return root.fetch(url, options); }).then(function (response) {
      if (!response.ok) {
        var error = new Error("HTTP " + response.status);
        error.status = response.status;
        throw error;
      }
      return response.blob();
    }).then(function (blob) {
      if (!blob || !blob.size) throw new Error("Empty attachment");
      return blob;
    }).catch(function (error) {
      var transient = !error.status || error.status === 408 || error.status === 429 || error.status >= 500;
      if (!attempt && transient && (!stillNeeded || stillNeeded())) {
        return delay(700).then(function () { return download(url, 1, stillNeeded); });
      }
      throw error;
    }).then(function (blob) {
      if (timer) root.clearTimeout(timer);
      return blob;
    }, function (error) {
      if (timer) root.clearTimeout(timer);
      throw error;
    });
  }

  function button(text) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.style.cssText = "font:inherit;color:var(--blue,#1769aa);background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;cursor:pointer";
    return b;
  }

  function anchor(url, text, className) {
    var a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = text;
    if (className) a.className = className;
    a.style.overflowWrap = "anywhere";
    return a;
  }

  function connected(node) { return !!node && node.isConnected; }

  function near(node) {
    if (!connected(node)) return false;
    var r = node.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    var top = 0, bottom = root.innerHeight || document.documentElement.clientHeight;
    var left = 0, right = root.innerWidth || document.documentElement.clientWidth;
    var p = node.parentElement;
    while (p && p !== document.body) {
      var style = root.getComputedStyle(p);
      if (/(auto|scroll|hidden|clip)/.test(style.overflowY + " " + style.overflowX)) {
        var pr = p.getBoundingClientRect();
        if (/(auto|scroll|hidden|clip)/.test(style.overflowY)) {
          top = Math.max(top, pr.top); bottom = Math.min(bottom, pr.bottom);
        }
        if (/(auto|scroll|hidden|clip)/.test(style.overflowX)) {
          left = Math.max(left, pr.left); right = Math.min(right, pr.right);
        }
      }
      p = p.parentElement;
    }
    return r.bottom > top && r.top < bottom && r.right > left && r.left < right;
  }

  function watch(node, start) {
    if (!root.IntersectionObserver) {
      // Older browsers: offer a tap-to-load control rather than downloading history.
      start.fallback();
      return;
    }
    if (!observer) {
      observer = new root.IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var callback = observed.get(entry.target);
          observer.unobserve(entry.target);
          observed.delete(entry.target);
          if (callback && connected(entry.target)) callback();
        });
        observed.forEach(function (callback, target) {
          if (!connected(target)) { observer.unobserve(target); observed.delete(target); }
        });
      }, {rootMargin: "0px", threshold: 0.01});
    }
    observed.set(node, start);
    observer.observe(node);
  }

  function pump() {
    while (active < 3 && queue.length) {
      var job = queue.shift();
      if (!connected(job.node)) { job.cancel(); continue; }
      if (!job.manual && !near(job.node)) {
        job.cancel();
        continue;
      }
      run(job);
    }
  }

  function run(job) {
    active++;
    download(job.url, 0, function () { return connected(job.node); }).then(job.resolve, job.reject).then(function () {
      active--;
      pump();
    });
  }

  function trimThumbs() {
    if (thumbs.size <= 80) return;
    var keys = Array.from(thumbs.keys());
    for (var i = 0; i < keys.length && thumbs.size > 60; i++) {
      var key = keys[i], entry = thumbs.get(key);
      if (!entry.url) continue;
      var used = Array.from(document.images).some(function (img) { return img.getAttribute("src") === entry.url; });
      if (!used) { URL.revokeObjectURL(entry.url); thumbs.delete(key); }
    }
  }

  function thumbnailUrl(url) {
    try {
      var u = new URL(url, document.baseURI);
      var api = new URL("https://api.hongzhtaichina.com");
      if ((u.hostname === api.hostname || u.origin === root.location.origin) && u.pathname === "/api/ui/media/file") {
        u.searchParams.set("thumb", "1");
        return u.toString();
      }
    } catch (e) {}
    return url;
  }

  function getFull(url) {
    var existing = full.get(url);
    if (existing) return existing.promise;
    var entry = {url: "", size: 0, created: Date.now()};
    entry.promise = download(url, 0).then(function (blob) {
      entry.url = URL.createObjectURL(blob);
      entry.size = blob.size;
      entry.created = Date.now();
      return entry.url;
    }).catch(function (error) {
      if (full.get(url) === entry) full.delete(url);
      throw error;
    });
    full.set(url, entry);
    // Release older full-file blobs only after giving opened tabs time to read them.
    var total = 0;
    full.forEach(function (item) { total += item.size; });
    full.forEach(function (item, key) {
      if (key !== url && total > 24 * 1024 * 1024 && item.url && Date.now() - item.created > 120000) {
        var used = Array.from(document.querySelectorAll("video,img,a")).some(function (node) {
          return node.getAttribute("src") === item.url || node.getAttribute("href") === item.url;
        });
        if (!used) { URL.revokeObjectURL(item.url); full.delete(key); total -= item.size; }
      }
    });
    return entry.promise;
  }

  function openAttachment(event, link, url, holder, label) {
    if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    var cached = full.get(url);
    if (cached && cached.url && link.href === cached.url) {
      root.open(cached.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (link.getAttribute("data-loading") === "1") return;
    // Open synchronously so mobile browsers retain the user's tap.
    var popup = root.open("about:blank", "_blank");
    if (popup) {
      try { popup.opener = null; } catch (e) {}
    }
    link.setAttribute("data-loading", "1");
    var oldStatus = holder.querySelector(".client-message-media-status");
    if (oldStatus) oldStatus.remove();
    getFull(url).then(function (blobUrl) {
      link.setAttribute("data-loading", "0");
      link.href = blobUrl;
      if (popup && !popup.closed) {
        popup.location.replace(blobUrl);
      } else {
        var status = document.createElement("div");
        status.className = "client-message-media-status";
        status.appendChild(anchor(blobUrl, "Open " + label, ""));
        holder.appendChild(status);
      }
    }).catch(function () {
      link.setAttribute("data-loading", "0");
      if (popup && !popup.closed) popup.close();
      var status = document.createElement("div");
      status.className = "client-message-media-status";
      status.textContent = "Could not open attachment. ";
      var retry = button("Retry");
      retry.addEventListener("click", function () { link.click(); });
      status.appendChild(retry);
      holder.appendChild(status);
    });
  }

  function render(parent, media, resolveUrl) {
    if (!parent || !Array.isArray(media) || !media.length) return;
    var box = document.createElement("div");
    box.className = "client-message-media-wrap";
    media.forEach(function (item) {
      if (!item || typeof item !== "object") return;
      var url = resolveUrl(item);
      if (!url) return;
      var kind = String(item.kind || "").toLowerCase();
      var label = String(item.label || (kind === "image" ? "Photo" : kind === "video" ? "Video" : "Open attachment"));
      var holder = document.createElement("div");
      holder.className = "client-message-media-item";
      holder.style.cssText = "min-width:0;max-width:100%;overflow-wrap:anywhere";

      if (kind === "image") {
        var frame = document.createElement("a");
        frame.href = url;
        frame.target = "_blank";
        frame.rel = "noopener noreferrer";
        frame.setAttribute("aria-label", "Open image: " + label);
        frame.style.cssText = "display:flex;align-items:center;justify-content:center;width:180px;max-width:100%;height:135px;background:#eef2f6;border:1px solid var(--line,#dbe5ef);border-radius:8px;overflow:hidden;font-size:12px;text-decoration:none";
        frame.textContent = "Photo";
        var img = document.createElement("img");
        img.className = "client-message-media";
        img.loading = "lazy";
        img.decoding = "async";
        img.alt = label;
        img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;border:0;border-radius:0";
        frame.appendChild(img);
        img.style.display = "none";
        holder.appendChild(frame);
        var original = anchor(url, "Open image", "");
        original.style.cssText = "display:none;font-size:12px";
        holder.appendChild(original);

        function attachOpen(link) {
          link.addEventListener("click", function (event) {
            openAttachment(event, link, url, holder, "image");
          });
        }
        attachOpen(frame);
        attachOpen(original);

        function show(src) {
          frame.textContent = "";
          img.src = src;
          img.style.display = "block";
          frame.appendChild(img);
        }
        function imageFailed() {
          if (!connected(holder)) return;
          // A response may already be cached when decoding fails.
          var entry = thumbs.get(url);
          if (entry && entry.url) {
            var usedElsewhere = Array.from(document.images).some(function (other) {
              return other !== img && other.getAttribute("src") === entry.url;
            });
            if (!usedElsewhere) URL.revokeObjectURL(entry.url);
            thumbs.delete(url);
          }
          frame.textContent = "Open image";
          original.remove();
          clearRetry();
          retry = button("Retry");
          retry.addEventListener("click", function () { clearRetry(); load(true); });
          holder.appendChild(retry);
        }
        var retry = null;
        function clearRetry() { if (retry) { retry.remove(); retry = null; } }
        img.addEventListener("error", imageFailed);

        function load(manual) {
          if (!connected(holder)) return;
          var entry = thumbs.get(url);
          if (entry && entry.url) { show(entry.url); return; }
          if (!entry) {
            entry = {};
            var current = entry;
            entry.promise = new Promise(function (resolve, reject) {
              queue.push({
                node: holder, url: thumbnailUrl(url), manual: manual === true,
                resolve: resolve, reject: reject,
                cancel: function () {
                  var e = new Error("Not visible"); e.deferred = true; reject(e);
                },
                again: function () { load(false); }
              });
              pump();
            }).then(function (blob) {
              current.url = URL.createObjectURL(blob);
              trimThumbs();
              return current.url;
            }).catch(function (error) {
              if (thumbs.get(url) === current) thumbs.delete(url);
              throw error;
            });
            thumbs.set(url, entry);
          }
          entry.promise.then(function (src) {
            if (connected(holder)) show(src);
          }).catch(function (error) {
            if (!connected(holder)) return;
            if (error && error.deferred) {
              watch(holder, start);
              return;
            }
            imageFailed();
          });
        }
        function start() { load(false); }
        start.fallback = function () {
          frame.textContent = "Open image";
        };
        Promise.resolve().then(function () {
          if (!connected(holder)) return;
          var cached = thumbs.get(url);
          if (cached && cached.url) show(cached.url);
          else watch(holder, start);
        });
      } else if (kind === "video") {
        holder.style.cssText += ";padding:8px;border:1px solid var(--line,#dbe5ef);border-radius:8px";
        var name = document.createElement("div");
        name.textContent = "Video · " + label;
        name.style.cssText = "font-size:12px;margin-bottom:6px";
        holder.appendChild(name);
        var play = button("▶ Play video");
        holder.appendChild(play);
        play.addEventListener("click", function () {
          play.disabled = true;
          play.textContent = "Loading video…";
          getFull(url).then(function (src) {
            var video = document.createElement("video");
            video.className = "client-message-media";
            video.controls = true;
            video.playsInline = true;
            video.preload = "metadata";
            video.style.cssText = "display:block;width:100%;max-width:420px;max-height:420px";
            video.src = src;
            if (play.parentNode) play.parentNode.replaceChild(video, play);
            video.addEventListener("error", function () {
              full.delete(url);
              video.replaceWith(play);
              play.disabled = false;
              play.textContent = "Retry playing video";
            }, {once: true});
            var playing = video.play();
            if (playing && playing.catch) playing.catch(function () {});
          }).catch(function () {
            play.disabled = false;
            play.textContent = "Could not load video. Retry";
          });
        });
      } else {
        var link = anchor(url, label, "client-message-attachment");
        link.setAttribute("rel", "noopener noreferrer");
        holder.appendChild(link);
        link.addEventListener("click", function (event) {
          openAttachment(event, link, url, holder, "document");
        });
      }
      box.appendChild(holder);
    });
    if (box.childNodes.length) parent.appendChild(box);
  }

  root.tbotChatMedia = {render: render};
})(window);
