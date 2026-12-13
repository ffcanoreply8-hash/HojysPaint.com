"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const header = $("#siteHeader");
const menu = $("#menuButton");
const nav = $("#mainNavigation");
const backTop = $("#backToTop");
const pageProgress = $("#pageProgress");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function closeMenu() {
  if (!menu || !nav) return;
  menu.classList.remove("active");
  nav.classList.remove("open");
  document.body.classList.remove("menu-open");
  menu.setAttribute("aria-expanded", "false");
}

if (menu && nav) {
  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.classList.toggle("active", open);
    document.body.classList.toggle("menu-open", open);
    menu.setAttribute("aria-expanded", String(open));
  });
  $$("a", nav).forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("click", event => {
    if (nav.classList.contains("open") && !nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 920) closeMenu();
  });
}

let scrollPending = false;
function onScroll() {
  const y = window.scrollY;
  if (header) header.classList.toggle("scrolled", y > 20);
  if (backTop) backTop.classList.toggle("visible", y > 650);
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  if (pageProgress) pageProgress.style.width = `${scrollable > 0 ? Math.min(100, Math.max(0, y / scrollable * 100)) : 0}%`;
  let current = "home";
  $$("main section[id]").forEach(section => {
    if (section.getBoundingClientRect().top <= 165) current = section.id;
  });
  if (nav) $$("a[href^='#']", nav).forEach(link => {
    link.classList.toggle("active", link.hash === `#${current}`);
  });
  scrollPending = false;
}
window.addEventListener("scroll", () => {
  if (!scrollPending) {
    scrollPending = true;
    window.requestAnimationFrame(onScroll);
  }
}, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();
if (backTop) backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }));

const reveals = $$(".reveal");
if (reduced || !("IntersectionObserver" in window)) {
  reveals.forEach(element => element.classList.add("visible"));
} else {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -20px 0px" });
  reveals.forEach(element => observer.observe(element));
}

$$(".faq-item button").forEach(button => {
  button.addEventListener("click", () => {
    const item = button.closest(".faq-item");
    const shouldOpen = !item.classList.contains("open");
    $$(".faq-item").forEach(other => {
      other.classList.remove("open");
      const trigger = $("button", other);
      const answer = $(".faq-answer", other);
      if (trigger) trigger.setAttribute("aria-expanded", "false");
      if (answer) answer.inert = true;
    });
    item.classList.toggle("open", shouldOpen);
    button.setAttribute("aria-expanded", String(shouldOpen));
    const answer = $(".faq-answer", item);
    if (answer) answer.inert = !shouldOpen;
  });
});

const lightbox = $("#projectLightbox");
const lightboxImage = $("#lightboxImage");
const lightboxTitle = $("#lightboxTitle");
function closeLightbox() {
  if (lightbox && lightbox.open) lightbox.close();
}
if (lightbox && lightboxImage && lightboxTitle && typeof lightbox.showModal === "function") {
  $$(".project, .work-photo-preview").forEach(project => {
    project.addEventListener("click", () => {
      const image = $("img", project);
      if (!image) return;
      lightboxImage.src = image.currentSrc || image.src;
      lightboxImage.alt = image.alt;
      lightboxTitle.textContent = project.dataset.title || "Gallery preview";
      lightbox.showModal();
      document.body.classList.add("modal-open");
    });
  });
  const closeButton = $(".lightbox-close", lightbox);
  if (closeButton) closeButton.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", event => {
    if (event.target === lightbox) closeLightbox();
  });
  lightbox.addEventListener("close", () => document.body.classList.remove("modal-open"));
}

