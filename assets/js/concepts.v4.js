/* ==========================================================================
   THE OUT OF LAB (T-O-O-L) — Concept Prototypes JS (v3)
   Trasforma progressivamente il DOM condiviso (zero duplicazione di contenuti
   o media!) in uno dei 3 layout di prova:
     1 = Studio Monografia  (index1.html -> ?c=1)
     2 = Scheda a Tab       (index2.html -> ?c=2)
     3 = Libro Orizzontale  (index3.html -> ?c=3)
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "toolConcept";
  var LABELS = {
    "": "Menu prototipi",
    "1": "1 · Monografia",
    "2": "2 · Tab",
    "3": "3 · Libro",
  };

  function getActiveConcept() {
    var params = new URLSearchParams(window.location.search);
    var fromUrl = params.get("c");
    if (fromUrl === "0" || fromUrl === "standard") {
      try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) {}
      return "";
    }
    if (fromUrl === "1" || fromUrl === "2" || fromUrl === "3") {
      try { sessionStorage.setItem(STORAGE_KEY, fromUrl); } catch (_) {}
      return fromUrl;
    }
    var fromDom = document.documentElement.getAttribute("data-concept") ||
      (document.body && document.body.getAttribute("data-concept"));
    if (fromDom === "1" || fromDom === "2" || fromDom === "3") {
      try { sessionStorage.setItem(STORAGE_KEY, fromDom); } catch (_) {}
      return fromDom;
    }
    try {
      var stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored === "1" || stored === "2" || stored === "3") return stored;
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
    return "./";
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
      if (a.closest(".concept-switcher")) return;
      var href = a.getAttribute("href");
      if (!isLocalHtmlHref(href)) return;
      var parts = href.split("#");
      var base = parts[0];
      var hash = parts[1] ? "#" + parts[1] : "";
      if (/[?&]c=/.test(base)) return;
      // Non riscrivere i link verso index1/2/3
      if (/index[123]\.html$/.test(base)) return;
      var sep = base.indexOf("?") === -1 ? "?" : "&";
      a.setAttribute("href", base + sep + "c=" + concept + hash);
    });
  }

  function mountConceptSwitcher(concept) {
    var footer = document.querySelector(".site-footer");
    if (!footer || document.querySelector(".concept-switcher")) return;
    var prefix = rootPrefix();
    var bar = document.createElement("div");
    bar.className = "concept-switcher";
    bar.setAttribute("role", "navigation");
    bar.setAttribute("aria-label", "Layout preview switcher");

    var lbl = document.createElement("span");
    lbl.className = "concept-switcher-label";
    lbl.textContent = "Layout test:";
    bar.appendChild(lbl);

    // Su home rimanda ai 3 file index1/2/3; sulle altre pagine resta sulla stessa pagina con ?c=
    var isHome = /^(.*\/)?(index[123]?\.html)?$/.test(window.location.pathname) &&
      window.location.pathname.indexOf("/works/") === -1 &&
      window.location.pathname.indexOf("/about/") === -1 &&
      window.location.pathname.indexOf("/privacy-policy/") === -1 &&
      window.location.pathname.indexOf("/simply_galleries/") === -1 &&
      window.location.pathname.indexOf("/pgc_simply_gallery/") === -1;

    ["", "1", "2", "3"].forEach(function (key) {
      var a = document.createElement("a");
      a.textContent = LABELS[key];
      if (!key) {
        a.href = prefix + "index.html";
      } else if (isHome) {
        a.href = prefix + "index" + key + ".html";
      } else {
        a.href = "?c=" + key;
      }
      if (concept === key) {
        a.setAttribute("aria-current", "true");
      }
      a.addEventListener("click", function () {
        if (!key) {
          try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) {}
        } else {
          try { sessionStorage.setItem(STORAGE_KEY, key); } catch (_) {}
        }
      });
      bar.appendChild(a);
    });

    footer.insertAdjacentElement("afterend", bar);
  }

  /* Estrae tutti gli elementi media (immagini, video, pdf) in ordine dall'articolo */
  function collectMedia(article) {
    var items = [];
    var seenSrc = new Set();

    // Immagini
    article.querySelectorAll("img").forEach(function (img) {
      if (img.closest(".pdf-block")) return;
      var src = img.getAttribute("data-full-src") || img.getAttribute("src") || "";
      if (!src || seenSrc.has(src)) return;
      seenSrc.add(src);
      var fig = img.closest("figure");
      var cap = fig ? fig.querySelector("figcaption") : null;
      var alt = img.getAttribute("alt") || "";
      var caption = (cap && cap.textContent.trim()) || (alt.indexOf("http") === 0 ? "" : alt);
      items.push({
        type: "image",
        src: img.getAttribute("src"),
        fullSrc: src,
        alt: alt,
        caption: caption,
        thumb: img.getAttribute("src"),
        width: img.getAttribute("width") || "",
        height: img.getAttribute("height") || "",
      });
    });

    // Video
    article.querySelectorAll("video").forEach(function (vid) {
      var src = vid.getAttribute("src") || "";
      var fig = vid.closest("figure");
      var cap = fig ? fig.querySelector("figcaption") : null;
      items.push({
        type: "video",
        src: src,
        poster: vid.getAttribute("poster") || "",
        label: vid.getAttribute("aria-label") || "Video",
        caption: (cap && cap.textContent.trim()) || vid.getAttribute("aria-label") || "",
      });
    });

    // PDF
    article.querySelectorAll(".pdf-block").forEach(function (pdf) {
      var iframe = pdf.querySelector("iframe");
      var title = pdf.querySelector(".pdf-block-title");
      var btn = pdf.querySelector("a.pdf-download-btn");
      items.push({
        type: "pdf",
        src: iframe ? iframe.getAttribute("src") : (btn ? btn.getAttribute("href") : ""),
        title: title ? title.textContent.trim() : "PDF Document",
        caption: title ? title.textContent.trim() : "PDF Document",
      });
    });

    return items;
  }

  /* Crea un clone pulito del SOLO testo (rimuovendo immagini/video/pdf già spostati nello stage) */
  function buildTextClone(article) {
    var clone = document.createElement("div");
    clone.className = "concept-text-body";
    clone.innerHTML = article.innerHTML;
    clone.querySelectorAll(".wp-block-gallery, figure, img, video, .pdf-block, .content-columns figure").forEach(function (el) {
      el.remove();
    });
    // Rimuovi paragrafi o contenitori rimasti completamente vuoti
    clone.querySelectorAll("p, div").forEach(function (el) {
      if (!el.textContent.trim() && !el.querySelector("button, a, hr, details")) {
        el.remove();
      }
    });
    return clone;
  }

  function hasMeaningfulText(el) {
    return el.textContent.replace(/\s+/g, "").length > 20 || !!el.querySelector("details, .tool-lang-switch, blockquote, a");
  }

  /* Costruisce uno stage galleria interattivo riusabile (Concept 1 e Concept 2) */
  function createStageViewer(mediaItems) {
    var root = document.createElement("div");
    root.className = "stage-viewer";

    var frame = document.createElement("div");
    frame.className = "stage-frame";
    root.appendChild(frame);

    var caption = document.createElement("p");
    caption.className = "stage-caption";
    root.appendChild(caption);

    var controls = document.createElement("div");
    controls.className = "stage-controls";

    var nav = document.createElement("div");
    nav.className = "stage-nav-group";
    var prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "stage-btn";
    prevBtn.textContent = "← Prev";
    var nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "stage-btn";
    nextBtn.textContent = "Next →";
    nav.appendChild(prevBtn);
    nav.appendChild(nextBtn);

    var counter = document.createElement("span");
    counter.setAttribute("aria-live", "polite");

    controls.appendChild(nav);
    controls.appendChild(counter);
    root.appendChild(controls);

    var thumbs = document.createElement("div");
    thumbs.className = "stage-thumbs";
    root.appendChild(thumbs);

    var index = 0;

    function openLightboxFallback(item) {
      var dlg = document.getElementById("lightbox");
      if (!dlg || typeof dlg.showModal !== "function") return;
      var imgEl = dlg.querySelector(".lightbox-img");
      var capEl = dlg.querySelector(".lightbox-caption");
      var countEl = dlg.querySelector(".lightbox-counter");
      var lbPrev = dlg.querySelector('[data-lb="prev"]');
      var lbNext = dlg.querySelector('[data-lb="next"]');
      if (lbPrev) lbPrev.hidden = true;
      if (lbNext) lbNext.hidden = true;
      imgEl.src = item.fullSrc || item.src;
      imgEl.alt = item.alt || "";
      capEl.textContent = item.caption || "";
      countEl.textContent = (index + 1) + " / " + mediaItems.length;
      dlg.showModal();
    }

    function render(i) {
      index = (i + mediaItems.length) % mediaItems.length;
      var item = mediaItems[index];
      frame.innerHTML = "";

      if (item.type === "image") {
        var img = document.createElement("img");
        img.src = item.src;
        img.alt = item.alt || "";
        img.setAttribute("data-no-lightbox", "");
        img.addEventListener("click", function () { openLightboxFallback(item); });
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
      counter.textContent = (index + 1) + " / " + mediaItems.length;
      var multi = mediaItems.length > 1;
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

    mediaItems.forEach(function (item, idx) {
      var tb = document.createElement("button");
      tb.type = "button";
      tb.className = "stage-thumb";
      tb.setAttribute("aria-label", "Item " + (idx + 1) + (item.caption ? ": " + item.caption : ""));
      if (item.type === "image") {
        var ti = document.createElement("img");
        ti.src = item.thumb;
        ti.alt = "";
        ti.loading = "lazy";
        tb.appendChild(ti);
      } else {
        var badge = document.createElement("span");
        badge.className = "stage-thumb-badge";
        badge.textContent = item.type === "video" ? "VID" : "PDF";
        tb.appendChild(badge);
      }
      tb.addEventListener("click", function () { render(idx); });
      thumbs.appendChild(tb);
    });

    prevBtn.addEventListener("click", function () { render(index - 1); });
    nextBtn.addEventListener("click", function () { render(index + 1); });

    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") render(index - 1);
      if (e.key === "ArrowRight") render(index + 1);
    });

    render(0);
    return root;
  }

  function rebindLangButtons(container) {
    var btns = container.querySelectorAll("[data-set-lang]");
    if (!btns.length) return;
    function apply(lang, openAcc) {
      container.querySelectorAll(".tool-lang-panel").forEach(function (p) {
        p.hidden = p.getAttribute("data-lang") !== lang;
      });
      btns.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-set-lang") === lang));
      });
      if (openAcc) {
        var acc = container.querySelector("details.tool-native-acc");
        if (acc) acc.open = true;
      }
    }
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        apply(b.getAttribute("data-set-lang"), true);
      });
    });
    var active = container.querySelector('[data-set-lang][aria-pressed="true"]');
    apply(active ? active.getAttribute("data-set-lang") : "en", false);
  }

  /* ------------------------------------------------------------------------
     CONCEPT 1 — STUDIO MONOGRAFIA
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

      pbox.style.cursor = "pointer";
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

      var media = collectMedia(article);
      var textClone = buildTextClone(article);
      var showText = hasMeaningfulText(textClone);

      var wrap = document.createElement("div");
      wrap.className = "mono-project-split";
      if (!media.length) wrap.classList.add("is-text-only");
      if (!showText && media.length) wrap.classList.add("is-media-only");

      if (showText || !media.length) {
        var tPane = document.createElement("div");
        tPane.className = "mono-text-pane";
        var h = document.createElement("h1");
        h.className = "mono-project-title";
        h.textContent = projectTitle;
        tPane.appendChild(h);
        tPane.appendChild(textClone);
        rebindLangButtons(tPane);
        wrap.appendChild(tPane);
      }

      if (media.length) {
        var mPane = document.createElement("div");
        mPane.className = "mono-media-pane";
        if (!showText) {
          var mh = document.createElement("h1");
          mh.className = "mono-project-title";
          mh.textContent = projectTitle;
          mPane.appendChild(mh);
        }
        mPane.appendChild(createStageViewer(media));
        wrap.appendChild(mPane);
      }

      article.replaceWith(wrap);
    }
  }

  /* ------------------------------------------------------------------------
     CONCEPT 2 — SCHEDA A TAB
     ------------------------------------------------------------------------ */
  function initConcept2() {
    var body = document.body;
    var main = document.querySelector("main");
    if (!main || !body.classList.contains("page-work")) return;

    var article = main.querySelector("article.work-content");
    if (!article) return;

    var media = collectMedia(article);
    var imgs = media.filter(function (m) { return m.type === "image"; });
    var vids = media.filter(function (m) { return m.type === "video"; });
    var pdfs = media.filter(function (m) { return m.type === "pdf"; });
    var textClone = buildTextClone(article);
    var showText = hasMeaningfulText(textClone);

    var tabs = [];
    if (showText) tabs.push({ id: "overview", label: "Overview", kind: "text" });
    if (imgs.length) tabs.push({ id: "gallery", label: "Gallery (" + imgs.length + ")", kind: "images", items: imgs });
    if (vids.length) tabs.push({ id: "video", label: "Video (" + vids.length + ")", kind: "videos", items: vids });
    if (pdfs.length) tabs.push({ id: "pdf", label: "PDF (" + pdfs.length + ")", kind: "pdfs", items: pdfs });
    if (tabs.length < 2) return;

    var shell = document.createElement("div");
    var bar = document.createElement("div");
    bar.className = "tabs-bar";
    bar.setAttribute("role", "tablist");
    shell.appendChild(bar);

    var panels = [];
    var buttons = [];

    function selectTab(idx) {
      buttons.forEach(function (b, i) { b.setAttribute("aria-selected", String(i === idx)); });
      panels.forEach(function (p, i) { p.hidden = i !== idx; });
    }

    tabs.forEach(function (tab, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-controls", "tab-panel-" + tab.id);
      btn.textContent = tab.label;
      btn.addEventListener("click", function () { selectTab(idx); });
      bar.appendChild(btn);
      buttons.push(btn);

      var panel = document.createElement("div");
      panel.className = "tab-panel";
      panel.id = "tab-panel-" + tab.id;
      panel.setAttribute("role", "tabpanel");

      if (tab.kind === "text") {
        var wrap = document.createElement("div");
        wrap.className = "work-content";
        wrap.appendChild(textClone);
        rebindLangButtons(wrap);
        panel.appendChild(wrap);
      } else {
        panel.appendChild(createStageViewer(tab.items));
      }

      shell.appendChild(panel);
      panels.push(panel);
    });

    article.replaceWith(shell);
    selectTab(0);
  }

  /* ------------------------------------------------------------------------
     CONCEPT 3 — LIBRO / SLIDE ORIZZONTALI
     ------------------------------------------------------------------------ */
  function initConcept3() {
    var body = document.body;
    var main = document.querySelector("main");
    if (!main) return;

    function attachHorizontalControls(track, prevBtn, nextBtn, counter, progressBar, total) {
      function update() {
        var max = Math.max(1, track.scrollWidth - track.clientWidth);
        var ratio = Math.min(1, Math.max(0, track.scrollLeft / max));
        if (progressBar) {
          progressBar.style.inlineSize = Math.max(8, Math.round(ratio * 100)) + "%";
        }
        var slideW = track.firstElementChild ? (track.firstElementChild.getBoundingClientRect().width + 16) : track.clientWidth;
        var cur = Math.min(total, Math.max(1, Math.round(track.scrollLeft / slideW) + 1));
        if (counter) counter.textContent = cur + " / " + total;
      }
      function step(dir) {
        var slideW = track.firstElementChild ? (track.firstElementChild.getBoundingClientRect().width + 24) : track.clientWidth;
        track.scrollBy({ left: dir * slideW, behavior: "smooth" });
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
      attachHorizontalControls(
        track,
        top.querySelector('[data-bk="prev"]'),
        top.querySelector('[data-bk="next"]'),
        top.querySelector('[data-bk="count"]'),
        bar,
        items.length
      );
    }

    if (body.classList.contains("page-work")) {
      var article = main.querySelector("article.work-content");
      if (!article) return;
      var pageTitleEl = main.querySelector(".page-title");
      var projectTitle = pageTitleEl ? pageTitleEl.textContent.trim() : "";

      var media = collectMedia(article);
      var textClone = buildTextClone(article);
      var showText = hasMeaningfulText(textClone);

      var slides = [];
      if (showText) slides.push({ type: "text" });
      media.forEach(function (m) { slides.push(m); });
      if (!slides.length) return;

      var shell = document.createElement("div");
      shell.className = "book-shell";

      var top = document.createElement("div");
      top.className = "book-topbar";
      top.innerHTML =
        '<h1 class="book-title"></h1>' +
        '<div class="book-controls">' +
          '<button type="button" class="stage-btn" data-bk="prev" aria-label="Previous slide">←</button>' +
          '<span data-bk="count" aria-live="polite"></span>' +
          '<button type="button" class="stage-btn" data-bk="next" aria-label="Next slide">→</button>' +
        '</div>';
      top.querySelector(".book-title").textContent = projectTitle;
      shell.appendChild(top);

      var track = document.createElement("div");
      track.className = "book-track";

      slides.forEach(function (item) {
        var sl = document.createElement("div");
        sl.className = "book-slide";
        if (item.type === "text") {
          sl.classList.add("is-text-slide");
          var inner = document.createElement("div");
          inner.className = "book-slide-text-inner work-content";
          inner.appendChild(textClone);
          rebindLangButtons(inner);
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
          box.querySelector("iframe").src = item.src;
          box.querySelector("iframe").title = item.title;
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
      attachHorizontalControls(
        track,
        top.querySelector('[data-bk="prev"]'),
        top.querySelector('[data-bk="next"]'),
        top.querySelector('[data-bk="count"]'),
        bar,
        slides.length
      );
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var concept = getActiveConcept();
    if (concept) {
      document.documentElement.setAttribute("data-concept", concept);
      propagateConceptLinks(concept);
    }
    if (concept === "1") initConcept1();
    else if (concept === "2") initConcept2();
    else if (concept === "3") initConcept3();

    // Tab handler per Home 2 (index2.html)
    document.querySelectorAll("[data-home-tabs]").forEach(function (wrap) {
      var btns = Array.prototype.slice.call(wrap.querySelectorAll('[role="tab"]'));
      var panels = Array.prototype.slice.call(wrap.querySelectorAll('[role="tabpanel"]'));
      function select(idx) {
        btns.forEach(function (b, i) { b.setAttribute("aria-selected", String(i === idx)); });
        panels.forEach(function (p, i) { p.hidden = i !== idx; });
      }
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () { select(i); });
      });
      select(0);
    });

    // Horizontal controls generici per Home 3 (index3.html)
    document.querySelectorAll("[data-home-book]").forEach(function (shell) {
      var track = shell.querySelector(".book-track");
      var prev = shell.querySelector('[data-bk="prev"]');
      var next = shell.querySelector('[data-bk="next"]');
      var count = shell.querySelector('[data-bk="count"]');
      var bar = shell.querySelector(".book-progress-bar");
      if (!track) return;
      var total = track.children.length;
      function update() {
        var max = Math.max(1, track.scrollWidth - track.clientWidth);
        var ratio = Math.min(1, Math.max(0, track.scrollLeft / max));
        if (bar) bar.style.inlineSize = Math.max(8, Math.round(ratio * 100)) + "%";
        var w = track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 24 : track.clientWidth;
        var cur = Math.min(total, Math.max(1, Math.round(track.scrollLeft / w) + 1));
        if (count) count.textContent = cur + " / " + total;
      }
      function step(dir) {
        var w = track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 24 : track.clientWidth;
        track.scrollBy({ left: dir * w, behavior: "smooth" });
      }
      if (prev) prev.addEventListener("click", function () { step(-1); });
      if (next) next.addEventListener("click", function () { step(1); });
      track.addEventListener("scroll", update, { passive: true });
      track.addEventListener("wheel", function (e) {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          track.scrollLeft += e.deltaY;
        }
      }, { passive: false });
      window.addEventListener("resize", update);
      requestAnimationFrame(update);
    });

    mountConceptSwitcher(concept);
  });
})();
