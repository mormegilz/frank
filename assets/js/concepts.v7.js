/* ==========================================================================
   THE OUT OF LAB (T-O-O-L) — Concept Prototypes JS (v6)
   Solo i 2 prototipi tenuti (zero duplicazione di contenuti o media):
     1 = Studio Monografia  (index1.html -> ?c=1) — interni approvati + titoli
         di coda scorrevoli di tutti i 23 progetti in home
     3 = Libro Orizzontale  (index3.html -> ?c=3) — copertina con immagine,
         pulsantoni semitrasparenti ‹ › dentro la slide, doppia barra in fondo
         (Pagine interne + Capitoli/progetti), ZERO numerazione!
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "toolConcept";

  // Elenco canonico dei capitoli: Cover (index3.html) + 23 progetti (ZERO numeri!)
  var CHAPTERS = [
    ["__cover__", "Cover"],
    ["masure-dom-ino", "Masure Dom-ino"],
    ["xrismos", "Xrismos"],
    ["four-seasons", "Four Seasons"],
    ["four-corners-pavilion", "Four Corners Pavilion"],
    ["driades", "Driades"],
    ["situationist-headquarters-athens", "Situationist Headquarters"],
    ["side-effects", "Side Effects"],
    ["fresh-air", "Fresh Air"],
    ["mobka", "MOBKA"],
    ["marcos-apartment", "Marco’s Apartment"],
    ["stegosaurus", "Stegosaurus"],
    ["stego", "Stegosaurus Carrying Case"],
    ["sand-roads", "Roads of the Missing Sand"],
    ["king-kongs-cage", "King Kong’s Cage"],
    ["kato-kamareia", "Kato Kamareia, Chora"],
    ["corten-sunset", "Corten Sunset"],
    ["beebox", "BEEBOX"],
    ["periptero", "Periptero"],
    ["this-old-house", "This Old House"],
    ["out-of-pompeii", "Out of Pompeii"],
    ["zooming-in", "Zooming-In"],
    ["biennale-architettura-2016", "Biennale Architettura 2016"],
    ["modellini", "Modellini"],
  ];

  function chapterHref(slug, prefix) {
    if (slug === "__cover__") return prefix + "index3.html";
    return prefix + "works/" + slug + "/?c=3";
  }

  function currentChapterSlug() {
    if (document.body && document.body.classList.contains("page-home")) return "__cover__";
    var m = window.location.pathname.match(/\/works\/([^/]+)\/?/);
    return m ? m[1] : "";
  }

  function getActiveConcept() {
    var params = new URLSearchParams(window.location.search);
    var fromUrl = params.get("c");
    if (fromUrl === "1" || fromUrl === "3") {
      try { sessionStorage.setItem(STORAGE_KEY, fromUrl); } catch (_) {}
      return fromUrl;
    }
    var fromDom = document.documentElement.getAttribute("data-concept") ||
      (document.body && document.body.getAttribute("data-concept"));
    if (fromDom === "1" || fromDom === "3") {
      try { sessionStorage.setItem(STORAGE_KEY, fromDom); } catch (_) {}
      return fromDom;
    }
    try {
      var stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored === "1" || stored === "3") return stored;
    } catch (_) {}
    return "";
  }

  function rootPrefix() {
    var p = window.location.pathname;
    if (p.indexOf("/works/") !== -1) {
      var after = p.split("/works/")[1] || "";
      return after.replace(/index\.html$/, "").replace(/^\/+|\/+$/g, "") ? "../../" : "../";
    }
    if (p.indexOf("/pgc_simply_gallery/") !== -1) return "../../";
    if (p.indexOf("/about/") !== -1 || p.indexOf("/privacy-policy/") !== -1 || p.indexOf("/simply_galleries/") !== -1) {
      return "../";
    }
    return "";
  }

  function currentWorkSlug() {
    var m = window.location.pathname.match(/\/works\/([^/]+)\/?/);
    return m ? m[1] : "";
  }

  function isLocalHtmlHref(href) {
    if (!href) return false;
    if (/^(https?:|mailto:|tel:|#|javascript:|data:)/i.test(href)) return false;
    if (/\.(pdf|jpe?g|png|webp|gif|mp4|webm|svg|css|js|xml|txt)$/i.test(href.split("?")[0].split("#")[0])) {
      return false;
    }
    return true;
  }

  function propagateConceptLinks(concept) {
    if (!concept) return;
    document.querySelectorAll("a[href]").forEach(function (a) {
      var href = a.getAttribute("href");
      if (!isLocalHtmlHref(href)) return;
      var parts = href.split("#");
      var base = parts[0];
      var hash = parts[1] ? "#" + parts[1] : "";
      if (/index[13]\.html$/.test(base) || /index\.html$/.test(base)) return;

      if (a.classList.contains("brand")) {
        var prefix = base.replace(/index\.html$/, "");
        if (prefix === "./" || prefix === "") prefix = "";
        a.setAttribute("href", prefix + "index" + concept + ".html");
        return;
      }

      if (/[?&]c=/.test(base)) return;
      var sep = base.indexOf("?") === -1 ? "?" : "&";
      a.setAttribute("href", base + sep + "c=" + concept + hash);
    });
  }

  function extractNavigableItems(article) {
    var langSwitch = article.querySelector(".tool-lang-switch");
    var hasLang = !!langSwitch;

    var textItems = [];
    var accordions = Array.prototype.slice.call(article.querySelectorAll("details.tool-native-acc"));

    if (accordions.length > 0) {
      accordions.forEach(function (acc, i) {
        var sum = acc.querySelector("summary");
        var body = acc.querySelector(".tool-native-acc-body");
        if (!body) return;
        var cloneBody = document.createElement("div");
        cloneBody.innerHTML = body.innerHTML;
        cloneBody.querySelectorAll("figure, img, video, .pdf-block, .wp-block-gallery").forEach(function (el) { el.remove(); });
        if (cloneBody.textContent.replace(/\s+/g, "").length < 15) return;

        var titleEl = null;
        if (sum) {
          titleEl = document.createElement("div");
          titleEl.className = "stage-text-heading";
          titleEl.innerHTML = sum.innerHTML;
        }
        var label = accordions.length > 1 ? ("TXT " + (i + 1)) : "TXT";
        var plainTitle = sum ? sum.textContent.replace(/\s+/g, " ").trim() : "Text";
        textItems.push({
          type: "text",
          badge: label,
          titleEl: titleEl,
          bodyEl: cloneBody,
          caption: plainTitle.slice(0, 90),
        });
      });

      var extra = document.createElement("div");
      extra.innerHTML = article.innerHTML;
      extra.querySelectorAll("details, .tool-lang-switch, figure, img, video, .pdf-block, .wp-block-gallery").forEach(function (el) {
        el.remove();
      });
      extra.querySelectorAll("p, div").forEach(function (el) {
        if (!el.textContent.trim() && !el.querySelector("a, blockquote")) el.remove();
      });
      if (extra.textContent.replace(/\s+/g, "").length > 35) {
        textItems.unshift({
          type: "text",
          badge: "INTRO",
          titleEl: null,
          bodyEl: extra,
          caption: "Introduction",
        });
      }
    } else {
      var clone = document.createElement("div");
      clone.innerHTML = article.innerHTML;
      clone.querySelectorAll(".tool-lang-switch, figure, img, video, .pdf-block, .wp-block-gallery").forEach(function (el) {
        el.remove();
      });
      clone.querySelectorAll("p, div").forEach(function (el) {
        if (!el.textContent.trim() && !el.querySelector("a, blockquote")) el.remove();
      });
      if (clone.textContent.replace(/\s+/g, "").length > 20 || clone.querySelector("blockquote, a")) {
        textItems.push({
          type: "text",
          badge: "TXT",
          titleEl: null,
          bodyEl: clone,
          caption: "Text",
        });
      }
    }

    var mediaItems = [];
    var seenSrc = new Set();
    article.querySelectorAll("img").forEach(function (img) {
      if (img.closest(".pdf-block")) return;
      var src = img.getAttribute("data-full-src") || img.getAttribute("src") || "";
      if (!src || seenSrc.has(src)) return;
      seenSrc.add(src);
      var fig = img.closest("figure");
      var cap = fig ? fig.querySelector("figcaption") : null;
      var alt = img.getAttribute("alt") || "";
      var caption = (cap && cap.textContent.trim()) || (alt.indexOf("http") === 0 ? "" : alt);
      mediaItems.push({
        type: "image",
        src: img.getAttribute("src"),
        fullSrc: src,
        alt: alt,
        caption: caption,
        thumb: img.getAttribute("src"),
      });
    });

    article.querySelectorAll("video").forEach(function (vid) {
      var fig = vid.closest("figure");
      var cap = fig ? fig.querySelector("figcaption") : null;
      mediaItems.push({
        type: "video",
        badge: "VID",
        src: vid.getAttribute("src") || "",
        poster: vid.getAttribute("poster") || "",
        label: vid.getAttribute("aria-label") || "Video",
        caption: (cap && cap.textContent.trim()) || vid.getAttribute("aria-label") || "Video",
      });
    });

    article.querySelectorAll(".pdf-block").forEach(function (pdf) {
      var iframe = pdf.querySelector("iframe");
      var title = pdf.querySelector(".pdf-block-title");
      var btn = pdf.querySelector("a.pdf-download-btn");
      var ttl = title ? title.textContent.trim() : "PDF Document";
      mediaItems.push({
        type: "pdf",
        badge: "PDF",
        src: iframe ? iframe.getAttribute("src") : (btn ? btn.getAttribute("href") : ""),
        title: ttl,
        caption: ttl,
      });
    });

    return {
      items: textItems.concat(mediaItems),
      langSwitch: hasLang ? langSwitch.cloneNode(true) : null,
    };
  }

  function wireLangSwitch(langSwitchEl, getScopeEl) {
    if (!langSwitchEl) return null;
    var activeLang = "en";
    function applyTo(scope, lang) {
      if (!scope) return;
      scope.querySelectorAll(".tool-lang-panel").forEach(function (p) {
        p.hidden = p.getAttribute("data-lang") !== lang;
      });
    }
    langSwitchEl.querySelectorAll("[data-set-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeLang = btn.getAttribute("data-set-lang");
        langSwitchEl.querySelectorAll("[data-set-lang]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.getAttribute("data-set-lang") === activeLang));
        });
        applyTo(getScopeEl(), activeLang);
        document.querySelectorAll(".stage-text-card, .book-slide-text-inner").forEach(function (el) {
          applyTo(el, activeLang);
        });
      });
    });
    return {
      apply: function (scope) { applyTo(scope, activeLang); },
    };
  }

  /* ------------------------------------------------------------------------
     CONCEPT 1 — STUDIO MONOGRAFIA (interni identici alla v5 approvata!)
     ------------------------------------------------------------------------ */
  function initConcept1() {
    var body = document.body;
    var main = document.querySelector("main");
    if (!main) return;

    if (body.classList.contains("page-works")) {
      var grid = main.querySelector(".works-grid");
      if (!grid) return;
      var cards = Array.prototype.slice.call(grid.querySelectorAll(".work-card")).map(function (li, idx) {
        var a = li.querySelector("a");
        var img = li.querySelector("img");
        var ttl = li.querySelector(".work-card-title");
        return {
          idx: String(idx + 1).padStart(2, "0"),
          href: a ? a.getAttribute("href") : "#",
          src: img ? img.getAttribute("src") : "",
          title: ttl ? ttl.textContent.trim() : "",
        };
      });

      var split = document.createElement("div");
      split.className = "mono-works-split";

      var left = document.createElement("div");
      left.className = "mono-works-left";
      var h1 = document.createElement("h1");
      h1.className = "mono-works-heading";
      h1.textContent = "Works";
      left.appendChild(h1);

      var ul = document.createElement("ul");
      ul.className = "mono-works-list";
      left.appendChild(ul);

      var right = document.createElement("div");
      right.className = "mono-preview";
      var pbox = document.createElement("div");
      pbox.className = "mono-preview-box";
      var pimg = document.createElement("img");
      pimg.alt = "";
      pbox.appendChild(pimg);

      var pmeta = document.createElement("div");
      pmeta.className = "mono-preview-meta";
      var ptitle = document.createElement("p");
      ptitle.className = "mono-preview-title";
      var plink = document.createElement("a");
      plink.className = "mono-preview-link";
      plink.textContent = "Open project →";
      pmeta.appendChild(ptitle);
      pmeta.appendChild(plink);

      right.appendChild(pbox);
      right.appendChild(pmeta);

      function show(i) {
        var item = cards[i];
        pimg.src = item.src;
        pimg.alt = item.title;
        ptitle.textContent = item.title;
        plink.href = item.href;
        Array.prototype.forEach.call(ul.querySelectorAll("a"), function (el, idx) {
          el.classList.toggle("is-active", idx === i);
        });
      }

      cards.forEach(function (item, idx) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = item.href;
        a.innerHTML = '<span class="mono-idx">' + item.idx + '</span><span></span>';
        a.querySelector("span:last-child").textContent = item.title;
        a.addEventListener("pointerenter", function () { show(idx); });
        a.addEventListener("focus", function () { show(idx); });
        li.appendChild(a);
        ul.appendChild(li);
      });

      pbox.addEventListener("click", function () { window.location.href = plink.href; });

      split.appendChild(left);
      split.appendChild(right);
      grid.replaceWith(split);
      show(0);
    }

    if (body.classList.contains("page-work")) {
      var article = main.querySelector("article.work-content");
      if (!article) return;
      var pageTitleEl = main.querySelector(".page-title");
      var projectTitle = pageTitleEl ? pageTitleEl.textContent.trim() : "";

      var extracted = extractNavigableItems(article);
      var items = extracted.items;
      if (!items.length) return;

      var layout = document.createElement("div");
      layout.className = "mono-stage-layout";

      var topbar = document.createElement("div");
      topbar.className = "mono-stage-topbar";
      var h = document.createElement("h1");
      h.className = "mono-project-title";
      h.textContent = projectTitle;
      topbar.appendChild(h);

      var viewer = document.createElement("div");
      viewer.className = "stage-viewer";

      var frame = document.createElement("div");
      frame.className = "stage-frame";
      viewer.appendChild(frame);

      var langCtrl = null;
      if (extracted.langSwitch) {
        topbar.appendChild(extracted.langSwitch);
        langCtrl = wireLangSwitch(extracted.langSwitch, function () { return frame; });
      }
      layout.appendChild(topbar);

      var caption = document.createElement("p");
      caption.className = "stage-caption";
      viewer.appendChild(caption);

      var bottom = document.createElement("div");
      bottom.className = "stage-bottom-bar";

      var nav = document.createElement("div");
      nav.className = "stage-nav-group";
      var prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "stage-btn";
      prevBtn.setAttribute("aria-label", "Previous item");
      prevBtn.textContent = "←";
      var counter = document.createElement("span");
      counter.className = "stage-counter";
      counter.setAttribute("aria-live", "polite");
      var nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "stage-btn";
      nextBtn.setAttribute("aria-label", "Next item");
      nextBtn.textContent = "→";
      nav.appendChild(prevBtn);
      nav.appendChild(counter);
      nav.appendChild(nextBtn);
      bottom.appendChild(nav);

      var thumbs = document.createElement("div");
      thumbs.className = "stage-thumbs";
      bottom.appendChild(thumbs);
      viewer.appendChild(bottom);

      layout.appendChild(viewer);

      var index = 0;

      function openLightbox(item) {
        var dlg = document.getElementById("lightbox");
        if (!dlg || typeof dlg.showModal !== "function") return;
        var lbPrev = dlg.querySelector('[data-lb="prev"]');
        var lbNext = dlg.querySelector('[data-lb="next"]');
        if (lbPrev) lbPrev.hidden = true;
        if (lbNext) lbNext.hidden = true;
        dlg.querySelector(".lightbox-img").src = item.fullSrc || item.src;
        dlg.querySelector(".lightbox-img").alt = item.alt || "";
        dlg.querySelector(".lightbox-caption").textContent = item.caption || "";
        dlg.querySelector(".lightbox-counter").textContent = (index + 1) + " / " + items.length;
        dlg.showModal();
      }

      function render(i) {
        index = (i + items.length) % items.length;
        var item = items[index];
        frame.innerHTML = "";
        frame.classList.toggle("is-text-frame", item.type === "text");

        if (item.type === "text") {
          var card = document.createElement("div");
          card.className = "stage-text-card";
          if (item.titleEl) card.appendChild(item.titleEl.cloneNode(true));
          card.appendChild(item.bodyEl.cloneNode(true));
          if (langCtrl) langCtrl.apply(card);
          frame.appendChild(card);
        } else if (item.type === "image") {
          var img = document.createElement("img");
          img.src = item.src;
          img.alt = item.alt || "";
          img.setAttribute("data-no-lightbox", "");
          img.addEventListener("click", function () { openLightbox(item); });
          frame.appendChild(img);
        } else if (item.type === "video") {
          var vid = document.createElement("video");
          vid.controls = true;
          vid.preload = "metadata";
          vid.src = item.src;
          if (item.poster) vid.poster = item.poster;
          vid.setAttribute("aria-label", item.label);
          frame.appendChild(vid);
        } else if (item.type === "pdf") {
          var box = document.createElement("div");
          box.className = "pdf-block";
          box.innerHTML =
            '<div class="pdf-block-header">' +
              '<p class="pdf-block-title"></p>' +
              '<a class="pdf-download-btn" target="_blank" rel="noopener noreferrer">Open / Download PDF ↗</a>' +
            '</div>' +
            '<iframe class="pdf-frame" loading="lazy"></iframe>';
          box.querySelector(".pdf-block-title").textContent = item.title;
          box.querySelector(".pdf-download-btn").href = item.src;
          var ifr = box.querySelector("iframe");
          ifr.src = item.src;
          ifr.title = item.title;
          frame.appendChild(box);
        }

        caption.textContent = item.caption || "";
        counter.textContent = (index + 1) + " / " + items.length;
        var multi = items.length > 1;
        prevBtn.hidden = !multi;
        nextBtn.hidden = !multi;
        thumbs.hidden = !multi;

        Array.prototype.forEach.call(thumbs.children, function (btn, idx) {
          var active = idx === index;
          btn.classList.toggle("is-active", active);
          if (active) {
            btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
          }
        });
      }

      items.forEach(function (item, idx) {
        var tb = document.createElement("button");
        tb.type = "button";
        tb.className = "stage-thumb";
        tb.setAttribute("aria-label", (item.badge || ("Image " + (idx + 1))) + (item.caption ? ": " + item.caption : ""));
        if (item.type === "image") {
          var ti = document.createElement("img");
          ti.src = item.thumb;
          ti.alt = "";
          ti.loading = "lazy";
          tb.appendChild(ti);
        } else {
          var badge = document.createElement("span");
          badge.className = "stage-thumb-badge";
          badge.textContent = item.badge || "TXT";
          tb.appendChild(badge);
        }
        tb.addEventListener("click", function () { render(idx); });
        thumbs.appendChild(tb);
      });

      prevBtn.addEventListener("click", function () { render(index - 1); });
      nextBtn.addEventListener("click", function () { render(index + 1); });

      document.addEventListener("keydown", function (e) {
        var dlg = document.getElementById("lightbox");
        if (dlg && dlg.open) return;
        if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
        if (e.key === "ArrowLeft") render(index - 1);
        if (e.key === "ArrowRight") render(index + 1);
      });

      article.replaceWith(layout);
      render(0);
    }
  }

  /* ------------------------------------------------------------------------
     CONCEPT 3 — LIBRO ORIZZONTALE (v6)
     - Pulsantoni semitrasparenti ‹ › dentro la slide
     - Doppia barra in fondo sempre visibile: Pagine interne + Capitoli
     - ZERO numerazione!
     ------------------------------------------------------------------------ */
  function buildDualNav(pageMeta, activeSlug, onGoToPage) {
    var wrap = document.createElement("div");
    wrap.className = "book-dual-nav";

    // Riga superiore: Pagine interne al progetto / home
    var pageBtns = [];
    if (pageMeta && pageMeta.length > 0) {
      var pRow = document.createElement("div");
      pRow.className = "book-nav-row";
      var pLbl = document.createElement("span");
      pLbl.className = "book-nav-label";
      pLbl.textContent = "Pages";
      pRow.appendChild(pLbl);

      var pStrip = document.createElement("div");
      pStrip.className = "book-nav-strip";
      pageMeta.forEach(function (pm, idx) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "book-page-btn";
        btn.setAttribute("aria-label", pm.label || "Page");
        if (pm.thumb) {
          var im = document.createElement("img");
          im.src = pm.thumb;
          im.alt = "";
          im.loading = "lazy";
          btn.appendChild(im);
        } else {
          btn.textContent = pm.badge || "TXT";
        }
        btn.addEventListener("click", function () { onGoToPage(idx); });
        pStrip.appendChild(btn);
        pageBtns.push(btn);
      });
      pRow.appendChild(pStrip);
      wrap.appendChild(pRow);
    }

    // Auto-scroll fluido al passaggio del mouse sui bordi sinistro/destro
    function attachEdgeAutoScroll(strip) {
      var raf = null;
      var velocity = 0;

      function tick() {
        if (Math.abs(velocity) < 0.2) {
          raf = null;
          return;
        }
        strip.scrollLeft += velocity;
        raf = requestAnimationFrame(tick);
      }

      strip.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        var rect = strip.getBoundingClientRect();
        if (rect.width <= 0) return;
        var ratio = (e.clientX - rect.left) / rect.width;
        var edge = 0.16;
        var maxSpeed = 9;
        if (ratio < edge) {
          velocity = -maxSpeed * (1 - ratio / edge);
        } else if (ratio > 1 - edge) {
          velocity = maxSpeed * ((ratio - (1 - edge)) / edge);
        } else {
          velocity = 0;
        }
        if (velocity !== 0 && !raf) {
          raf = requestAnimationFrame(tick);
        }
      });

      strip.addEventListener("pointerleave", function () {
        velocity = 0;
      });
    }

    // Riga inferiore: Capitoli (Cover + tutti i 23 progetti, zero numeri!)
    var cRow = document.createElement("div");
    cRow.className = "book-nav-row";
    var cLbl = document.createElement("span");
    cLbl.className = "book-nav-label";
    cLbl.textContent = "Chapters";
    cRow.appendChild(cLbl);

    var cStrip = document.createElement("div");
    cStrip.className = "book-nav-strip book-chap-strip";
    var prefix = rootPrefix();

    CHAPTERS.forEach(function (pair) {
      var slug = pair[0];
      var name = pair[1];
      var a = document.createElement("a");
      a.className = "book-chap-link";
      a.href = chapterHref(slug, prefix);
      a.textContent = name;
      if (slug === activeSlug) {
        a.classList.add("is-active");
        a.setAttribute("aria-current", "page");
      }
      cStrip.appendChild(a);
    });
    attachEdgeAutoScroll(cStrip);
    cRow.appendChild(cStrip);
    wrap.appendChild(cRow);

    // Scorri automaticamente la barra dei capitoli al progetto attivo
    requestAnimationFrame(function () {
      var activeChap = cStrip.querySelector(".is-active");
      if (activeChap) {
        activeChap.scrollIntoView({ behavior: "auto", block: "nearest", inline: "center" });
      }
    });

    return {
      el: wrap,
      setActivePage: function (idx) {
        pageBtns.forEach(function (b, i) {
          var act = i === idx;
          b.classList.toggle("is-active", act);
          if (act) {
            b.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
          }
        });
      },
    };
  }

  function wireBookStage(stageEl, track, prevBtn, nextBtn, pageMeta, activeSlug, mountParent) {
    var total = track.children.length;
    var prefix = rootPrefix();
    var chapIdx = CHAPTERS.findIndex(function (p) { return p[0] === activeSlug; });
    var prevChapSlug = chapIdx > 0 ? CHAPTERS[chapIdx - 1][0] : null;
    var nextChapSlug = (chapIdx >= 0 && chapIdx < CHAPTERS.length - 1) ? CHAPTERS[chapIdx + 1][0] : null;

    function currentIdx() {
      var first = track.firstElementChild;
      var w = first ? (first.getBoundingClientRect().width + 24) : track.clientWidth;
      return Math.min(total - 1, Math.max(0, Math.round(track.scrollLeft / w)));
    }

    function goTo(idx, instant) {
      var target = Math.min(total - 1, Math.max(0, idx));
      var slide = track.children[target];
      if (!slide) return;
      track.scrollTo({
        left: slide.offsetLeft - track.offsetLeft,
        behavior: instant ? "auto" : "smooth",
      });
    }

    function goPrev() {
      var idx = currentIdx();
      if (idx > 0) {
        goTo(idx - 1);
      } else if (prevChapSlug) {
        // Vai all'ULTIMA pagina del capitolo precedente (come girare pagina indietro in un libro!)
        window.location.href = chapterHref(prevChapSlug, prefix) + "#last";
      }
    }

    function goNext() {
      var idx = currentIdx();
      if (idx < total - 1) {
        goTo(idx + 1);
      } else if (nextChapSlug) {
        // Vai alla PRIMA pagina del capitolo successivo!
        window.location.href = chapterHref(nextChapSlug, prefix);
      }
    }

    var dual = buildDualNav(pageMeta, activeSlug, function (i) { goTo(i); });
    (mountParent || stageEl).insertAdjacentElement("afterend", dual.el);

    function sync() {
      var idx = currentIdx();
      dual.setActivePage(idx);
      if (prevBtn) {
        var canPrev = idx > 0 || !!prevChapSlug;
        prevBtn.hidden = !canPrev;
        if (idx === 0 && prevChapSlug) {
          prevBtn.setAttribute("aria-label", "Previous chapter");
        } else {
          prevBtn.setAttribute("aria-label", "Previous page");
        }
      }
      if (nextBtn) {
        var canNext = idx < total - 1 || !!nextChapSlug;
        nextBtn.hidden = !canNext;
        if (idx === total - 1 && nextChapSlug) {
          nextBtn.setAttribute("aria-label", "Next chapter");
        } else {
          nextBtn.setAttribute("aria-label", "Next page");
        }
      }
    }

    if (prevBtn) prevBtn.addEventListener("click", goPrev);
    if (nextBtn) nextBtn.addEventListener("click", goNext);

    track.addEventListener("scroll", sync, { passive: true });
    track.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && !e.target.closest(".is-text-slide")) {
        e.preventDefault();
        track.scrollLeft += e.deltaY;
      }
    }, { passive: false });

    document.addEventListener("keydown", function (e) {
      var dlg = document.getElementById("lightbox");
      if (dlg && dlg.open) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    });

    window.addEventListener("resize", sync);
    // Se si arriva dal capitolo successivo con #last, apri direttamente l'ultima pagina!
    if (window.location.hash === "#last" && total > 1) {
      requestAnimationFrame(function () {
        goTo(total - 1, true);
        sync();
      });
    } else {
      requestAnimationFrame(sync);
    }
  }

  function createOverlayArrows(stageEl) {
    var prev = document.createElement("button");
    prev.type = "button";
    prev.className = "book-arrow book-arrow-prev";
    prev.setAttribute("aria-label", "Previous slide");
    prev.textContent = "‹";

    var next = document.createElement("button");
    next.type = "button";
    next.className = "book-arrow book-arrow-next";
    next.setAttribute("aria-label", "Next slide");
    next.textContent = "›";

    stageEl.appendChild(prev);
    stageEl.appendChild(next);
    return { prev: prev, next: next };
  }

  function initConcept3() {
    var body = document.body;
    var main = document.querySelector("main");
    if (!main) return;

    // Home 3 (index3.html): testo FISSO a sinistra, sfogliamo solo le immagini a destra
    var homeShell = main.querySelector("[data-home-book]");
    if (homeShell) {
      var hSplit = homeShell.querySelector(".home-book-split");
      var hStage = homeShell.querySelector(".book-stage");
      var hTrack = homeShell.querySelector(".book-track");
      if (hStage && hTrack) {
        var hArrows = createOverlayArrows(hStage);
        var hMeta = Array.prototype.slice.call(hTrack.children).map(function (sl) {
          var im = sl.querySelector("img");
          return { thumb: im ? im.getAttribute("src") : "", label: im ? im.getAttribute("alt") : "Image" };
        });
        wireBookStage(hStage, hTrack, hArrows.prev, hArrows.next, hMeta, "__cover__", hSplit || hStage);
      }
      return;
    }

    // /works/ -> rail orizzontale con pulsantoni overlay + barra capitoli (zero numeri)
    if (body.classList.contains("page-works")) {
      var grid = main.querySelector(".works-grid");
      if (!grid) return;
      var items = Array.prototype.slice.call(grid.querySelectorAll(".work-card"));

      var shell = document.createElement("div");
      shell.className = "book-shell";

      var top = document.createElement("div");
      top.className = "book-topbar";
      top.innerHTML = '<h1 class="book-title">Works</h1>';
      shell.appendChild(top);

      var stage = document.createElement("div");
      stage.className = "book-stage";
      var track = document.createElement("div");
      track.className = "book-track";

      items.forEach(function (li, i) {
        var a = li.querySelector("a");
        var img = li.querySelector("img");
        var ttl = li.querySelector(".work-card-title");
        var slide = document.createElement("div");
        slide.className = "book-works-slide";
        var link = document.createElement("a");
        link.href = a ? a.getAttribute("href") : "#";
        link.innerHTML =
          '<div class="work-card-media"><img loading="' + (i < 5 ? "eager" : "lazy") + '"></div>' +
          '<h2 class="book-works-name"></h2>';
        var ni = link.querySelector("img");
        ni.src = img ? img.getAttribute("src") : "";
        ni.alt = ttl ? ttl.textContent.trim() : "";
        link.querySelector(".book-works-name").textContent = ttl ? ttl.textContent.trim() : "";
        slide.appendChild(link);
        track.appendChild(slide);
      });

      stage.appendChild(track);
      var arrows = createOverlayArrows(stage);
      shell.appendChild(stage);
      grid.replaceWith(shell);
      wireBookStage(stage, track, arrows.prev, arrows.next, [], "");
    }

    // /works/<slug>/ -> libro con frecce overlay + doppia barra (Pagine + Capitoli)
    if (body.classList.contains("page-work")) {
      var article = main.querySelector("article.work-content");
      if (!article) return;
      var pageTitleEl = main.querySelector(".page-title");
      var projectTitle = pageTitleEl ? pageTitleEl.textContent.trim() : "";

      var extracted = extractNavigableItems(article);
      var slides = extracted.items;
      if (!slides.length) return;

      var shell = document.createElement("div");
      shell.className = "book-shell";

      var top = document.createElement("div");
      top.className = "book-topbar";
      var topLeft = document.createElement("div");
      topLeft.className = "book-topbar-left";
      var h = document.createElement("h1");
      h.className = "book-title";
      h.textContent = projectTitle;
      topLeft.appendChild(h);

      var stage = document.createElement("div");
      stage.className = "book-stage";
      var track = document.createElement("div");
      track.className = "book-track";

      var langCtrl = null;
      if (extracted.langSwitch) {
        topLeft.appendChild(extracted.langSwitch);
        langCtrl = wireLangSwitch(extracted.langSwitch, function () { return track; });
      }
      top.appendChild(topLeft);
      shell.appendChild(top);

      var pageMeta = [];
      slides.forEach(function (item) {
        var sl = document.createElement("div");
        sl.className = "book-slide";
        if (item.type === "text") {
          sl.classList.add("is-text-slide");
          var inner = document.createElement("div");
          inner.className = "book-slide-text-inner work-content";
          if (item.titleEl) inner.appendChild(item.titleEl.cloneNode(true));
          inner.appendChild(item.bodyEl.cloneNode(true));
          if (langCtrl) langCtrl.apply(inner);
          sl.appendChild(inner);
          pageMeta.push({ badge: item.badge || "TXT", label: item.caption || "Text" });
        } else if (item.type === "image") {
          var img = document.createElement("img");
          img.src = item.src;
          img.alt = item.alt || "";
          img.loading = "lazy";
          img.setAttribute("data-no-lightbox", "");
          img.addEventListener("click", function () {
            var dlg = document.getElementById("lightbox");
            if (!dlg || typeof dlg.showModal !== "function") return;
            var lbPrev = dlg.querySelector('[data-lb="prev"]');
            var lbNext = dlg.querySelector('[data-lb="next"]');
            if (lbPrev) lbPrev.hidden = true;
            if (lbNext) lbNext.hidden = true;
            dlg.querySelector(".lightbox-img").src = item.fullSrc || item.src;
            dlg.querySelector(".lightbox-img").alt = item.alt || "";
            dlg.querySelector(".lightbox-caption").textContent = item.caption || "";
            dlg.querySelector(".lightbox-counter").textContent = "";
            dlg.showModal();
          });
          sl.appendChild(img);
          if (item.caption) {
            var cap = document.createElement("p");
            cap.className = "book-slide-caption";
            cap.textContent = item.caption;
            sl.appendChild(cap);
          }
          pageMeta.push({ thumb: item.thumb, label: item.caption || "Image" });
        } else if (item.type === "video") {
          var vid = document.createElement("video");
          vid.controls = true;
          vid.preload = "metadata";
          vid.src = item.src;
          if (item.poster) vid.poster = item.poster;
          sl.appendChild(vid);
          if (item.caption) {
            var vc = document.createElement("p");
            vc.className = "book-slide-caption";
            vc.textContent = item.caption;
            sl.appendChild(vc);
          }
          pageMeta.push({ badge: "VID", label: item.caption || "Video" });
        } else if (item.type === "pdf") {
          var box = document.createElement("div");
          box.className = "pdf-block";
          box.innerHTML =
            '<div class="pdf-block-header">' +
              '<p class="pdf-block-title"></p>' +
              '<a class="pdf-download-btn" target="_blank" rel="noopener noreferrer">Open / Download PDF ↗</a>' +
            '</div>' +
            '<iframe class="pdf-frame" loading="lazy"></iframe>';
          box.querySelector(".pdf-block-title").textContent = item.title;
          box.querySelector(".pdf-download-btn").href = item.src;
          var ifr = box.querySelector("iframe");
          ifr.src = item.src;
          ifr.title = item.title;
          sl.appendChild(box);
          pageMeta.push({ badge: "PDF", label: item.title });
        }
        track.appendChild(sl);
      });

      stage.appendChild(track);
      var arrows = createOverlayArrows(stage);
      shell.appendChild(stage);
      article.replaceWith(shell);
      wireBookStage(stage, track, arrows.prev, arrows.next, pageMeta, currentWorkSlug());
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var concept = getActiveConcept();
    if (concept) {
      document.documentElement.setAttribute("data-concept", concept);
      propagateConceptLinks(concept);
    }
    if (concept === "1") initConcept1();
    else if (concept === "3") initConcept3();
  });
})();
