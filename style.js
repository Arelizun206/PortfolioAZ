/* Areli Zuniga portfolio: small progressive enhancements.
   The page works without this file. */
(function () {
  "use strict";

  var themeToggle = document.querySelector(".theme-toggle");
  if (themeToggle) {
    function updateThemeToggle() {
      var isDark = document.documentElement.dataset.theme === "dark";
      themeToggle.textContent = isDark ? "Default" : "Dark mode";
      themeToggle.setAttribute("aria-label", isDark ? "Switch to default light mode" : "Switch to dark mode");
    }

    updateThemeToggle();
    themeToggle.hidden = false;
    themeToggle.addEventListener("click", function () {
      var theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = theme;
      updateThemeToggle();
      try {
        localStorage.setItem("portfolio-theme", theme);
      } catch (error) {
        console.warn("Could not save the theme preference.", error);
      }
    });
  }

  var styleChoices = Array.from(document.querySelectorAll("[data-portfolio-style]"));
  var styleChoicesContainer = document.querySelector("[data-style-choices]");
  var surpriseButtons = document.querySelectorAll("[data-style-surprise]");
  var styleDialog = document.querySelector(".style-quiz");
  var styleCloseButton = document.querySelector("[data-style-close]");
  var stylePicker = document.querySelector("#style-picker");
  var styleOpenButtons = document.querySelectorAll("[data-style-open]");
  if (styleChoices.length && styleChoicesContainer && surpriseButtons.length && styleDialog && styleCloseButton && stylePicker && styleOpenButtons.length) {
    var styles = ["creative", "bold", "minimal"];

    function applyPortfolioStyle(style) {
      if (styles.indexOf(style) === -1) style = "original";
      if (style === "original") {
        delete document.documentElement.dataset.style;
      } else {
        document.documentElement.dataset.style = style;
      }

      styleChoices.forEach(function (choice) {
        choice.setAttribute("aria-pressed", String(choice.dataset.portfolioStyle === style));
      });
    }

    function choosePortfolioStyle(style) {
      applyPortfolioStyle(style);
      closeStyleDialog();
      try {
        localStorage.setItem("portfolio-style", style === "original" ? "" : style);
      } catch (error) {
        console.warn("Could not save the portfolio style preference.", error);
      }
    }

    function openStyleDialog() {
      if (styleDialog.open) return;
      if (typeof styleDialog.showModal === "function") {
        styleDialog.showModal();
      } else {
        styleDialog.setAttribute("open", "");
      }
    }

    function closeStyleDialog() {
      if (!styleDialog.open) return;
      if (typeof styleDialog.close === "function") {
        styleDialog.close();
      } else {
        styleDialog.removeAttribute("open");
      }
    }

    applyPortfolioStyle(document.documentElement.dataset.style || "original");
    styleChoices.forEach(function (choice) {
      choice.addEventListener("click", function () {
        choosePortfolioStyle(choice.dataset.portfolioStyle);
      });
    });
    surpriseButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        choosePortfolioStyle(styles[Math.floor(Math.random() * styles.length)]);
      });
    });
    styleOpenButtons.forEach(function (button) {
      button.hidden = false;
      button.addEventListener("click", function () {
        stylePicker.hidden = !stylePicker.hidden;
        styleOpenButtons.forEach(function (toggle) {
          toggle.setAttribute("aria-expanded", String(!stylePicker.hidden));
        });
        if (!stylePicker.hidden) stylePicker.scrollIntoView({ block: "start" });
      });
    });
    styleCloseButton.addEventListener("click", closeStyleDialog);
    styleChoicesContainer.hidden = false;
    try {
      if (localStorage.getItem("portfolio-style-welcomed") !== "true" && localStorage.getItem("portfolio-style") === null) {
        openStyleDialog();
        localStorage.setItem("portfolio-style-welcomed", "true");
      }
    } catch (error) {
      console.warn("Could not save the portfolio welcome preference.", error);
      openStyleDialog();
    }
  }

  var highlights = document.querySelector(".highlights");
  if (highlights) {
    var highlightsTrack = highlights.querySelector(".highlights__track");
    var highlightsGrid = highlights.querySelector(".highlights__grid");
    if (highlightsTrack && highlightsGrid) {
      var highlightsCopy = highlightsGrid.cloneNode(true);
      highlightsCopy.classList.add("highlights__copy");
      highlightsCopy.setAttribute("aria-hidden", "true");
      highlightsTrack.append(highlightsCopy);
      highlights.classList.add("highlights--animated");
    }
  }

  // 1. Keep the copyright year current.
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  document.querySelectorAll("#experience .timeline__marker").forEach(function (marker) {
    marker.addEventListener("click", function () {
      var isPressed = marker.getAttribute("aria-pressed") === "true";
      marker.setAttribute("aria-pressed", String(!isPressed));
    });
  });

  var caseDialog = document.querySelector(".case-dialog");
  if (caseDialog) {
    var dialogContext = caseDialog.querySelector(".case-dialog__context");
    var dialogTitle = caseDialog.querySelector("#case-dialog-title");
    var dialogDescription = caseDialog.querySelector(".case-dialog__description");
    var dialogGallery = caseDialog.querySelector(".case-dialog__gallery");

    document.querySelectorAll(".case__trigger").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var card = trigger.closest(".case");
        var category = trigger.querySelector(".case__context");
        var title = trigger.querySelector("h3");
        var description = trigger.querySelector("p:not(.case__context)");
        var galleryTemplate = card.querySelector(".case__gallery");

        dialogContext.textContent = category.textContent;
        dialogTitle.textContent = title.textContent;
        dialogDescription.textContent = description.textContent;
        dialogGallery.replaceChildren(galleryTemplate.content.cloneNode(true));
        caseDialog.showModal();
        caseDialog.querySelector(".case-dialog__close").focus();
      });
    });

    caseDialog.querySelector(".case-dialog__close").addEventListener("click", function () {
      caseDialog.close();
    });

    caseDialog.addEventListener("click", function (event) {
      if (event.target === caseDialog) caseDialog.close();
    });
  }

  var photographyCarousel = document.querySelector("[data-photography-carousel]");
  if (photographyCarousel) {
    var photographyTrack = photographyCarousel.querySelector(".photography-carousel__track");
    var photographySlides = Array.from(photographyCarousel.querySelectorAll(".photography-slide"));
    var photographyStatus = photographyCarousel.querySelector("[data-carousel-status]");
    var photographyViewport = photographyCarousel.querySelector(".photography-carousel__viewport");
    var photographyIndex = 0;
    var photographyWrapping = false;
    var touchStartX = null;

    var firstClone = photographySlides[0].cloneNode(true);
    var lastClone = photographySlides[photographySlides.length - 1].cloneNode(true);
    firstClone.setAttribute("aria-hidden", "true");
    lastClone.setAttribute("aria-hidden", "true");
    photographyTrack.prepend(lastClone);
    photographyTrack.append(firstClone);

    function centerPhotograph(slide, instant) {
      if (instant) photographyTrack.classList.add("photography-carousel__track--instant");
      var offset = slide.offsetLeft - (photographyViewport.clientWidth - slide.offsetWidth) / 2;
      photographyTrack.style.transform = "translateX(" + (-offset) + "px)";
      if (instant) {
        photographyTrack.offsetWidth;
        photographyTrack.classList.remove("photography-carousel__track--instant");
      }
    }

    function finishPhotographyWrap() {
      if (!photographyWrapping) return;
      centerPhotograph(photographySlides[photographyIndex], true);
      photographyWrapping = false;
    }

    function clearPhotographyFlip() {
      var turningPage = photographyViewport.querySelector(".photography-slide--turning");
      if (turningPage) turningPage.remove();
    }

    function showPhotograph(index) {
      finishPhotographyWrap();
      var previousIndex = photographyIndex;
      var creative = document.documentElement.dataset.style === "creative";
      var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      clearPhotographyFlip();
      if (creative && !reducedMotion && index !== previousIndex) {
        var turningPage = photographySlides[previousIndex].cloneNode(true);
        turningPage.setAttribute("aria-hidden", "true");
        turningPage.classList.add("photography-slide--turning", index > previousIndex ? "photography-slide--turn-next" : "photography-slide--turn-previous");
        turningPage.style.width = photographySlides[previousIndex].offsetWidth + "px";
        turningPage.addEventListener("animationend", function () { turningPage.remove(); }, { once: true });
        photographyViewport.append(turningPage);
      }
      photographyIndex = (index + photographySlides.length) % photographySlides.length;
      photographyWrapping = index < 0 || index >= photographySlides.length;
      var targetSlide = index < 0 ? lastClone : index >= photographySlides.length ? firstClone : photographySlides[photographyIndex];
      if (creative) {
        photographyWrapping = false;
        centerPhotograph(photographySlides[photographyIndex], true);
      } else {
        centerPhotograph(targetSlide, false);
      }
      photographyStatus.textContent = (photographyIndex + 1) + " / " + photographySlides.length;

      photographySlides.forEach(function (slide, slideIndex) {
        slide.setAttribute("aria-hidden", String(slideIndex !== photographyIndex));
      });

      if (reducedMotion) finishPhotographyWrap();
    }

    photographyTrack.addEventListener("transitionend", function (event) {
      if (event.target === photographyTrack && event.propertyName === "transform") finishPhotographyWrap();
    });

    photographyCarousel.querySelector("[data-carousel-previous]").addEventListener("click", function () {
      showPhotograph(photographyIndex - 1);
    });

    photographyCarousel.querySelector("[data-carousel-next]").addEventListener("click", function () {
      showPhotograph(photographyIndex + 1);
    });

    photographyCarousel.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") showPhotograph(photographyIndex - 1);
      if (event.key === "ArrowRight") showPhotograph(photographyIndex + 1);
    });

    photographyCarousel.addEventListener("touchstart", function (event) {
      touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });

    photographyCarousel.addEventListener("touchend", function (event) {
      if (touchStartX === null) return;
      var distance = event.changedTouches[0].clientX - touchStartX;
      if (Math.abs(distance) > 50) showPhotograph(photographyIndex + (distance < 0 ? 1 : -1));
      touchStartX = null;
    }, { passive: true });

    window.addEventListener("resize", function () {
      photographyWrapping = false;
      clearPhotographyFlip();
      centerPhotograph(photographySlides[photographyIndex], true);
    });

    document.querySelectorAll("[data-portfolio-style], [data-style-surprise]").forEach(function (button) {
      button.addEventListener("click", function () {
        photographyWrapping = false;
        clearPhotographyFlip();
        centerPhotograph(photographySlides[photographyIndex], true);
      });
    });

    centerPhotograph(photographySlides[0], true);
    showPhotograph(0);
  }

  // 2. Contact form: send with fetch and show a status message.
  //    Until a real Formspree ID is set, the form explains that instead of failing silently.
  var form = document.querySelector("[data-form]");
  if (!form) return;

  var status = form.querySelector(".form-status");
  var button = form.querySelector("button[type='submit']");
  var isPlaceholder = form.action.indexOf("YOUR_FORM_ID") !== -1;

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (isPlaceholder) {
      status.textContent = "This form isn't connected yet. Please email arelizuniga.206@gmail.com instead.";
      return;
    }

    button.disabled = true;
    status.textContent = "Sending…";

    fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    })
      .then(function (response) {
        if (!response.ok) throw new Error("Request failed");
        form.reset();
        status.textContent = "Thanks, your message was sent.";
      })
      .catch(function () {
        status.textContent = "Something went wrong. Please try again or email me directly.";
      })
      .finally(function () {
        button.disabled = false;
      });
  });
})();
