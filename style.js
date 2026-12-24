/* Areli Zuniga portfolio: small progressive enhancements.
   The page works without this file. */
(function () {
  "use strict";

  // 1. Keep the copyright year current.
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  var timelineItems = document.querySelectorAll("#experience .timeline__item");
  if ("IntersectionObserver" in window) {
    var timelineObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle("is-in-view", entry.isIntersecting);
      });
    }, { threshold: 0.35 });

    timelineItems.forEach(function (item) {
      timelineObserver.observe(item);
    });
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
