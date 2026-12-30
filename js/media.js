/**
 * Site media — hero from pic/banner; body from OCR-checked panoramas + bigtree yard stock.
 */
(function (global) {
  "use strict";

  var BANNER = "pic/banner/";
  var PROD = "pic/products/";
  var GAL = "pic/gallery/";
  var BIG = "pic/bigtree/";
  var ABOUT = "pic/about/";

  function hztSrc(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    var clean = path.replace(/^\.\//, "");
    return (
      "./" +
      clean
        .split("/")
        .map(function (seg) {
          return encodeURIComponent(seg);
        })
        .join("/")
    );
  }

  global.HZT_MEDIA = {
    fallback: GAL + "zoomlion-sitrak-56m-left-front.jpg",
    logo: "logo.png",
    hero: {
      poster: BANNER + "zoomlion sitrak 51m right front (2).jpg",
      slides: [
        BANNER + "zoomlion sitrak 51m right front (2).jpg",
        BANNER + "xcmg xr460e photo.jpg",
        BANNER + "xcmg xr460e photo1.jpg",
      ],
    },
    products: {
      pump: PROD + "sany-60m-left-front.jpg",
      loader: PROD + "xcmg-lw500hv-left-front.jpg",
      excavator: PROD + "liugong-920e-excavator-side.jpg",
      rig: PROD + "xcmg-xr460e-side.jpg",
    },
    about: BIG + "xcmg-loader-yard-side.jpg",
    brands: {
      sany: GAL + "sany-60m-left-front.jpg",
      zoomlion: GAL + "zoomlion-sitrak-56m-left-front.jpg",
      liugong: BIG + "liugong-920e-excavator-side.jpg",
      xcmg: BIG + "xcmg-lw500hv-left-front.jpg",
      putzmeister: GAL + "putzmeister-isuzu-46m-left-front.jpg",
    },
    gallery: [
      /* Pump trucks — example photos, not unit-page listings unless a listing says so */
      { src: GAL + "sany-60m-left-front.jpg", alt: "SANY concrete pump truck on Mercedes-Benz chassis — example photo", w: 1920, h: 1440 },
      { src: GAL + "sany-47m-left-front.jpg", alt: "SANY 47m concrete pump truck on Isuzu chassis", w: 1920, h: 1440 },
      { src: GAL + "putzmeister-isuzu-46m-left-front.jpg", alt: "Putzmeister concrete pump truck on Isuzu chassis — example photo", w: 1440, h: 1920 },
      { src: GAL + "putzmeister-fleet-front.jpg", alt: "Putzmeister concrete pump trucks in the yard — example photo", w: 1920, h: 1440 },
      { src: GAL + "liugong-sitrak-56m-left-front.jpg", alt: "LiuGong concrete pump truck on Sitrak chassis, left front — example photo", w: 1920, h: 1440 },
      { src: GAL + "liugong-sitrak-56m-right-front.jpg", alt: "LiuGong concrete pump truck on Sitrak chassis, right front — example photo", w: 1920, h: 1440 },
      { src: GAL + "zoomlion-sitrak-56m-left-front.jpg", alt: "Zoomlion concrete pump truck on Sitrak chassis — example photo", w: 1440, h: 1920 },
      { src: GAL + "zoomlion-sitrak-51m-left-front.jpg", alt: "Zoomlion concrete pump truck on Sitrak chassis, left front — example photo", w: 1920, h: 1440 },
      { src: GAL + "zoomlion-sitrak-38m-left-side.jpg", alt: "Zoomlion concrete pump truck on Sitrak chassis, left side — example photo", w: 1920, h: 1440 },
      { src: GAL + "zoomlion-faw-47m-left-front.jpg", alt: "Zoomlion concrete pump truck on FAW chassis — example photo", w: 1440, h: 1920 },
      { src: GAL + "xcmg-xr460e-side.jpg", alt: "XCMG XR460E rotary drilling rig side view", w: 1707, h: 1280 },
      { src: GAL + "xcmg-xr460e-rear-side.jpg", alt: "XCMG XR460E rotary drilling rig rear side", w: 1707, h: 1280 },
      /* Bigtree — excavators / loaders / rollers / yards */
      { src: BIG + "liugong-920e-excavator-side.jpg", alt: "LiuGong 920E excavator side view", w: 608, h: 1080 },
      { src: BIG + "liugong-920e-excavator-transport-side.jpg", alt: "LiuGong 920E excavator on transport, side view", w: 960, h: 1280 },
      { src: BIG + "liugong-920e-excavator-transport-side1.jpg", alt: "LiuGong 920E excavator on transport, alternate side view", w: 960, h: 1280 },
      { src: BIG + "liebherr-he1430r-excavator-side.jpg", alt: "Liebherr excavator side view", w: 1080, h: 810 },
      { src: BIG + "liugong-excavator-yard-rear.jpg", alt: "LiuGong excavator in the yard, rear view", w: 488, h: 1080 },
      { src: BIG + "xcmg-loader-liugong-excavator-yard.jpg", alt: "XCMG loader and LiuGong excavator in the yard", w: 1080, h: 810 },
      { src: BIG + "xcmg-lw500hv-left-front.jpg", alt: "XCMG LW500HV wheel loader left front", w: 1080, h: 810 },
      { src: BIG + "xcmg-lw550hv-left-front.jpg", alt: "XCMG LW550HV wheel loader left front", w: 1080, h: 810 },
      { src: BIG + "xcmg-loader-yard-side.jpg", alt: "XCMG loader yard side view", w: 1080, h: 810 },
      { src: BIG + "liugong-loader-left-front.jpg", alt: "LiuGong wheel loader left front", w: 1080, h: 810 },
      { src: BIG + "sdlg-l956he-side.jpg", alt: "SDLG wheel loader side view", w: 1080, h: 608 },
      { src: BIG + "sdlg-l968f-left-front.jpg", alt: "SDLG wheel loader left front", w: 1080, h: 810 },
      { src: BIG + "sem-loader-transport-side.jpg", alt: "SEM wheel loader on transport, side view", w: 1080, h: 608 },
      { src: BIG + "sany-shantui-xcmg-roller-side.jpg", alt: "Road roller side view in the yard", w: 1080, h: 810 },
      { src: BIG + "sany-shantui-xcmg-roller-left-front.jpg", alt: "Road roller left front in the yard", w: 1080, h: 810 },
    ],
    videos: [
      {
        type: "youtube",
        id: "zYFHj9GAjFc",
        url: "https://youtube.com/shorts/zYFHj9GAjFc",
        label: "Open on YouTube Shorts",
      },
    ],
  };

  global.hztSrc = hztSrc;

  function bindImg(el, path) {
    if (!el || !path) return;
    var url = hztSrc(path);
    el.setAttribute("src", url);
    if (el.getAttribute("srcset")) {
      el.removeAttribute("srcset");
    }
    var pic = el.parentElement;
    if (pic && pic.tagName === "PICTURE") {
      var source = pic.querySelector('source[type="image/webp"]');
      if (source) {
        source.setAttribute("srcset", hztSrc(path.replace(/\.jpe?g$/i, ".webp")));
      }
    }
    el.onerror = function () {
      this.onerror = null;
      this.src = hztSrc(global.HZT_MEDIA.fallback);
    };
  }

  function renderGallery() {
    var galleryEl = document.getElementById("media-gallery");
    if (!galleryEl || !global.HZT_MEDIA.gallery) return;
    if (galleryEl.children.length) return;
    galleryEl.innerHTML = global.HZT_MEDIA.gallery
      .map(function (item) {
        var path = typeof item === "string" ? item : item.src;
        var alt = typeof item === "string" ? "Equipment photo" : item.alt;
        var url = hztSrc(path);
        var webp = hztSrc(path.replace(/\.jpe?g$/i, ".webp"));
        var dims =
          item && item.w && item.h
            ? ' width="' + item.w + '" height="' + item.h + '"'
            : "";
        return (
          '<a href="' +
          url +
          '" class="gallery-item reveal" target="_blank" rel="noopener">' +
          '<picture><source type="image/webp" srcset="' +
          webp +
          '" /><img src="' +
          url +
          '" alt="' +
          alt +
          '" loading="lazy"' +
          dims +
          " /></picture>" +
          "</a>"
        );
      })
      .join("");
  }

  function bindYoutubePosters(root) {
    var scope = root || document;
    scope.querySelectorAll("[data-yt-id]").forEach(function (card) {
      if (card.getAttribute("data-yt-bound") === "1") return;
      card.setAttribute("data-yt-bound", "1");
      var btn = card.querySelector(".yt-poster");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var id = card.getAttribute("data-yt-id");
        if (!id) return;
        var wrap = document.createElement("div");
        wrap.className = "yt-frame-wrap";
        wrap.innerHTML =
          '<iframe src="https://www.youtube-nocookie.com/embed/' +
          id +
          '?autoplay=1&rel=0&modestbranding=1" title="HZT YouTube video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
        btn.replaceWith(wrap);
      });
    });
  }

  function renderVideos() {
    var videosEl = document.getElementById("media-videos");
    if (!videosEl || !global.HZT_MEDIA.videos) return;
    videosEl.classList.add("video-grid-embed");
    videosEl.innerHTML = global.HZT_MEDIA.videos
      .map(function (item) {
        if (item.type === "youtube" && item.id) {
          var watchUrl = item.url || "https://www.youtube.com/shorts/" + item.id;
          return (
            '<div class="video-card video-card-youtube is-visible" data-yt-id="' +
            item.id +
            '">' +
            '<button type="button" class="yt-poster" aria-label="Play YouTube video">' +
            '<img src="https://i.ytimg.com/vi/' +
            item.id +
            '/hqdefault.jpg" alt="HZT YouTube video" width="480" height="360" loading="lazy" />' +
            '<span class="yt-play" aria-hidden="true"><i class="fa-solid fa-play"></i></span>' +
            "</button>" +
            '<p class="video-card-label"><a href="' +
            watchUrl +
            '" target="_blank" rel="noopener">' +
            (item.label || "Open on YouTube Shorts") +
            "</a></p></div>"
          );
        }
        return (
          '<div class="video-card is-visible">' +
          '<video controls preload="metadata" playsinline poster="' +
          hztSrc(global.HZT_MEDIA.hero.poster) +
          '"><source src="' +
          hztSrc(item.src) +
          '" type="video/mp4" /></video>' +
          '<p class="video-card-label">' +
          (item.label || "") +
          "</p></div>"
        );
      })
      .join("");
    bindYoutubePosters(videosEl);
  }

  global.hztApplyMedia = function () {
    document.querySelectorAll("[data-hzt-src]").forEach(function (el) {
      bindImg(el, el.getAttribute("data-hzt-src"));
    });

    var heroSlides = document.querySelectorAll(".hero-swiper .hero-slide img.hero-media");
    if (global.HZT_MEDIA.hero.slides) {
      global.HZT_MEDIA.hero.slides.forEach(function (path, i) {
        if (heroSlides[i]) bindImg(heroSlides[i], path);
      });
    }

    var productMap = {
      "product-pump": "pump",
      "product-loader": "loader",
      "product-excavator": "excavator",
      "product-rig": "rig",
    };
    Object.keys(productMap).forEach(function (id) {
      var card = document.getElementById(id);
      if (!card) return;
      var img = card.querySelector("img");
      var key = productMap[id];
      if (img && global.HZT_MEDIA.products[key]) {
        bindImg(img, global.HZT_MEDIA.products[key]);
      }
    });

    var brandKeys = ["sany", "zoomlion", "liugong", "xcmg", "putzmeister"];
    document.querySelectorAll(".brand-item img").forEach(function (img, i) {
      var key = brandKeys[i];
      if (key && global.HZT_MEDIA.brands[key]) {
        bindImg(img, global.HZT_MEDIA.brands[key]);
      }
    });

    renderGallery();
    renderVideos();
  };

  function bootMedia() {
    global.hztApplyMedia();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootMedia);
  } else {
    bootMedia();
  }
})(window);

