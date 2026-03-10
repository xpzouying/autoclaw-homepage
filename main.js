/**
 * Scroll animations & page interactions
 */
(function () {
  'use strict';

  // --- IntersectionObserver: reveal sections on scroll ---
  const reveals = document.querySelectorAll('.reveal');
  const divider = document.querySelector('.ink-divider');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  reveals.forEach((el) => observer.observe(el));

  // --- Ink divider draw animation ---
  if (divider) {
    const dividerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('drawn');
            dividerObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    dividerObserver.observe(divider);
  }

  // --- Hide scroll hint after scrolling ---
  const scrollHint = document.querySelector('.scroll-hint');
  if (scrollHint) {
    let hidden = false;
    window.addEventListener('scroll', () => {
      if (!hidden && window.scrollY > 100) {
        scrollHint.style.opacity = '0';
        scrollHint.style.transition = 'opacity 0.5s ease';
        hidden = true;
      }
    }, { passive: true });
  }
})();
