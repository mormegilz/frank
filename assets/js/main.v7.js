/* ==========================================================================
   THE OUT OF LAB (T-O-O-L) — Vanilla JavaScript
   Nessun framework, nessuna dipendenza esterna.
   Gestisce:
   1. Navigazione responsive (popover nativo su mobile, barra inline su desktop)
   2. Sottomenu "Works" (disclosure su mobile, popover con hover su desktop)
   3. Selettore lingua EN / EL / IT nelle pagine progetto e abOut
   4. Lightbox accessibile (<dialog>) per ingrandire tutte le immagini
   5. Carosello home (SuperZoom Picnic)
   6. Pulsante copia-email nel footer e nel menu
   7. Supporto prefers-reduced-motion per video in autoplay
   ========================================================================== */

(function () {
  "use strict";

  /* 1 & 2. Navigazione responsive (pattern ResizeObserver + Popover) */
  function initNav() {
    var header = document.querySelector(".site-header");
    if (!header) return;
    var inner = header.querySelector(".header-inner");
    var menu = header.querySelector("#site-menu");
    var trigger = header.querySelector(".dropdown-trigger");
    var submenu = header.querySelector("#works-submenu");
    var dropdownItem = header.querySelector(".nav-dropdown");
    if (!inner || !menu) return;

    var lastCollapsedWidth = 0;
    var isHoverPreview = false;

    function supportsPopover() {
      return Object.hasOwn(HTMLElement.prototype, "popover");
    }

    function positionFallbackSubmenu() {
      if (!submenu || !trigger) return;
      if (CSS.supports && CSS.supports("position-area", "block-end")) return;
      var tRect = trigger.getBoundingClientRect();
      var sRect = submenu.getBoundingClientRect();
      var top = tRect.bottom + 8;
      if (top + sRect.height > window.innerHeight - 16) {
        top = Math.max(16, tRect.top - sRect.height - 8);
      }
      var preferredLeft = tRect.right - sRect.width;
      var left = Math.min(Math.max(16, preferredLeft), window.innerWidth - sRect.width - 16);
      submenu.style.top = top + "px";
      submenu.style.left = left + "px";
    }

    function syncLayout(forceMeasure) {
      var currentlyWide = header.classList.contains("is-wide");
      var width = header.clientWidth;
      if (!forceMeasure && !currentlyWide && width <= lastCollapsedWidth) {
        return;
      }

      var wasMenuOpen = supportsPopover() && menu.matches(":popover-open");
      header.classList.add("is-measuring");
      header.classList.add("is-wide");
      if (submenu) {
        submenu.hidden = true;
      }

      var fits = inner.scrollWidth <= inner.clientWidth;
      if (fits) {
        menu.removeAttribute("popover");
        if (submenu) {
          submenu.setAttribute("popover", "auto");
          submenu.hidden = false;
        }
        if (trigger) {
          trigger.setAttribute("aria-expanded", "false");
          trigger.setAttribute("popovertarget", "works-submenu");
        }
      } else {
        header.classList.remove("is-wide");
        lastCollapsedWidth = width;
        menu.setAttribute("popover", "auto");
        if (submenu) {
          submenu.removeAttribute("popover");
          submenu.hidden = true;
          submenu.style.top = "";
          submenu.style.left = "";
        }
        if (trigger) {
          trigger.setAttribute("aria-expanded", "false");
          trigger.removeAttribute("popovertarget");
        }
        if (wasMenuOpen && typeof menu.showPopover === "function") {
          try { menu.showPopover(); } catch (_) {}
        }
      }

      requestAnimationFrame(function () {
        header.classList.remove("is-measuring");
      });
    }

    if (trigger && submenu) {
      trigger.addEventListener("click", function (e) {
        var isWide = header.classList.contains("is-wide");
        if (!isWide) {
          var nextHidden = !submenu.hidden;
          submenu.hidden = nextHidden;
          trigger.setAttribute("aria-expanded", String(!nextHidden));
          return;
        }
        if (isHoverPreview) {
          isHoverPreview = false;
          e.preventDefault();
        }
      });

      submenu.addEventListener("toggle", function (e) {
        var open = e.newState === "open";
        trigger.setAttribute("aria-expanded", String(open));
        if (!open) isHoverPreview = false;
        if (open && header.classList.contains("is-wide")) {
          positionFallbackSubmenu();
        }
      });

      if (dropdownItem) {
        var canHover = window.matchMedia && window.matchMedia("(hover: hover)").matches;
        dropdownItem.addEventListener("pointerenter", function (e) {
          if (!canHover || e.pointerType === "touch" || !header.classList.contains("is-wide")) return;
          if (typeof submenu.showPopover === "function" && !submenu.matches(":popover-open")) {
            isHoverPreview = true;
            try { submenu.showPopover({ source: trigger }); } catch (_) {
              try { submenu.showPopover(); } catch (__) {}
            }
          }
        });
        dropdownItem.addEventListener("pointerleave", function () {
          if (isHoverPreview && typeof submenu.hidePopover === "function") {
            isHoverPreview = false;
            try { submenu.hidePopover(); } catch (_) {}
          }
        });
        dropdownItem.addEventListener("focusout", function (e) {
          if (!header.classList.contains("is-wide")) return;
          if (e.relatedTarget && !dropdownItem.contains(e.relatedTarget)) {
            if (typeof submenu.hidePopover === "function" && submenu.matches(":popover-open")) {
              try { submenu.hidePopover(); } catch (_) {}
            }
          }
        });
      }
    }

    syncLayout(true);
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(function () { syncLayout(false); });
      ro.observe(header);
      ro.observe(menu);
    } else {
      window.addEventListener("resize", function () { syncLayout(true); });
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { syncLayout(true); });
    }
  }

  /* 3. Selettore lingua EN / EL / IT */
  function initLangSwitcher() {
    var switches = document.querySelectorAll(".tool-lang-switch");
    if (!switches.length) return;

    function applyLang(lang, openAccordion) {
      document.querySelectorAll(".tool-lang-panel").forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-lang") !== lang;
      });
      document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
        btn.setAttribute("aria-pressed", String(btn.getAttribute("data-set-lang") === lang));
      });
      if (openAccordion) {
        var firstAcc = document.querySelector("details.tool-native-acc");
        if (firstAcc) firstAcc.open = true;
      }
    }

    document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyLang(btn.getAttribute("data-set-lang"), true);
      });
    });

    // Stato iniziale: lingua con aria-pressed="true" o EN
    var active = document.querySelector('[data-set-lang][aria-pressed="true"]');
    applyLang(active ? active.getAttribute("data-set-lang") : "en", false);
  }

  /* 4. Lightbox nativa accessibile (<dialog>) */
  function initLightbox() {
    var dialog = document.getElementById("lightbox");
    if (!dialog || typeof dialog.showModal !== "function") return;

    var imgEl = dialog.querySelector(".lightbox-img");
    var capEl = dialog.querySelector(".lightbox-caption");
    var countEl = dialog.querySelector(".lightbox-counter");
    var prevBtn = dialog.querySelector('[data-lb="prev"]');
    var nextBtn = dialog.querySelector('[data-lb="next"]');
    var closeBtn = dialog.querySelector('[data-lb="close"]');

    // Fallback light-dismiss per browser senza closedby="any"
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      var outside = function (e) {
        var r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      var pressedOutside = false;
      dialog.addEventListener("pointerdown", function (e) { pressedOutside = outside(e); });
      dialog.addEventListener("pointerup", function (e) {
        if (pressedOutside && outside(e)) dialog.close();
      });
    }

    // Raccoglie tutte le immagini zoomabili della pagina
    var candidates = Array.prototype.slice.call(
      document.querySelectorAll("main .work-content img, main .carousel-slide img, main img[data-lightbox]")
    ).filter(function (img) {
      return !img.closest(".work-card") && !img.hasAttribute("data-no-lightbox");
    });

    if (!candidates.length) return;

    var items = candidates.map(function (img) {
      var parentLink = img.closest("a[href]");
      var fullSrc = img.getAttribute("data-full-src");
      if (!fullSrc && parentLink) {
        var href = parentLink.getAttribute("href");
        if (/\.(jpe?g|png|webp|avif|gif)$/i.test(href)) {
          fullSrc = href;
        }
      }
      if (!fullSrc) {
        fullSrc = img.currentSrc || img.getAttribute("src");
      }
      var fig = img.closest("figure");
      var figcap = fig ? fig.querySelector("figcaption") : null;
      var caption = (figcap && figcap.textContent.trim()) || img.getAttribute("alt") || "";
      return { el: img, link: parentLink, src: fullSrc, alt: img.getAttribute("alt") || "", caption: caption };
    });

    var current = 0;

    function render(index) {
      current = (index + items.length) % items.length;
      var item = items[current];
      imgEl.src = item.src;
      imgEl.alt = item.alt;
      capEl.textContent = item.caption;
      countEl.textContent = (current + 1) + " / " + items.length;
      var multi = items.length > 1;
      prevBtn.hidden = !multi;
      nextBtn.hidden = !multi;
    }

    function openAt(index) {
      render(index);
      dialog.showModal();
    }

    items.forEach(function (item, idx) {
      item.el.setAttribute("data-lightbox", "");
      var trigger = (item.link && /\.(jpe?g|png|webp|avif|gif)$/i.test(item.link.getAttribute("href")))
        ? item.link
        : item.el;
      if (trigger.tagName === "IMG") {
        trigger.setAttribute("tabindex", "0");
        trigger.setAttribute("role", "button");
        trigger.setAttribute("aria-label", (item.alt ? item.alt + " — " : "") + "Open full size image");
        trigger.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openAt(idx);
          }
        });
      }
      trigger.addEventListener("click", function (e) {
        // Se l'immagine è dentro un link verso un'altra pagina, lascia funzionare il link
        if (item.link && trigger !== item.link) return;
        e.preventDefault();
        openAt(idx);
      });
    });

    prevBtn.addEventListener("click", function () { render(current - 1); });
    nextBtn.addEventListener("click", function () { render(current + 1); });
    closeBtn.addEventListener("click", function () { dialog.close(); });

    dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        render(current - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        render(current + 1);
      }
    });
  }

  /* 5. Carosello home (SuperZoom Picnic) */
  function initCarousel() {
    var root = document.querySelector("[data-carousel]");
    if (!root) return;
    var slides = Array.prototype.slice.call(root.querySelectorAll(".carousel-slide"));
    var dots = Array.prototype.slice.call(root.querySelectorAll(".carousel-dot"));
    var prevBtn = root.querySelector('[data-carousel-action="prev"]');
    var nextBtn = root.querySelector('[data-carousel-action="next"]');
    var pauseBtn = root.querySelector('[data-carousel-action="toggle"]');
    if (slides.length < 2) return;

    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var index = 0;
    var playing = !reducedMotion;
    var timer = null;

    function goTo(n) {
      index = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        s.classList.toggle("is-active", i === index);
        s.setAttribute("aria-hidden", String(i !== index));
      });
      dots.forEach(function (d, i) {
        d.setAttribute("aria-selected", String(i === index));
      });
    }

    function startTimer() {
      stopTimer();
      if (!playing) return;
      timer = window.setInterval(function () { goTo(index + 1); }, 4800);
    }

    function stopTimer() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function syncPauseBtn() {
      if (!pauseBtn) return;
      pauseBtn.setAttribute("aria-pressed", String(!playing));
      pauseBtn.textContent = playing ? "Pause" : "Play";
    }

    if (prevBtn) prevBtn.addEventListener("click", function () { goTo(index - 1); startTimer(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goTo(index + 1); startTimer(); });
    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        playing = !playing;
        syncPauseBtn();
        if (playing) startTimer(); else stopTimer();
      });
    }
    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () { goTo(i); startTimer(); });
    });

    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { goTo(index - 1); startTimer(); }
      if (e.key === "ArrowRight") { goTo(index + 1); startTimer(); }
    });

    // Swipe touch base
    var startX = null;
    root.addEventListener("touchstart", function (e) {
      startX = e.touches[0].clientX;
    }, { passive: true });
    root.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > 45) {
        goTo(dx < 0 ? index + 1 : index - 1);
        startTimer();
      }
    }, { passive: true });

    root.addEventListener("mouseenter", stopTimer);
    root.addEventListener("mouseleave", startTimer);

    goTo(0);
    syncPauseBtn();
    startTimer();
  }

  /* 6. Copia email con feedback accessibile */
  function initCopyEmail() {
    document.querySelectorAll("[data-copy-email]").forEach(function (el) {
      var email = el.getAttribute("data-copy-email") || "theoutoflab@gmail.com";
      var original = el.textContent;
      el.addEventListener("click", function (e) {
        e.preventDefault();
        var done = function () {
          el.textContent = "Copied: " + email;
          setTimeout(function () { el.textContent = original; }, 2200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(done, done);
        } else {
          var ta = document.createElement("textarea");
          ta.value = email;
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (_) {}
          ta.remove();
          done();
        }
      });
    });
  }

  /* 7. Rispetta prefers-reduced-motion per video in autoplay */
  function initReducedMotionVideos() {
    if (!window.matchMedia) return;
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var sync = function (reduce) {
      document.querySelectorAll("video[autoplay]").forEach(function (v) {
        if (reduce) {
          v.removeAttribute("autoplay");
          v.pause();
        }
      });
    };
    sync(mq.matches);
    mq.addEventListener("change", function (e) { sync(e.matches); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    initLangSwitcher();
    initLightbox();
    initCarousel();
    initCopyEmail();
    initReducedMotionVideos();
  });
})();
