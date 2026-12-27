/* ==========================================================================
   THE OUT OF LAB (T-O-O-L) — Concept Prototypes JS (v5)
   Solo i 2 prototipi tenuti (zero duplicazione di contenuti o media):
     1 = Studio Monografia  (index1.html -> ?c=1)
     3 = Libro Orizzontale  (index3.html -> ?c=3)
   NOVITÀ v5:
   - Nessun footerino "Layout test"
   - I TESTI sono elementi navigabili (slide TXT / T1 / T2) alla pari delle
     immagini, video e PDF, con switch lingua EN/EL/IT live nella barra in alto!
   - Thumbnail strip sempre visibile in fondo anche su schermi desktop bassi.
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "toolConcept";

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

      // Il logo/brand riporta alla home del concept attivo (index1.html o index3.html)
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

  /* Estrae sia i TESTI (sezioni <details> o blocco testuale) sia i MEDIA come
     sequenza unica navigabile alla pari! */
  function extractNavigableItems(article) {
    var langSwitch = article.querySelector(".tool-lang-switch");
    var hasLang = !!langSwitch;

    // 1. Estrai slide di TESTO (una per ogni <details class="tool-native-acc"> se presenti, altrimenti un blocco unico)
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

      // Raccogli anche eventuale testo fuori dalle fisarmoniche (sottotitolo / intro)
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

    // 2. Estrai IMMAGINI (deduplicate)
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

    // 3. VIDEO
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

    // 4. PDF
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

    // Ordine naturale: prima la prima foto come copertina se il progetto è fotografico,
    // oppure prima il testo se è discorsivo? Testo subito visibile come prima slide "TXT"
    // affiancato da tutte le foto, video e PDF!
    var items = textItems.concat(mediaItems);
    return {
      items: items,
      langSwitch: hasLang ? langSwitch.cloneNode(true) : null,
    };
  }

  function wireLangSwitch(langSwitchEl, getScopeEl) {
    if (!langSwitchEl) return;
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
        // Applica anche a eventuali slide di testo pre-create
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
     CONCEPT 1 — STUDIO MONOGRAFIA
     ------------------------------------------------------------------------ */
  function initConcept1() {
    var body = document.body;
    var main = document.querySelector("main");
    if (!main) return;

    // /works/ -> split-view lista 2 colonne + anteprima live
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

    // /works/<slug>/ -> Stage unico: TESTI + IMMAGINI + VIDEO + PDF navigabili insieme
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
     CONCEPT 3 — LIBRO / SLIDE ORIZZONTALI
     ------------------------------------------------------------------------ */
  function attachHorizontalControls(track, prevBtn, nextBtn, counter, progressBar, total) {
    function update() {
      var max = Math.max(1, track.scrollWidth - track.clientWidth);
      var ratio = Math.min(1, Math.max(0, track.scrollLeft / max));
      if (progressBar) {
        progressBar.style.inlineSize = Math.max(8, Math.round(ratio * 100)) + "%";
      }
      var first = track.firstElementChild;
      var w = first ? (first.getBoundingClientRect().width + 16) : track.clientWidth;
      var cur = Math.min(total, Math.max(1, Math.round(track.scrollLeft / w) + 1));
      if (counter) counter.textContent = cur + " / " + total;
    }
    function step(dir) {
      var first = track.firstElementChild;
      var w = first ? (first.getBoundingClientRect().width + 24) : track.clientWidth;
      track.scrollBy({ left: dir * w, behavior: "smooth" });
    }
    if (prevBtn) prevBtn.addEventListener("click", function () { step(-1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { step(1); });
    track.addEventListener("scroll", update, { passive: true });
    track.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && !e.target.closest(".is-text-slide")) {
        e.preventDefault();
        track.scrollLeft += e.deltaY;
      }
    }, { passive: false });
    window.addEventListener("resize", update);
    requestAnimationFrame(update);
  }

  function initConcept3() {
    var body = document.body;
    var main = document.querySelector("main");
    if (!main) return;

    if (body.classList.contains("page-works")) {
      var grid = main.querySelector(".works-grid");
      if (!grid) return;
      var items = Array.prototype.slice.call(grid.querySelectorAll(".work-card"));

      var shell = document.createElement("div");
      shell.className = "book-shell";

      var top = document.createElement("div");
      top.className = "book-topbar";
      top.innerHTML =
        '<h1 class="book-title">Works</h1>' +
        '<div class="book-controls">' +
          '<button type="button" class="stage-btn" data-bk="prev">←</button>' +
          '<span data-bk="count"></span>' +
          '<button type="button" class="stage-btn" data-bk="next">→</button>' +
        '</div>';
      shell.appendChild(top);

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
          '<div class="book-works-meta"><span class="book-works-num">' + String(i + 1).padStart(2, "0") + '</span><h2 class="book-works-name"></h2></div>';
        var ni = link.querySelector("img");
        ni.src = img ? img.getAttribute("src") : "";
        ni.alt = ttl ? ttl.textContent.trim() : "";
        link.querySelector(".book-works-name").textContent = ttl ? ttl.textContent.trim() : "";
        slide.appendChild(link);
        track.appendChild(slide);
      });
      shell.appendChild(track);

      var prog = document.createElement("div");
      prog.className = "book-progress";
      var bar = document.createElement("div");
      bar.className = "book-progress-bar";
      prog.appendChild(bar);
      shell.appendChild(prog);

      grid.replaceWith(shell);
      attachHorizontalControls(track, top.querySelector('[data-bk="prev"]'), top.querySelector('[data-bk="next"]'), top.querySelector('[data-bk="count"]'), bar, items.length);
    }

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

      var track = document.createElement("div");
      track.className = "book-track";

      var langCtrl = null;
      if (extracted.langSwitch) {
        topLeft.appendChild(extracted.langSwitch);
        langCtrl = wireLangSwitch(extracted.langSwitch, function () { return track; });
      }
      top.appendChild(topLeft);

      var ctrl = document.createElement("div");
      ctrl.className = "book-controls";
      ctrl.innerHTML =
        '<button type="button" class="stage-btn" data-bk="prev" aria-label="Previous slide">←</button>' +
        '<span data-bk="count" aria-live="polite"></span>' +
        '<button type="button" class="stage-btn" data-bk="next" aria-label="Next slide">→</button>';
      top.appendChild(ctrl);
      shell.appendChild(top);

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
        }
        track.appendChild(sl);
      });

      shell.appendChild(track);
      var prog = document.createElement("div");
      prog.className = "book-progress";
      var bar = document.createElement("div");
      bar.className = "book-progress-bar";
      prog.appendChild(bar);
      shell.appendChild(prog);

      article.replaceWith(shell);
      attachHorizontalControls(track, ctrl.querySelector('[data-bk="prev"]'), ctrl.querySelector('[data-bk="next"]'), ctrl.querySelector('[data-bk="count"]'), bar, slides.length);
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

    document.querySelectorAll("[data-home-book]").forEach(function (shell) {
      var track = shell.querySelector(".book-track");
      if (!track) return;
      attachHorizontalControls(
        track,
        shell.querySelector('[data-bk="prev"]'),
        shell.querySelector('[data-bk="next"]'),
        shell.querySelector('[data-bk="count"]'),
        shell.querySelector(".book-progress-bar"),
        track.children.length
      );
    });
  });
})();
