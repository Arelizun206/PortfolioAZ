/* Areli Zuniga portfolio: small progressive enhancements.
   The page works without this file. */
(function () {
  "use strict";

  function enableCarouselNavigation(carousel, previous, next) {
    var touchStart = null;
    carousel.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        if (event.key === "ArrowLeft") previous();
        else next();
      }
    });
    carousel.addEventListener("touchstart", function (event) {
      touchStart = { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY };
    }, { passive: true });
    carousel.addEventListener("touchend", function (event) {
      if (!touchStart) return;
      var dx = event.changedTouches[0].clientX - touchStart.x;
      var dy = event.changedTouches[0].clientY - touchStart.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) previous();
        else next();
      }
      touchStart = null;
    }, { passive: true });
  }

  var sectionsToReveal = Array.from(document.querySelectorAll("main > .section"));
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && sectionsToReveal.length) {
    var sectionRevealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("section--revealed");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -8% 0px" });

    document.documentElement.classList.add("section-reveal-ready");
    sectionsToReveal.forEach(function (section) {
      section.classList.add("section--reveal");
      sectionRevealObserver.observe(section);
    });
  }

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
  var surpriseButtons = document.querySelectorAll("[data-style-surprise]");
  var stylePicker = document.querySelector("#style-picker");
  var styleOpenButtons = document.querySelectorAll("[data-style-open]");
  if (styleChoices.length && surpriseButtons.length && stylePicker && styleOpenButtons.length) {
    var styles = ["creative", "bold", "minimal"];

    function applyPortfolioStyle(style) {
      if (styles.indexOf(style) === -1) style = "original";
      if (style === "original") {
        delete document.documentElement.dataset.style;
      } else {
        document.documentElement.dataset.style = style;
      }

      document.querySelectorAll(".highlights .highlight").forEach(function (folder) {
        folder.open = style !== "creative";
      });

      styleChoices.forEach(function (choice) {
        choice.setAttribute("aria-pressed", String(choice.dataset.portfolioStyle === style));
      });
    }

    var styleTransitionTimer;

    function transitionPortfolioStyle(style) {
      var root = document.documentElement;
      var currentStyle = root.dataset.style || "original";
      if (style === currentStyle || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        applyPortfolioStyle(style);
        return;
      }

      if (typeof document.startViewTransition === "function") {
        document.startViewTransition(function () {
          applyPortfolioStyle(style);
        });
        return;
      }

      window.clearTimeout(styleTransitionTimer);
      root.classList.add("style-switching");
      applyPortfolioStyle(style);
      styleTransitionTimer = window.setTimeout(function () {
        root.classList.remove("style-switching");
      }, 500);
    }

    function choosePortfolioStyle(style) {
      transitionPortfolioStyle(style);
      try {
        localStorage.setItem("portfolio-style", style === "original" ? "" : style);
      } catch (error) {
        console.warn("Could not save the portfolio style preference.", error);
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
  }

  var highlights = document.querySelector(".highlights");
  if (highlights) {
    var highlightsTrack = highlights.querySelector(".highlights__track");
    var highlightsGrid = highlights.querySelector(".highlights__grid");
    if (highlightsTrack && highlightsGrid) {
      var highlightItems = Array.from(highlightsGrid.querySelectorAll(".highlight"));
      var folder = document.createElement("div");
      folder.className = "container highlights__folder";
      var folderTabs = document.createElement("div");
      folderTabs.className = "highlights__folder-tabs";
      folderTabs.setAttribute("role", "tablist");
      folderTabs.setAttribute("aria-label", "Key results");
      var folderPanel = document.createElement("div");
      folderPanel.className = "highlights__folder-panel";
      folderPanel.id = "highlight-folder-panel";
      folderPanel.setAttribute("role", "tabpanel");
      folderPanel.tabIndex = 0;
      var folderButtons = highlightItems.map(function (item, index) {
        var tab = document.createElement("button");
        tab.type = "button";
        tab.id = "highlight-folder-tab-" + index;
        tab.className = "highlights__folder-tab";
        tab.textContent = item.querySelector(".highlight__tab").textContent;
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-controls", folderPanel.id);
        tab.addEventListener("click", function () {
          selectHighlight(index);
        });
        folderTabs.append(tab);
        return tab;
      });

      function selectHighlight(index) {
        folder.dataset.active = String(index);
        folderButtons.forEach(function (tab, tabIndex) {
          var selected = tabIndex === index;
          tab.setAttribute("aria-selected", String(selected));
          tab.tabIndex = selected ? 0 : -1;
        });
        folderPanel.setAttribute("aria-labelledby", folderButtons[index].id);
        folderPanel.replaceChildren(highlightItems[index].querySelector(".highlight__content").cloneNode(true));
      }

      folderTabs.addEventListener("keydown", function (event) {
        var current = folderButtons.indexOf(document.activeElement);
        if (current === -1) return;
        var next = current;
        if (event.key === "ArrowRight") next = (current + 1) % folderButtons.length;
        else if (event.key === "ArrowLeft") next = (current - 1 + folderButtons.length) % folderButtons.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = folderButtons.length - 1;
        else return;
        event.preventDefault();
        selectHighlight(next);
        folderButtons[next].focus();
      });
      if (highlightItems.length) {
        folder.append(folderTabs, folderPanel);
        selectHighlight(0);
        highlights.insertBefore(folder, highlights.firstChild);
        highlights.classList.add("highlights--folder-tabs");
      }
      var highlightsCopy = highlightsGrid.cloneNode(true);
      highlightsCopy.classList.add("highlights__copy");
      highlightsCopy.setAttribute("aria-hidden", "true");
      highlightsTrack.append(highlightsCopy);
      highlights.classList.add("highlights--animated");
    }
  }

  var videoCarousel = document.querySelector("[data-video-carousel]");
  if (videoCarousel) {
    var videoSlides = Array.from(videoCarousel.querySelectorAll(".video-grid > li"));
    var videoControls = videoCarousel.querySelector("[data-video-controls]");
    var videoPrevious = videoCarousel.querySelector("[data-video-previous]");
    var videoNext = videoCarousel.querySelector("[data-video-next]");
    var videoStatus = videoCarousel.querySelector("[data-video-status]");
    if (videoSlides.length > 2 && videoControls && videoPrevious && videoNext && videoStatus) {
      var videoIndex = 0;

      function updateVideoCarousel() {
        videoControls.hidden = false;
        videoCarousel.setAttribute("role", "region");
        videoCarousel.setAttribute("aria-roledescription", "carousel");
        videoCarousel.setAttribute("aria-label", "Short-form videos");

        videoSlides.forEach(function (slide, index) {
          var link = slide.querySelector(".video-card");
          var position = index === videoIndex ? "current" :
            index === (videoIndex + videoSlides.length - 1) % videoSlides.length ? "previous" :
            index === (videoIndex + 1) % videoSlides.length ? "next" : "hidden";
          slide.dataset.videoPosition = position;
          if (position === "current") {
            slide.removeAttribute("aria-hidden");
            link.removeAttribute("tabindex");
          } else {
            slide.setAttribute("aria-hidden", "true");
            link.setAttribute("tabindex", "-1");
          }
        });
        videoStatus.textContent = (videoIndex + 1) + " / " + videoSlides.length;
      }

      function previousVideo() {
        var moveFocus = document.activeElement && videoSlides[videoIndex].contains(document.activeElement);
        videoIndex = (videoIndex + videoSlides.length - 1) % videoSlides.length;
        updateVideoCarousel();
        if (moveFocus) videoPrevious.focus();
      }
      function nextVideo() {
        var moveFocus = document.activeElement && videoSlides[videoIndex].contains(document.activeElement);
        videoIndex = (videoIndex + 1) % videoSlides.length;
        updateVideoCarousel();
        if (moveFocus) videoNext.focus();
      }
      videoPrevious.addEventListener("click", previousVideo);
      videoNext.addEventListener("click", nextVideo);
      enableCarouselNavigation(videoCarousel, previousVideo, nextVideo);
      videoSlides.forEach(function (slide, index) {
        slide.querySelector(".video-card").addEventListener("click", function (event) {
          if (document.documentElement.dataset.style === "bold" && index !== videoIndex) {
            event.preventDefault();
            videoIndex = index;
            updateVideoCarousel();
          }
        });
      });
      videoCarousel.classList.add("video-carousel--ready");
      updateVideoCarousel();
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
        var stories = dialogGallery.querySelector("[data-stories-carousel]");
        if (stories) {
          var storySlides = Array.from(stories.querySelectorAll(".case-dialog__stories-grid > figure"));
          var storyControls = stories.querySelector("[data-stories-controls]");
          var storyStatus = stories.querySelector("[data-stories-status]");
          var storyIndex = 0;

          function showStory(index) {
            storyIndex = (index + storySlides.length) % storySlides.length;
            storySlides.forEach(function (slide, i) {
              slide.dataset.storyPosition = i === storyIndex ? "current" :
                i === (storyIndex + storySlides.length - 1) % storySlides.length ? "previous" :
                i === (storyIndex + 1) % storySlides.length ? "next" : "hidden";
              if (i === storyIndex) slide.removeAttribute("aria-hidden");
              else slide.setAttribute("aria-hidden", "true");
            });
            storyStatus.textContent = (storyIndex + 1) + " / " + storySlides.length;
          }

          function previousStory() { showStory(storyIndex - 1); }
          function nextStory() { showStory(storyIndex + 1); }
          stories.querySelector("[data-stories-previous]").addEventListener("click", previousStory);
          stories.querySelector("[data-stories-next]").addEventListener("click", nextStory);
          enableCarouselNavigation(stories, previousStory, nextStory);
          stories.setAttribute("role", "region");
          stories.setAttribute("aria-roledescription", "carousel");
          stories.setAttribute("aria-label", "Campus dining stories");
          stories.classList.add("case-dialog__stories-carousel--ready");
          storyControls.hidden = false;
          showStory(0);
        }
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
    var photographyLightbox = document.querySelector("[data-photography-lightbox]");
    var photographyLightboxImage = photographyLightbox && photographyLightbox.querySelector("[data-photography-lightbox-image]");
    var photographyIndex = 0;
    var photographyWrapping = false;
    var touchStartX = null;

    var firstClone = photographySlides[0].cloneNode(true);
    var lastClone = photographySlides[photographySlides.length - 1].cloneNode(true);
    firstClone.classList.add("photography-slide--clone");
    lastClone.classList.add("photography-slide--clone");
    firstClone.setAttribute("aria-hidden", "true");
    lastClone.setAttribute("aria-hidden", "true");
    photographyTrack.prepend(lastClone);
    photographyTrack.append(firstClone);

    function updatePhotographyAccessibility() {
      var collage = document.documentElement.dataset.style === "bold";
      photographySlides.forEach(function (slide, slideIndex) {
        slide.setAttribute("aria-hidden", String(!collage && slideIndex !== photographyIndex));
        if (collage) {
          slide.setAttribute("role", "button");
          slide.setAttribute("tabindex", "0");
        } else {
          slide.removeAttribute("role");
          slide.removeAttribute("tabindex");
        }
      });
      if (collage) {
        photographyViewport.setAttribute("tabindex", "0");
        photographyViewport.setAttribute("aria-label", "Scrollable photography collage");
      } else {
        photographyViewport.removeAttribute("tabindex");
        photographyViewport.removeAttribute("aria-label");
      }
      if (!collage && photographyLightbox && photographyLightbox.open) photographyLightbox.close();
    }

    function openPhotographyLightbox(slide) {
      if (document.documentElement.dataset.style !== "bold" || !photographyLightbox || !photographyLightboxImage) return;
      var image = slide.querySelector("img");
      photographyLightboxImage.src = image.currentSrc || image.src;
      photographyLightboxImage.alt = image.alt;
      photographyLightbox.showModal();
    }

    if (photographyLightbox) {
      photographyLightbox.querySelector(".photography-lightbox__close").addEventListener("click", function () {
        photographyLightbox.close();
      });
      photographyLightbox.addEventListener("click", function (event) {
        if (event.target === photographyLightbox) photographyLightbox.close();
      });
    }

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

      updatePhotographyAccessibility();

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

    photographyTrack.addEventListener("click", function (event) {
      if (document.documentElement.dataset.style !== "bold") return;
      var slide = event.target.closest(".photography-slide");
      if (slide && !slide.classList.contains("photography-slide--clone")) openPhotographyLightbox(slide);
    });

    photographyTrack.addEventListener("keydown", function (event) {
      if (document.documentElement.dataset.style !== "bold" || (event.key !== "Enter" && event.key !== " ")) return;
      var slide = event.target.closest(".photography-slide");
      if (!slide || slide.classList.contains("photography-slide--clone")) return;
      event.preventDefault();
      openPhotographyLightbox(slide);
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
        updatePhotographyAccessibility();
      });
    });

    centerPhotograph(photographySlides[0], true);
    showPhotograph(0);

    var magazine = document.querySelector("[data-magazine]");
    if (magazine) {
      var magazineSpread = magazine.querySelector("[data-magazine-spread]");
      var magazineBook = magazine.querySelector(".magazine__book");
      var magazinePrevious = magazine.querySelector("[data-magazine-previous]");
      var magazineNext = magazine.querySelector("[data-magazine-next]");
      var magazineStatus = magazine.querySelector("[data-magazine-status]");
      var magazineIndex = 0;
      var magazineLast = Math.floor(photographySlides.length / 2) + 1;
      var magazineTouch = null;
      // Add a title and story here using the photograph's src as the key.
      var photoStories = {};

      function makeMagazinePage(kind) {
        var page = document.createElement("div");
        page.className = "magazine__page magazine__page--" + kind;
        return page;
      }

      function makePhotoPage(index) {
        var page = document.createElement("figure");
        page.className = "magazine__page magazine__page--photo magazine__page--layout-" + (index % 11) + " magazine__page--palette-" + (Math.floor(index / 11) % 3);
        var sourceImage = photographySlides[index].querySelector("img");
        var story = photoStories[sourceImage.getAttribute("src")];
        if (story && story.text) page.classList.add("magazine__page--has-story");
        var image = sourceImage.cloneNode(true);
        image.alt = sourceImage.alt;
        function updateImageFit() {
          image.classList.toggle("magazine__image--landscape", image.naturalWidth > image.naturalHeight && image.naturalHeight > 0);
        }
        image.addEventListener("load", updateImageFit);
        if (image.complete) updateImageFit();
        var header = document.createElement("div");
        header.className = "magazine__page-header";
        var label = document.createElement("span");
        label.textContent = "Areli Zuniga / Photography";
        var number = document.createElement("span");
        number.textContent = String(index + 1).padStart(2, "0");
        header.append(label, number);
        var heading = document.createElement("p");
        heading.className = "magazine__page-heading";
        heading.textContent = story && story.title ? story.title : "Photograph " + String(index + 1).padStart(2, "0");
        var frame = document.createElement("div");
        frame.className = "magazine__frame";
        frame.append(image);
        var caption = document.createElement("figcaption");
        caption.textContent = "A visual journal  /  " + String(index + 1).padStart(2, "0");
        page.append(header, heading, frame);
        if (story && story.text) {
          var storyText = document.createElement("p");
          storyText.className = "magazine__story";
          storyText.tabIndex = 0;
          storyText.textContent = story.text;
          page.append(storyText);
        }
        page.append(caption);
        return page;
      }

      function showMagazineCover() {
        var page = makeMagazinePage("cover");
        var image = photographySlides[0].querySelector("img").cloneNode(true);
        image.alt = "";
        var title = document.createElement("strong");
        title.textContent = "Photography";
        var byline = document.createElement("span");
        byline.className = "magazine__cover-byline";
        byline.textContent = "A visual journal by Areli Zuniga";
        var issue = document.createElement("span");
        issue.className = "magazine__cover-issue";
        issue.textContent = "Selected photographs";
        page.append(image, title, byline, issue);
        return page;
      }

      function showMagazine(index, direction) {
        var pageCount = magazineLast + 1;
        index = (index + pageCount) % pageCount;
        var turning = magazineBook.querySelector(".magazine__turning");
        if (turning) turning.remove();
        if (index !== magazineIndex && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          var forward = direction > 0;
          var singlePage = magazineSpread.children.length === 1;
          var oldPage = magazineSpread.children[singlePage ? 0 : forward ? 1 : 0].cloneNode(true);
          oldPage.classList.add("magazine__turning", forward ? "magazine__turning--next" : "magazine__turning--previous");
          oldPage.setAttribute("aria-hidden", "true");
          oldPage.style.width = "50%";
          oldPage.style.left = singlePage ? "25%" : forward ? "50%" : "0";
          oldPage.addEventListener("animationend", function () { oldPage.remove(); }, { once: true });
          magazineBook.append(oldPage);
        }
        magazineIndex = index;
        magazineBook.classList.toggle("magazine__book--single", index === 0 || index === magazineLast);
        if (index === 0) {
          magazineSpread.replaceChildren(showMagazineCover());
          magazineStatus.textContent = "Cover";
        } else if (index === magazineLast) {
          magazineSpread.replaceChildren(makePhotoPage(photographySlides.length - 1));
          magazineStatus.textContent = "Photo " + photographySlides.length + " / " + photographySlides.length;
        } else {
          var first = (index - 1) * 2;
          magazineSpread.replaceChildren(makePhotoPage(first), makePhotoPage(first + 1));
          magazineStatus.textContent = "Photos " + (first + 1) + "–" + (first + 2) + " / " + photographySlides.length;
        }
      }

      magazinePrevious.addEventListener("click", function () { showMagazine(magazineIndex - 1, -1); });
      magazineNext.addEventListener("click", function () { showMagazine(magazineIndex + 1, 1); });
      magazine.addEventListener("keydown", function (event) {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          var direction = event.key === "ArrowLeft" ? -1 : 1;
          showMagazine(magazineIndex + direction, direction);
        }
      });
      magazine.addEventListener("touchstart", function (event) {
        magazineTouch = { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY };
      }, { passive: true });
      magazine.addEventListener("touchend", function (event) {
        if (!magazineTouch) return;
        var dx = event.changedTouches[0].clientX - magazineTouch.x;
        var dy = event.changedTouches[0].clientY - magazineTouch.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          var direction = dx < 0 ? 1 : -1;
          showMagazine(magazineIndex + direction, direction);
        }
        magazineTouch = null;
      }, { passive: true });
      showMagazine(0);
      magazine.hidden = false;
      photographyCarousel.classList.add("photography-carousel--magazine-ready");
    }
  }

  // 2. Contact form: send with fetch and show a status message.
  var form = document.querySelector("[data-form]");
  if (!form) return;

  var status = form.querySelector(".form-status");
  var button = form.querySelector("button[type='submit']");

  form.addEventListener("submit", function (event) {
    event.preventDefault();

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
