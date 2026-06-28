(function () {
  "use strict";

  var reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  function Carousel(options) {
    this.root = options.root;
    this.viewport = options.viewport;
    this.track = options.track;
    this.slides = Array.prototype.slice.call(options.slides);
    this.prevBtn = options.prevBtn || null;
    this.nextBtn = options.nextBtn || null;
    this.pauseBtn = options.pauseBtn || null;
    this.dotsContainer = options.dotsContainer || null;
    this.statusEl = options.statusEl || null;
    this.perView = options.perView || 1;
    this.gap = options.gap || 0;
    this.autoplay = options.autoplay !== false && !reducedMotion;
    this.interval = options.interval || 5000;
    this.loop = options.loop !== false;
    this.statusPrefix = options.statusPrefix || "Slide";
    this.mobileOnly = options.mobileOnly || false;
    this.desktopStatic = options.desktopStatic || false;
    this.breakpoint = options.breakpoint || 768;

    this.index = 0;
    this.timer = null;
    this.paused = false;
    this.pointerStartX = 0;
    this.pointerDeltaX = 0;
    this.isDragging = false;
    this.enabled = true;

    this.onResize = this.onResize.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);

    this.init();
  }

  Carousel.prototype.init = function () {
    if (!this.root || !this.track || !this.slides.length) return;

    this.buildDots();
    this.bindEvents();
    this.onResize();
    this.update(false);

    if (this.autoplay) this.startAutoplay();
  };

  Carousel.prototype.getPerView = function () {
    if (typeof this.perView === "function") return this.perView();
    return this.perView;
  };

  Carousel.prototype.isActive = function () {
    if (this.mobileOnly) return window.innerWidth < this.breakpoint;
    if (this.desktopStatic) return window.innerWidth < this.breakpoint;
    return true;
  };

  Carousel.prototype.maxIndex = function () {
    var perView = this.getPerView();
    return Math.max(0, this.slides.length - perView);
  };

  Carousel.prototype.buildDots = function () {
    if (!this.dotsContainer) return;
    this.dotsContainer.innerHTML = "";
    var total = this.slides.length;
    if (!this.enabled) total = 0;

    for (var i = 0; i < total; i++) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "carousel-dot";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-label", "Go to slide " + (i + 1));
      btn.setAttribute("aria-selected", i === 0 ? "true" : "false");
      btn.dataset.index = String(i);
      this.dotsContainer.appendChild(btn);
    }

    this.dots = Array.prototype.slice.call(
      this.dotsContainer.querySelectorAll(".carousel-dot"),
    );
    var self = this;
    this.dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        self.goTo(parseInt(dot.dataset.index, 10));
      });
    });
  };

  Carousel.prototype.bindEvents = function () {
    var self = this;

    if (this.prevBtn) {
      this.prevBtn.addEventListener("click", function () {
        self.prev();
      });
    }

    if (this.nextBtn) {
      this.nextBtn.addEventListener("click", function () {
        self.next();
      });
    }

    if (this.pauseBtn) {
      this.pauseBtn.addEventListener("click", function () {
        self.togglePause();
      });
    }

    this.viewport.addEventListener("keydown", this.onKeyDown);
    this.viewport.addEventListener("pointerdown", this.onPointerDown);
    this.viewport.addEventListener("pointermove", this.onPointerMove);
    this.viewport.addEventListener("pointerup", this.onPointerUp);
    this.viewport.addEventListener("pointercancel", this.onPointerUp);

    this.root.addEventListener("mouseenter", function () {
      self.pauseAutoplay();
    });
    this.root.addEventListener("mouseleave", function () {
      if (!self.paused && self.autoplay) self.startAutoplay();
    });
    this.root.addEventListener("focusin", function () {
      self.pauseAutoplay();
    });
    this.root.addEventListener("focusout", function (e) {
      if (
        !self.root.contains(e.relatedTarget) &&
        !self.paused &&
        self.autoplay
      ) {
        self.startAutoplay();
      }
    });

    window.addEventListener("resize", this.onResize);
  };

  Carousel.prototype.onResize = function () {
    if (this.desktopStatic || this.mobileOnly) {
      this.enabled = this.isActive();
    } else {
      this.enabled = true;
    }
    this.root.classList.toggle("carousel--inactive", !this.enabled);

    this.buildDots();
    this.update(false);
  };

  Carousel.prototype.onKeyDown = function (e) {
    if (!this.enabled) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      this.prev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      this.next();
    } else if (e.key === "Home") {
      e.preventDefault();
      this.goTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      this.goTo(this.maxIndex());
    }
  };

  Carousel.prototype.onPointerDown = function (e) {
    if (!this.enabled || e.pointerType === "mouse") return;
    this.isDragging = true;
    this.pointerStartX = e.clientX;
    this.pointerDeltaX = 0;
    this.viewport.setPointerCapture(e.pointerId);
    this.pauseAutoplay();
  };

  Carousel.prototype.onPointerMove = function (e) {
    if (!this.isDragging) return;
    this.pointerDeltaX = e.clientX - this.pointerStartX;
  };

  Carousel.prototype.onPointerUp = function () {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (Math.abs(this.pointerDeltaX) > 50) {
      if (this.pointerDeltaX < 0) this.next();
      else this.prev();
    } else {
      this.update(true);
    }
    this.pointerDeltaX = 0;
    if (!this.paused && this.autoplay) this.startAutoplay();
  };

  Carousel.prototype.startAutoplay = function () {
    var self = this;
    this.stopAutoplay();
    if (!this.autoplay || this.paused || !this.enabled) return;
    this.timer = window.setInterval(function () {
      self.next();
    }, this.interval);
  };

  Carousel.prototype.stopAutoplay = function () {
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  };

  Carousel.prototype.pauseAutoplay = function () {
    this.stopAutoplay();
  };

  Carousel.prototype.togglePause = function () {
    this.paused = !this.paused;
    if (this.pauseBtn) {
      var label = this.paused ? "Play slideshow" : "Pause slideshow";
      this.pauseBtn.setAttribute("aria-label", label);
      this.pauseBtn.setAttribute(
        "aria-pressed",
        this.paused ? "true" : "false",
      );
      var pauseIcon = this.pauseBtn.querySelector("[class*='icon-pause']");
      var playIcon = this.pauseBtn.querySelector("[class*='icon-play']");
      if (pauseIcon) pauseIcon.hidden = this.paused;
      if (playIcon) playIcon.hidden = !this.paused;
    }
    if (this.paused) this.stopAutoplay();
    else this.startAutoplay();
  };

  Carousel.prototype.prev = function () {
    if (!this.enabled) return;
    if (this.index <= 0) this.index = this.loop ? this.maxIndex() : 0;
    else this.index -= 1;
    this.update(true);
    if (!this.paused && this.autoplay) this.startAutoplay();
  };

  Carousel.prototype.next = function () {
    if (!this.enabled) return;
    if (this.index >= this.maxIndex())
      this.index = this.loop ? 0 : this.maxIndex();
    else this.index += 1;
    this.update(true);
    if (!this.paused && this.autoplay) this.startAutoplay();
  };

  Carousel.prototype.goTo = function (i) {
    if (!this.enabled) return;
    this.index = Math.max(0, Math.min(i, this.maxIndex()));
    this.update(true);
    if (!this.paused && this.autoplay) this.startAutoplay();
  };

  Carousel.prototype.update = function (announce) {
    var perView = this.getPerView();
    var slideWidth = this.slides[0] ? this.slides[0].offsetWidth : 0;
    var offset = -(this.index * (slideWidth + this.gap));

    if (this.isDragging && this.pointerDeltaX) {
      offset += this.pointerDeltaX;
    }

    if (this.enabled) {
      this.track.style.transform = "translate3d(" + offset + "px, 0, 0)";
    } else {
      this.track.style.transform = "none";
    }

    for (var s = 0; s < this.slides.length; s++) {
      var hidden =
        this.enabled && (s < this.index || s >= this.index + perView);
      this.slides[s].hidden = hidden;
      this.slides[s].setAttribute("aria-hidden", hidden ? "true" : "false");
    }

    if (this.dots) {
      for (var d = 0; d < this.dots.length; d++) {
        var selected = d === this.index;
        this.dots[d].setAttribute("aria-selected", selected ? "true" : "false");
        this.dots[d].classList.toggle("carousel-dot--active", selected);
      }
    }

    if (announce && this.statusEl) {
      this.statusEl.textContent =
        this.statusPrefix +
        " " +
        (this.index + 1) +
        " of " +
        (this.maxIndex() + 1);
    }
  };

  /* Hero dual-axis slider */
  function HeroSlider(root) {
    this.root = root;
    this.viewport = root.querySelector(".hero-slider__viewport");
    this.track = root.querySelector(".hero-slider__track");
    this.slides = Array.prototype.slice.call(
      root.querySelectorAll(".hero-slider__slide"),
    );
    this.prevBtn = root.querySelector(".hero-slider__btn--prev");
    this.nextBtn = root.querySelector(".hero-slider__btn--next");
    this.pauseBtn = root.querySelector(".hero-slider__btn--pause");
    this.statusEl = root.querySelector(".hero-slider__status");
    this.index = 0;
    this.timer = null;
    this.paused = false;
    this.autoplay = !reducedMotion;
    this.pointerStartX = 0;
    this.isDragging = false;

    this.init();
  }

  HeroSlider.prototype.init = function () {
    var self = this;
    this.update(true);

    this.prevBtn.addEventListener("click", function () {
      self.prev();
    });
    this.nextBtn.addEventListener("click", function () {
      self.next();
    });
    this.pauseBtn.addEventListener("click", function () {
      self.togglePause();
    });

    this.viewport.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        self.prev();
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        self.next();
      }
    });

    this.viewport.addEventListener("pointerdown", function (e) {
      self.pointerStartX = e.clientX;
      self.isDragging = true;
      self.viewport.setPointerCapture(e.pointerId);
      self.stopAutoplay();
    });

    this.viewport.addEventListener("pointerup", function (e) {
      if (!self.isDragging) return;
      var delta = e.clientX - self.pointerStartX;
      if (Math.abs(delta) > 50) {
        if (delta < 0) self.next();
        else self.prev();
      }
      self.isDragging = false;
      if (!self.paused && self.autoplay) self.startAutoplay();
    });

    this.root.addEventListener("mouseenter", function () {
      self.stopAutoplay();
    });
    this.root.addEventListener("mouseleave", function () {
      if (!self.paused && self.autoplay) self.startAutoplay();
    });
    this.root.addEventListener("focusin", function () {
      self.stopAutoplay();
    });
    this.root.addEventListener("focusout", function (e) {
      if (
        !self.root.contains(e.relatedTarget) &&
        !self.paused &&
        self.autoplay
      ) {
        self.startAutoplay();
      }
    });

    if (this.autoplay) this.startAutoplay();
  };

  HeroSlider.prototype.startAutoplay = function () {
    var self = this;
    this.stopAutoplay();
    if (!this.autoplay || this.paused) return;
    this.timer = window.setInterval(function () {
      self.next();
    }, 6000);
  };

  HeroSlider.prototype.stopAutoplay = function () {
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  };

  HeroSlider.prototype.togglePause = function () {
    this.paused = !this.paused;
    var label = this.paused ? "Play slideshow" : "Pause slideshow";
    this.pauseBtn.setAttribute("aria-label", label);
    this.pauseBtn.setAttribute("aria-pressed", this.paused ? "true" : "false");
    var pauseIcon = this.pauseBtn.querySelector(".hero-slider__btn-icon-pause");
    var playIcon = this.pauseBtn.querySelector(".hero-slider__btn-icon-play");
    if (pauseIcon) pauseIcon.hidden = this.paused;
    if (playIcon) playIcon.hidden = !this.paused;
    if (this.paused) this.stopAutoplay();
    else this.startAutoplay();
  };

  HeroSlider.prototype.prev = function () {
    this.index = this.index <= 0 ? this.slides.length - 1 : this.index - 1;
    this.update(true);
    if (!this.paused && this.autoplay) this.startAutoplay();
  };

  HeroSlider.prototype.next = function () {
    this.index = this.index >= this.slides.length - 1 ? 0 : this.index + 1;
    this.update(true);
    if (!this.paused && this.autoplay) this.startAutoplay();
  };

  HeroSlider.prototype.update = function (announce) {
    this.track.style.transform =
      "translate3d(-" + this.index * 100 + "%, 0, 0)";
    for (var i = 0; i < this.slides.length; i++) {
      var active = i === this.index;
      this.slides[i].hidden = !active;
      this.slides[i].setAttribute("aria-hidden", active ? "false" : "true");
    }
    if (announce && this.statusEl) {
      this.statusEl.textContent =
        "Slide " + (this.index + 1) + " of " + this.slides.length;
    }
  };

  /* Marquee pause on focus */
  function initMarquee() {
    var marquee = document.querySelector(".schools-marquee");
    if (!marquee) return;
    marquee.addEventListener("focusin", function () {
      marquee.classList.add("schools-marquee--paused");
    });
    marquee.addEventListener("focusout", function (e) {
      if (!marquee.contains(e.relatedTarget)) {
        marquee.classList.remove("schools-marquee--paused");
      }
    });
  }

  /* Skip link focus fix for older browsers */
  document.addEventListener("DOMContentLoaded", function () {
    var skip = document.querySelector(".skip-link");
    if (skip) {
      skip.addEventListener("click", function () {
        var main = document.getElementById("main-content");
        if (main) main.focus();
      });
    }

    var heroRoot = document.getElementById("hero-slider");
    if (heroRoot) new HeroSlider(heroRoot);

    new Carousel({
      root: document.getElementById("categories-slider"),
      viewport: document.querySelector(".categories-slider__viewport"),
      track: document.querySelector(".categories-slider__track"),
      slides: document.querySelectorAll(".categories-slider__slide"),
      dotsContainer: document.querySelector(".categories-slider__dots"),
      perView: 1,
      gap: 20,
      desktopStatic: true,
      breakpoint: 768,
      autoplay: false,
      loop: true,
      statusPrefix: "Category",
    });

    new Carousel({
      root: document.getElementById("exhibition-slider"),
      viewport: document.querySelector(".exhibition__viewport"),
      track: document.querySelector(".exhibition__track"),
      slides: document.querySelectorAll(".exhibition__slide"),
      prevBtn: document.querySelector(".exhibition__btn--prev"),
      nextBtn: document.querySelector(".exhibition__btn--next"),
      pauseBtn: document.querySelector(".exhibition__btn--pause"),
      statusEl: document.querySelector(".exhibition__status"),
      perView: function () {
        if (window.innerWidth < 640) return 1;
        if (window.innerWidth < 1024) return 2;
        return 3;
      },
      gap: 20,
      autoplay: true,
      interval: 7000,
      loop: true,
      statusPrefix: "Highlight",
    });

    initMarquee();
  });
})();
