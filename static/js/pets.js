/* ─── Ghibli-style animated pets ─────────────────
   Spawns a cat or dog every 15-40 seconds that
   walks across the viewport, then removes it.
   Never more than 2 active at once. Respects
   prefers-reduced-motion.
   ────────────────────────────────────────────── */

(function () {
    // Bail if user prefers reduced motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const layer = document.getElementById('pet-layer');
    if (!layer) return;

    const TEMPLATES = ['pet-tabby', 'pet-black-cat', 'pet-shiba'];
    const MAX_ACTIVE = 2;
    let active = 0;

    function spawn() {
        if (active >= MAX_ACTIVE) return scheduleNext();

        const templateId = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
        const tpl = document.getElementById(templateId);
        if (!tpl) return;

        const clone = tpl.content.firstElementChild.cloneNode(true);
        const direction = Math.random() > 0.5 ? 'walking-right' : 'walking-left';
        clone.classList.add(direction);

        // Random walking speed: 18-32 seconds to cross the screen
        const duration = 18 + Math.random() * 14;
        clone.style.setProperty('--walk-duration', duration + 's');

        // Random vertical position in the bottom band
        const bottomOffset = 8 + Math.random() * 60;
        clone.style.bottom = bottomOffset + 'px';

        // Random size: 50-80px wide
        const width = 50 + Math.random() * 30;
        clone.style.width = width + 'px';
        clone.style.height = (width * 0.7) + 'px';

        layer.appendChild(clone);
        active++;

        // Fade in
        requestAnimationFrame(() => clone.classList.add('visible'));

        // Remove when animation completes
        setTimeout(() => {
            clone.classList.remove('visible');
            setTimeout(() => {
                if (clone.parentNode) clone.parentNode.removeChild(clone);
                active--;
            }, 700);
        }, duration * 1000);

        scheduleNext();
    }

    function scheduleNext() {
        // Next pet in 12-35 seconds
        const delay = 12000 + Math.random() * 23000;
        setTimeout(spawn, delay);
    }

    // First pet appears 5-10 seconds after page load (let the user settle in)
    setTimeout(spawn, 5000 + Math.random() * 5000);
})();