const serviceSelect = $("#serviceType");
if (serviceSelect) {
  $$('[data-service]').forEach(link => {
    link.addEventListener("click", () => {
      const value = link.dataset.service;
      if ($$("option", serviceSelect).some(option => option.value === value)) {
        serviceSelect.value = value;
        serviceSelect.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  });
}

const tiltCard = $("[data-tilt]");
if (tiltCard && !reduced && window.matchMedia("(pointer: fine)").matches) {
  tiltCard.addEventListener("pointermove", event => {
    const rect = tiltCard.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    tiltCard.style.transform = `perspective(1100px) rotateY(${x * 4}deg) rotateX(${-y * 4}deg)`;
  });
  tiltCard.addEventListener("pointerleave", () => { tiltCard.style.transform = ""; });
}

const quoteForm = $("#quoteForm");
const formStatus = $("#formStatus");
let quoteSecurityWidget = null;

window.hojyRenderQuoteSecurity = function () {
  const security = document.getElementById("quote-security");
  if (!security || !window.turnstile || quoteSecurityWidget !== null) return;
  try {
    quoteSecurityWidget = window.turnstile.render(security, {
      sitekey: security.dataset.sitekey,
      action: "submit_quote",
      theme: "light",
      size: security.clientWidth < 300 ? "compact" : "flexible",
      "refresh-expired": "auto",
      "refresh-timeout": "auto",
      retry: "auto"
    });
  } catch (_) {
    // If the verification widget cannot load, keep the contact alternatives available.
  }
};

if (quoteForm && formStatus) {
  const resetSecurity = () => {
    if (quoteSecurityWidget !== null && window.turnstile) {
      try { window.turnstile.reset(quoteSecurityWidget); } catch (_) {}
    }
  };

  quoteForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!quoteForm.reportValidity()) return;
    const submitButton = $('button[type="submit"]', quoteForm);
    if (submitButton?.disabled) return;
    const formData = new FormData(quoteForm);
    if (formData.get("_honey")) return;
    formStatus.className = "form-status";
    const token = formData.get("cf-turnstile-response");
    if (typeof token !== "string" || !token.trim()) {
      formStatus.classList.add("error");
      formStatus.textContent = "Please complete the security verification before submitting. If it does not load, call or email us directly.";
      return;
    }
    if (submitButton) { submitButton.disabled = true; submitButton.setAttribute("aria-busy", "true"); }
    formStatus.textContent = "Saving your quote request…";
    try {
      const response = await fetch(quoteForm.action, {
        method: "POST",
        body: formData,
        headers: { "Accept": "application/json" }
      });
      let result = {};
      try { result = await response.json(); } catch (_) {}
      if (!response.ok || result.success !== true) {
        const safeErrors = [
          "Please check all required fields.",
          "Please complete the security verification.",
          "Security verification failed.",
          "Please upload a JPG, PNG or WebP under 5 MB.",
          "Invalid image.",
          "Photo upload failed.",
          "Request too large."
        ];
        const message = safeErrors.includes(result.error) ? result.error : "We couldn’t save your request. Please contact us at hojysfourseasoncare@gmail.com or 403-383-5452.";
        formStatus.classList.add("error");
        formStatus.textContent = message;
        return;
      }

      // The database has confirmed the request. Send the existing email notification separately.
      formStatus.textContent = "Request saved. Sending email notification…";
      formData.delete("cf-turnstile-response");
      formData.set("quote_request_id", result.request_id || "");
      let emailConfirmed = false;
      try {
        const notification = await fetch(quoteForm.dataset.emailAction, {
          method: "POST",
          body: formData,
          headers: { "Accept": "application/json" },
          signal: AbortSignal.timeout(20000)
        });
        let emailResult = {};
        try { emailResult = await notification.json(); } catch (_) {}
        emailConfirmed = notification.ok && (emailResult.success === true || emailResult.success === "true");
      } catch (_) {}
      formStatus.classList.add("success");
      formStatus.textContent = emailConfirmed
        ? "Your request was submitted. Thank you! We’ll contact you using the information provided."
        : "Your request was saved successfully. Thank you! We’ll review it and contact you; there is no need to resubmit.";
      quoteForm.reset();
    } catch (_) {
      formStatus.classList.add("error");
      formStatus.textContent = "We couldn’t confirm your request was saved. Please contact us at hojysfourseasoncare@gmail.com or 403-383-5452 before submitting again.";
    } finally {
      resetSecurity();
      if (submitButton) { submitButton.disabled = false; submitButton.removeAttribute("aria-busy"); }
    }
  });
}

const currentYear = $("#currentYear");
if (currentYear) currentYear.textContent = String(new Date().getFullYear());
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeMenu();
});


// Completed project photo carousel; touch and keyboard scrolling remain native.
(() => {
  const carousel = document.querySelector(".work-carousel");
  if (!carousel) return;
  const track = carousel.querySelector(".work-photo-track");
  const prev = carousel.querySelector("[data-work-prev]");
  const next = carousel.querySelector("[data-work-next]");
  if (!track || !prev || !next) return;
  function syncControls() {
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max - 2;
  }
  function move(direction) {
    const first = track.querySelector(".work-photo-slot");
    if (!first) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const distance = first.getBoundingClientRect().width + gap;
    track.scrollBy({
      left: direction * distance,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  }
  prev.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  track.addEventListener("scroll", syncControls, { passive:true });
  window.addEventListener("resize", syncControls);
  if ("ResizeObserver" in window) new ResizeObserver(syncControls).observe(track);
  syncControls();
})();
