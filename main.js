'use strict';

(() => {
  const site = document.querySelector('.site');
  const toggle = site.querySelector('.motion-toggle');
  const cards = site.querySelectorAll('.card');
  const sculpture = window.createStartSetSculpture(site.querySelector('.sculpture'));
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionKey = 'start-set:motion';
  let choice = null;

  try {
    const saved = localStorage.getItem(motionKey);
    if (saved === 'on' || saved === 'off') choice = saved;
  } catch {
    // The preference still works for the current visit without storage.
  }

  function updateMotion() {
    const enabled = choice === null ? !preference.matches : choice === 'on';
    site.dataset.motion = enabled ? 'on' : 'off';
    toggle.setAttribute('aria-checked', String(enabled));
    sculpture.setAnimate(enabled);
    if (!enabled) cards.forEach(resetCard);
  }

  function trackCard(event) {
    if (site.dataset.motion !== 'on' || event.pointerType === 'touch') return;
    const card = event.currentTarget;
    const { left, top, width, height } = card.getBoundingClientRect();
    const position = (offset, length) => Math.min(1, Math.max(0, offset / length));
    const x = position(event.clientX - left, width);
    const y = position(event.clientY - top, height);
    card.style.setProperty('--tilt-x', `${(.5 - y) * 18}deg`);
    card.style.setProperty('--tilt-y', `${(x - .5) * 22}deg`);
    card.style.setProperty('--light-x', `${x * 100}%`);
    card.style.setProperty('--light-y', `${y * 100}%`);
    card.dataset.tilt = 'on';
  }

  function resetCard(card) {
    delete card.dataset.tilt;
    card.style.removeProperty('--tilt-x');
    card.style.removeProperty('--tilt-y');
  }

  cards.forEach(card => {
    card.addEventListener('pointermove', trackCard);
    card.addEventListener('pointerleave', () => resetCard(card));
    card.addEventListener('pointercancel', () => resetCard(card));
  });

  toggle.addEventListener('click', () => {
    choice = site.dataset.motion === 'on' ? 'off' : 'on';
    try { localStorage.setItem(motionKey, choice); } catch { /* Optional storage. */ }
    updateMotion();
  });

  preference.addEventListener('change', updateMotion);
  updateMotion();
  toggle.hidden = false;
})();
