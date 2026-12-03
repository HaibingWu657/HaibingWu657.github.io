(() => {
    document.querySelectorAll('[data-news-carousel]').forEach(panel => {
        const viewport = panel.querySelector('.news-viewport');
        const track = panel.querySelector('.news-track');
        const items = [...track.children];
        if (items.length < 2) return;

        const controls = panel.querySelector('.news-controls');
        const toggle = panel.querySelector('[data-news-toggle]');
        const announcement = panel.querySelector('[data-news-announcement]');
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const interval = Math.max(2000, Number(panel.dataset.newsInterval) || 2000);
        const transitionDuration = 600;
        const requestedVisibleRows = Math.max(1, Math.floor(Number(panel.dataset.newsVisibleRows) || 4));
        let userPaused = reducedMotion.matches;
        let hovered = false;
        let focused = false;
        let timer = null;
        let animation = null;
        let rowHeight = 48;
        let visibleCount = 1;

        function syncAccess(entering = false) {
            [...track.children].forEach((item, index) => {
                const visible = index < visibleCount + (entering ? 1 : 0);
                item.inert = !visible;
                if (visible) item.removeAttribute('aria-hidden');
                else item.setAttribute('aria-hidden', 'true');
                item.querySelectorAll('a').forEach(link => { link.tabIndex = visible ? 0 : -1; });
            });
        }

        function stopAnimation() {
            if (animation) {
                const current = animation;
                animation = null;
                current.cancel();
            }
            syncAccess();
        }

        function updatePlayback(delay = interval) {
            window.clearTimeout(timer);
            timer = null;
            toggle.textContent = userPaused ? 'Play' : 'Pause';
            toggle.setAttribute('aria-label', userPaused
                ? 'Play automatic news scrolling' : 'Pause automatic news scrolling');
            const shouldPlay = items.length > visibleCount
                && !userPaused && !hovered && !focused && !document.hidden;
            if (!shouldPlay) {
                if (animation) animation.pause();
                return;
            }
            if (animation) animation.play();
            else timer = window.setTimeout(advance, typeof delay === 'number' ? delay : interval);
        }

        function advance() {
            timer = null;
            const first = track.firstElementChild;
            syncAccess(true);
            if (reducedMotion.matches || typeof track.animate !== 'function') {
                track.appendChild(first);
                syncAccess();
                updatePlayback();
                return;
            }
            const current = track.animate([
                { transform: 'translateY(0)' },
                { transform: `translateY(-${rowHeight}px)` }
            ], { duration: transitionDuration, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
            animation = current;
            current.finished.then(() => {
                if (animation !== current) return;
                track.appendChild(first);
                animation = null;
                current.cancel();
                viewport.scrollTop = 0;
                syncAccess();
                updatePlayback(interval - transitionDuration);
            }).catch(() => {
                if (animation !== current) return;
                animation = null;
                syncAccess();
                updatePlayback();
            });
        }

        function manualStep(direction) {
            userPaused = true;
            window.clearTimeout(timer);
            stopAnimation();
            if (direction > 0) track.appendChild(track.firstElementChild);
            else track.prepend(track.lastElementChild);
            syncAccess();
            viewport.scrollTop = 0;
            const first = track.firstElementChild;
            announcement.textContent = `${first.querySelector('time').textContent.trim()}: ${first.querySelector('.news-content').textContent.trim()}`;
            updatePlayback();
        }

        function layout() {
            window.clearTimeout(timer);
            stopAnimation();
            items.forEach(item => { item.style.height = ''; });
            rowHeight = Math.max(48, ...items.map(item => item.offsetHeight));
            visibleCount = Math.min(requestedVisibleRows, items.length);
            controls.hidden = items.length <= visibleCount;
            items.forEach(item => { item.style.height = `${rowHeight}px`; });
            viewport.style.height = `${visibleCount * rowHeight}px`;
            viewport.scrollTop = 0;
            syncAccess();
            updatePlayback();
        }

        panel.querySelector('[data-news-prev]').addEventListener('click', () => manualStep(-1));
        panel.querySelector('[data-news-next]').addEventListener('click', () => manualStep(1));
        toggle.addEventListener('click', () => {
            userPaused = !userPaused;
            if (!userPaused) {
                // Explicit Play takes precedence over temporary reading pauses.
                hovered = false;
                focused = false;
            }
            updatePlayback();
        });
        viewport.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
                hovered = true;
                updatePlayback();
            }
        });
        viewport.addEventListener('pointerleave', event => {
            if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
                hovered = false;
                updatePlayback();
            }
        });
        viewport.addEventListener('focusin', () => {
            // A mouse click leaves focus behind even after the pointer leaves.
            // Keep the focus pause for keyboard users without latching mouse playback off.
            const active = document.activeElement;
            focused = Boolean(active && viewport.contains(active) && active.matches(':focus-visible'));
            updatePlayback();
        });
        viewport.addEventListener('focusout', event => {
            if (!viewport.contains(event.relatedTarget)) {
                focused = false;
                viewport.scrollTop = 0;
                updatePlayback();
            }
        });
        viewport.addEventListener('keydown', event => {
            if (event.target !== viewport) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                manualStep(event.key === 'ArrowDown' ? 1 : -1);
            }
        });
        document.addEventListener('visibilitychange', updatePlayback);
        window.addEventListener('resize', layout);
        reducedMotion.addEventListener('change', () => {
            if (reducedMotion.matches) { userPaused = true; stopAnimation(); }
            updatePlayback();
        });
        viewport.classList.add('is-enhanced');
        layout();
        if (document.fonts) document.fonts.ready.then(layout);
    });
})();
