/* OmniConverter 2.0 — Accessible Proportional Image Lightbox (Zero Dependencies) */
(function () {
  if (window.__oc2LightboxInit) return;
  window.__oc2LightboxInit = true;

  let backdrop = null;
  let modalImg = null;
  let closeBtn = null;
  let lastTrigger = null;
  let prevOverflow = '';

  function ensureModal() {
    if (backdrop) return;
    backdrop = document.createElement('div');
    backdrop.id = 'oc2LightboxBackdrop';
    backdrop.className = 'oc2-lightbox-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Full size image viewer');
    backdrop.hidden = true;

    closeBtn = document.createElement('button');
    closeBtn.id = 'oc2LightboxClose';
    closeBtn.type = 'button';
    closeBtn.className = 'oc2-lightbox-close';
    closeBtn.setAttribute('aria-label', 'Close full image');
    closeBtn.innerHTML = '&times;';

    modalImg = document.createElement('img');
    modalImg.id = 'oc2LightboxImg';
    modalImg.className = 'oc2-lightbox-img';
    modalImg.alt = '';

    backdrop.appendChild(closeBtn);
    backdrop.appendChild(modalImg);
    document.body.appendChild(backdrop);

    closeBtn.addEventListener('click', closeLightbox);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && backdrop && !backdrop.hidden) closeLightbox();
    });
  }

  function openLightbox(imgEl) {
    ensureModal();
    lastTrigger = imgEl;
    modalImg.src = imgEl.currentSrc || imgEl.src;
    modalImg.alt = imgEl.alt || 'Article image';
    prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    backdrop.hidden = false;
    closeBtn.focus();
  }

  function closeLightbox() {
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    document.body.style.overflow = prevOverflow;
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }

  document.addEventListener('click', function (e) {
    const img = e.target.closest('img[data-oc2-lightbox="true"]');
    if (!img) return;
    e.preventDefault();
    openLightbox(img);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const img = e.target.closest('img[data-oc2-lightbox="true"]');
    if (!img) return;
    e.preventDefault();
    openLightbox(img);
  });
})();
