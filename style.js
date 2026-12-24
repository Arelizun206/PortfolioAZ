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

  var photographyTrack = document.querySelector(".photography-carousel__track");
  if (photographyTrack) {
    var photographySlides = Array.from(photographyTrack.children);
    var photographyStatus = document.querySelector(".photography-carousel__status");
    var previousPhoto = document.querySelector("[data-photography-previous]");
    var nextPhoto = document.querySelector("[data-photography-next]");
    var updatePending = false;

    function updatePhotographyControls() {
      if (updatePending) return;
      updatePending = true;
      window.requestAnimationFrame(function () {
        updatePending = false;
        var firstSlide = photographySlides[0];
        var gap = parseFloat(window.getComputedStyle(photographyTrack).columnGap) || 0;
        var index = Math.round(photographyTrack.scrollLeft / (firstSlide.offsetWidth + gap));
        index = Math.max(0, Math.min(index, photographySlides.length - 1));
        photographyStatus.textContent = (index + 1) + " of " + photographySlides.length;
        previousPhoto.disabled = photographyTrack.scrollLeft <= 1;
        nextPhoto.disabled = photographyTrack.scrollLeft >= photographyTrack.scrollWidth - photographyTrack.clientWidth - 1;
      });
    }

    function movePhotography(direction) {
      var firstSlide = photographySlides[0];
      var gap = parseFloat(window.getComputedStyle(photographyTrack).columnGap) || 0;
      var behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      photographyTrack.scrollBy({ left: direction * (firstSlide.offsetWidth + gap), behavior: behavior });
    }

    previousPhoto.addEventListener("click", function () {
      movePhotography(-1);
    });
    nextPhoto.addEventListener("click", function () {
      movePhotography(1);
    });
    photographyTrack.addEventListener("scroll", updatePhotographyControls, { passive: true });
    window.addEventListener("resize", updatePhotographyControls);
    updatePhotographyControls();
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
