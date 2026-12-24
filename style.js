/* Areli Zuniga portfolio: small progressive enhancements.
   The page works without this file. */
(function () {
  "use strict";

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
    var photographyIndex = 0;
    var touchStartX = null;

    function showPhotograph(index) {
      photographyIndex = (index + photographySlides.length) % photographySlides.length;
      var activeSlide = photographySlides[photographyIndex];
      var viewport = photographyCarousel.querySelector(".photography-carousel__viewport");
      var centeredOffset = activeSlide.offsetLeft - (viewport.clientWidth - activeSlide.offsetWidth) / 2;
      var maximumOffset = Math.max(0, photographyTrack.scrollWidth - viewport.clientWidth);
      var clampedOffset = Math.min(Math.max(0, centeredOffset), maximumOffset);
      photographyTrack.style.transform = "translateX(-" + clampedOffset + "px)";
      photographyStatus.textContent = (photographyIndex + 1) + " / " + photographySlides.length;

      photographySlides.forEach(function (slide, slideIndex) {
        slide.setAttribute("aria-hidden", String(slideIndex !== photographyIndex));
      });
    }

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
      showPhotograph(photographyIndex);
    });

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
