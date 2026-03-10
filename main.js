/**
 * Minimal UI interactions for single-page layout.
 */
(function () {
  'use strict';

  // Fade in UI elements on load
  document.querySelectorAll('.brand, .nav-links, .contact').forEach((el) => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 1.2s ease';
  });

  window.addEventListener('load', () => {
    requestAnimationFrame(() => {
      document.querySelectorAll('.brand, .nav-links, .contact').forEach((el) => {
        el.style.opacity = '1';
      });
    });
  });
})();
