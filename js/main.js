/* ==========================================================================
   MPI Wellness — Interactive Website Script
   Zero dependencies · Accessible · Reduced-motion aware
   ========================================================================== */

(function () {
  "use strict";

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. CINEMATIC PRELOADER CONTROLLER (2.4s smooth reveal + 3.5s hard fallback)
     ------------------------------------------------------------------------ */
  const preloader = document.getElementById("preloader");
  const preloadFill = document.getElementById("preloadFill");
  const preloadPercent = document.getElementById("preloadPercent");
  const replayIntroBtn = document.getElementById("replayIntroBtn");

  let loaderRafId = null;
  let loaderSafetyTimer = null;

  function finishPreloader() {
    if (!preloader) return;
    if (loaderRafId) {
      cancelAnimationFrame(loaderRafId);
      loaderRafId = null;
    }
    if (loaderSafetyTimer) {
      clearTimeout(loaderSafetyTimer);
      loaderSafetyTimer = null;
    }
    if (preloadFill) preloadFill.style.width = "100%";
    if (preloadPercent) preloadPercent.textContent = "100%";
    preloader.classList.add("is-done");
    document.body.classList.remove("is-loading");
  }

  function runPreloader(durationMs) {
    if (!preloader) return;
    if (loaderRafId) cancelAnimationFrame(loaderRafId);
    if (loaderSafetyTimer) clearTimeout(loaderSafetyTimer);

    preloader.classList.remove("is-done");
    document.body.classList.add("is-loading");
    if (preloadFill) preloadFill.style.width = "0%";
    if (preloadPercent) preloadPercent.textContent = "0%";

    const duration = prefersReducedMotion ? 280 : durationMs;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const linear = Math.min(elapsed / duration, 1);
      // Smooth ease-out cubic progression
      const eased = 1 - Math.pow(1 - linear, 2.4);
      const pct = Math.round(eased * 100);

      if (preloadFill) preloadFill.style.width = pct + "%";
      if (preloadPercent) preloadPercent.textContent = pct + "%";

      if (linear < 1) {
        loaderRafId = requestAnimationFrame(step);
      } else {
        setTimeout(finishPreloader, prefersReducedMotion ? 60 : 180);
      }
    }

    loaderRafId = requestAnimationFrame(step);

    // Hard safety fallback so visitors are never stuck on the loader
    loaderSafetyTimer = setTimeout(finishPreloader, 3500);
  }

  runPreloader(2400);

  if (replayIntroBtn) {
    replayIntroBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
      runPreloader(2400);
    });
  }

  /* ------------------------------------------------------------------------
     2. SCROLL PROGRESS, STICKY HEADER & ACTIVE NAV HIGHLIGHT
     ------------------------------------------------------------------------ */
  const scrollProgress = document.getElementById("scrollProgress");
  const siteHeader = document.getElementById("siteHeader");
  const navAnchorLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const observedSections = navAnchorLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress) {
      const ratio = maxScroll > 0 ? Math.min(Math.max(scrollTop / maxScroll, 0), 1) : 0;
      scrollProgress.style.width = (ratio * 100).toFixed(2) + "%";
    }
    if (siteHeader) {
      siteHeader.classList.toggle("is-scrolled", scrollTop > 24);
    }

    if (observedSections.length) {
      let currentId = observedSections[0].id;
      const offset = scrollTop + 160;
      for (const sec of observedSections) {
        if (sec.offsetTop <= offset) {
          currentId = sec.id;
        }
      }
      navAnchorLinks.forEach((link) => {
        const isMatch = link.getAttribute("href") === "#" + currentId;
        link.classList.toggle("is-active", isMatch);
      });
    }
  }

  window.addEventListener("scroll", updateScrollUI, { passive: true });
  updateScrollUI();

  /* ------------------------------------------------------------------------
     3. RESPONSIVE MOBILE NAVIGATION
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  function setMenuOpen(open) {
    if (!menuToggle || !navLinks) return;
    navLinks.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.textContent = open ? "×" : "☰";
  }

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      setMenuOpen(!navLinks.classList.contains("is-open"));
    });
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navLinks.classList.contains("is-open")) {
        setMenuOpen(false);
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 920) setMenuOpen(false);
    });
  }

  /* ------------------------------------------------------------------------
     4. SCROLL-TRIGGERED REVEALS
     ------------------------------------------------------------------------ */
  const revealNodes = document.querySelectorAll("[data-reveal]");
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealNodes.forEach((el) => el.classList.add("is-revealed"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    revealNodes.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     5. PRODUCT CARD INTERACTIVE MINI-GALLERIES
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-product-card]").forEach((card) => {
    const mainImg = card.querySelector("[data-main-image]");
    const zoomBtn = card.querySelector("[data-zoom-trigger]");
    const thumbs = card.querySelectorAll("[data-thumb]");

    thumbs.forEach((thumb) => {
      thumb.addEventListener("click", () => {
        const src = thumb.getAttribute("data-src");
        const alt = thumb.getAttribute("data-alt");
        const title = thumb.getAttribute("data-title");
        if (!mainImg || !src) return;

        thumbs.forEach((t) => t.classList.remove("is-active"));
        thumb.classList.add("is-active");

        mainImg.style.opacity = "0.25";
        setTimeout(() => {
          mainImg.src = src;
          if (alt) mainImg.alt = alt;
          mainImg.style.opacity = "1";
        }, 120);

        if (zoomBtn) {
          zoomBtn.setAttribute("data-image", src);
          if (title) zoomBtn.setAttribute("data-title", title);
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     6. FILTERABLE GALLERY & FULL-SCREEN LIGHTBOX
     ------------------------------------------------------------------------ */
  const filterBtns = Array.from(document.querySelectorAll("[data-filter]"));
  const galleryCards = Array.from(document.querySelectorAll("#galleryGrid .gallery-card"));

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-filter");
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });

      galleryCards.forEach((card) => {
        const cat = card.getAttribute("data-category");
        const show = target === "all" || cat === target;
        card.classList.toggle("is-hidden", !show);
      });
    });
  });

  const lightbox = document.getElementById("lightbox");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxTag = document.getElementById("lightboxTag");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxPrev = document.getElementById("lightboxPrev");
  const lightboxNext = document.getElementById("lightboxNext");

  let lightboxItems = [];
  let lightboxIndex = 0;

  function renderLightboxItem() {
    if (!lightboxItems.length) return;
    const item = lightboxItems[lightboxIndex];
    if (lightboxImage) {
      lightboxImage.src = item.src;
      lightboxImage.alt = item.title || "MPI Wellness gallery visual";
    }
    if (lightboxTag) lightboxTag.textContent = item.tag || "";
    if (lightboxTitle) lightboxTitle.textContent = item.title || "";
    const showNav = lightboxItems.length > 1;
    if (lightboxPrev) lightboxPrev.style.display = showNav ? "grid" : "none";
    if (lightboxNext) lightboxNext.style.display = showNav ? "grid" : "none";
  }

  function openLightbox(items, startIndex) {
    if (!lightbox || !items.length) return;
    lightboxItems = items;
    lightboxIndex = Math.max(0, Math.min(startIndex, items.length - 1));
    renderLightboxItem();
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    if (lightboxImage) lightboxImage.src = "";
    document.body.style.overflow = "";
  }

  function stepLightbox(delta) {
    if (!lightboxItems.length) return;
    lightboxIndex = (lightboxIndex + delta + lightboxItems.length) % lightboxItems.length;
    renderLightboxItem();
  }

  galleryCards.forEach((card) => {
    card.addEventListener("click", () => {
      const visibleCards = galleryCards.filter((c) => !c.classList.contains("is-hidden"));
      const items = visibleCards.map((c) => ({
        src: c.getAttribute("data-image"),
        tag: c.getAttribute("data-tag"),
        title: c.getAttribute("data-title"),
      }));
      const idx = visibleCards.indexOf(card);
      openLightbox(items, idx);
    });
  });

  document.querySelectorAll("[data-zoom-trigger]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openLightbox(
        [
          {
            src: btn.getAttribute("data-image"),
            tag: btn.getAttribute("data-tag"),
            title: btn.getAttribute("data-title"),
          },
        ],
        0
      );
    });
  });

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => stepLightbox(-1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => stepLightbox(1));

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (!lightbox || !lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  /* ------------------------------------------------------------------------
     7. INTERACTIVE PREMIUM STAGES STUDIO MOTION REEL
     ------------------------------------------------------------------------ */
  const stagesReel = document.getElementById("stagesReel");
  const reelToggle = document.getElementById("reelToggle");
  const reelProgressBar = document.getElementById("reelProgressBar");

  if (stagesReel) {
    const slides = Array.from(stagesReel.querySelectorAll(".reel-slide"));
    const viewBtns = Array.from(stagesReel.querySelectorAll("[data-reel-index]"));
    let activeSlide = 0;
    let isPlaying = !prefersReducedMotion;
    let progressStart = performance.now();
    const slideDuration = 4500;

    function showSlide(index) {
      activeSlide = (index + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle("is-active", i === activeSlide));
      viewBtns.forEach((b, i) => b.classList.toggle("is-active", i === activeSlide));
      progressStart = performance.now();
      if (reelProgressBar) reelProgressBar.style.width = "0%";
    }

    function updateToggleUI() {
      stagesReel.classList.toggle("is-paused", !isPlaying);
      if (reelToggle) {
        reelToggle.textContent = isPlaying ? "❚❚" : "▶";
        reelToggle.setAttribute("aria-label", isPlaying ? "Pause showcase reel" : "Play showcase reel");
      }
    }

    if (reelToggle) {
      reelToggle.addEventListener("click", () => {
        isPlaying = !isPlaying;
        progressStart = performance.now();
        updateToggleUI();
      });
    }

    viewBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-reel-index"), 10);
        if (!Number.isNaN(idx)) showSlide(idx);
      });
    });

    updateToggleUI();

    function tickReel(now) {
      if (isPlaying && !prefersReducedMotion) {
        const elapsed = now - progressStart;
        const pct = Math.min((elapsed / slideDuration) * 100, 100);
        if (reelProgressBar) reelProgressBar.style.width = pct.toFixed(1) + "%";
        if (elapsed >= slideDuration) {
          showSlide(activeSlide + 1);
        }
      }
      requestAnimationFrame(tickReel);
    }

    requestAnimationFrame(tickReel);
  }

  /* ------------------------------------------------------------------------
     8. TESTIMONIAL CAROUSEL
     ------------------------------------------------------------------------ */
  const carousel = document.getElementById("testimonialCarousel");
  const track = document.getElementById("carouselTrack");
  const prevBtn = document.getElementById("carouselPrev");
  const nextBtn = document.getElementById("carouselNext");
  const dotsWrap = document.getElementById("carouselDots");
  const carouselStatus = document.getElementById("carouselStatus");

  if (carousel && track) {
    const slides = Array.from(track.querySelectorAll(".carousel-slide"));
    let index = 0;
    let autoTimer = null;
    let touchStartX = 0;

    // Build indicator dots
    const dots = slides.map((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "carousel-dot" + (i === 0 ? " is-active" : "");
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", `Go to sample story ${i + 1}`);
      dot.setAttribute("aria-selected", String(i === 0));
      dot.addEventListener("click", () => goTo(i));
      if (dotsWrap) dotsWrap.appendChild(dot);
      return dot;
    });

    function goTo(newIndex) {
      index = (newIndex + slides.length) % slides.length;
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach((d, i) => {
        const active = i === index;
        d.classList.toggle("is-active", active);
        d.setAttribute("aria-selected", String(active));
      });
      if (carouselStatus) {
        carouselStatus.textContent = `Showing sample story ${index + 1} of ${slides.length}`;
      }
    }

    function startAuto() {
      if (prefersReducedMotion || autoTimer) return;
      autoTimer = setInterval(() => goTo(index + 1), 6200);
    }

    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    if (prevBtn) prevBtn.addEventListener("click", () => goTo(index - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => goTo(index + 1));

    carousel.addEventListener("mouseenter", stopAuto);
    carousel.addEventListener("mouseleave", startAuto);
    carousel.addEventListener("focusin", stopAuto);
    carousel.addEventListener("focusout", startAuto);

    carousel.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.changedTouches[0].screenX;
      },
      { passive: true }
    );
    carousel.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(dx) > 45) goTo(dx < 0 ? index + 1 : index - 1);
      },
      { passive: true }
    );

    startAuto();
  }

  /* ------------------------------------------------------------------------
     9. WHATSAPP ENQUIRY FORM & QUICK-SELECT PRODUCT CHIPS
     ------------------------------------------------------------------------ */
  const enquiryForm = document.getElementById("enquiryForm");
  const formStatus = document.getElementById("formStatus");
  const productSelect = document.getElementById("enqProduct");
  const contactSection = document.getElementById("contact");

  document.querySelectorAll("[data-select-product]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const value = btn.getAttribute("data-select-product");
      if (productSelect && value) {
        productSelect.value = value;
      }
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
      setTimeout(() => {
        const nameInput = document.getElementById("enqName");
        if (nameInput) nameInput.focus({ preventScroll: true });
      }, 450);
    });
  });

  function showFormStatus(type, htmlContent) {
    if (!formStatus) return;
    formStatus.className = "form-status " + (type === "error" ? "is-error" : "is-success");
    formStatus.innerHTML = htmlContent;
  }

  if (enquiryForm) {
    enquiryForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("enqName").value.trim();
      const mobile = document.getElementById("enqMobile").value.trim();
      const product = document.getElementById("enqProduct").value;
      const space = document.getElementById("enqSpace").value;
      const message = document.getElementById("enqMessage").value.trim();

      const digitsOnly = mobile.replace(/\D/g, "");
      if (!name) {
        showFormStatus("error", "Please enter your name so our team can address you.");
        document.getElementById("enqName").focus();
        return;
      }
      if (digitsOnly.length < 7) {
        showFormStatus("error", "Please enter a valid mobile number (at least 7 digits).");
        document.getElementById("enqMobile").focus();
        return;
      }
      if (!product) {
        showFormStatus("error", "Please select the bike or option you would like to enquire about.");
        document.getElementById("enqProduct").focus();
        return;
      }

      const lines = [
        "Hello MPI Wellness,",
        `My name is ${name}.`,
        `Mobile: ${mobile}`,
        `Space Type: ${space}`,
        `Product of Interest: ${product}`,
        `Message: ${message || "Please share verified specifications, pricing, and availability."}`,
      ];
      const waUrl = "https://wa.me/919588416631?text=" + encodeURIComponent(lines.join("\n"));

      showFormStatus(
        "success",
        `Your enquiry is ready for WhatsApp. If it did not open automatically, <a href="${waUrl}" target="_blank" rel="noopener">click here to launch WhatsApp</a>.`
      );

      window.open(waUrl, "_blank", "noopener");
    });
  }

  /* ------------------------------------------------------------------------
     10. DYNAMIC FOOTER YEAR
     ------------------------------------------------------------------------ */
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
