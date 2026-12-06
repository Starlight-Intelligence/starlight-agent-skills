/* Verified Engineering Methods · static views layer
   Small, dependency-free behaviour: sticky header state, mobile nav sheet,
   and the two-step waitlist affordance. Nothing is sent anywhere. */

(() => {
  "use strict";

  /* Sticky header border once the page moves */
  const header = document.querySelector("[data-header]");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Mobile nav sheet */
  const sheet = document.querySelector("[data-nav-sheet]");
  const toggle = document.querySelector("[data-nav-toggle]");
  const closeBtn = sheet ? sheet.querySelector("[data-nav-close]") : null;
  let lastFocused = null;

  const isOpen = () => Boolean(sheet && sheet.classList.contains("is-open"));

  const openNav = () => {
    if (!sheet || !toggle) return;
    lastFocused = document.activeElement;
    sheet.inert = false;
    sheet.setAttribute("aria-hidden", "false");
    sheet.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("nav-open");
    if (closeBtn) closeBtn.focus();
  };

  const closeNav = (restoreFocus = true) => {
    if (!sheet || !toggle) return;
    sheet.classList.remove("is-open");
    sheet.inert = true;
    sheet.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("nav-open");
    if (restoreFocus) {
      const target = lastFocused && lastFocused.isConnected ? lastFocused : toggle;
      target.focus();
    }
  };

  if (sheet && toggle) {
    toggle.addEventListener("click", () => (isOpen() ? closeNav() : openNav()));
    if (closeBtn) closeBtn.addEventListener("click", () => closeNav());

    sheet.querySelectorAll("a[href]").forEach((link) => {
      link.addEventListener("click", () => closeNav(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen()) {
        event.preventDefault();
        closeNav();
        return;
      }
      if (event.key !== "Tab" || !isOpen()) return;
      const focusable = Array.from(
        sheet.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* Waitlist: email first, three optional questions after */
  document.querySelectorAll("[data-waitlist]").forEach((wrap) => {
    const form = wrap.querySelector("[data-waitlist-form]");
    const status = wrap.querySelector("[data-status]");
    const step2 = wrap.querySelector("[data-step2]");
    const step2Form = wrap.querySelector("[data-step2-form]");
    const skip = wrap.querySelector("[data-skip]");
    const done = wrap.querySelector("[data-step2-done]");
    if (!form) return;

    const setStatus = (message) => {
      if (status) status.textContent = message;
    };

    const openStep2 = () => {
      if (!step2) return;
      step2.hidden = false;
      const heading = step2.querySelector("[data-step2-heading]");
      if (heading) heading.focus({ preventScroll: true });
    };

    const finish = (message) => {
      if (step2Form) step2Form.hidden = true;
      if (done) {
        done.hidden = false;
        done.textContent = message;
        done.setAttribute("role", "status");
        done.setAttribute("aria-live", "polite");
      } else {
        setStatus(message);
      }
      if (skip) skip.hidden = true;
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const email = String(data.get("email") || "").trim();
      const submit = form.querySelector('button[type="submit"]');
      if (submit) {
        submit.disabled = true;
        submit.textContent = "Seat requested";
      }
      setStatus(
        "Preview only. In production, " +
          (email || "this address") +
          " would join the founding cohort list here. Nothing left this page."
      );
      openStep2();
    });

    if (step2Form) {
      step2Form.addEventListener("submit", (event) => {
        event.preventDefault();
        finish(
          "Preview only. Nothing was sent. Answers like these become the evidence for the launch price once the waitlist endpoint is connected."
        );
      });
    }

    if (skip) {
      skip.addEventListener("click", () => {
        finish("Preview only. Nothing was sent. The seat request stays as a design prototype.");
      });
    }
  });
})();
