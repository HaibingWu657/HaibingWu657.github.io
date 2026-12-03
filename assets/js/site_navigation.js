(function () {
    'use strict';

    const navigation = document.querySelector('[data-site-navigation]');
    if (!navigation) return;

    const toggle = navigation.querySelector('.nav-menu-toggle');
    const links = Array.from(navigation.querySelectorAll('.nav-link'));
    const compact = window.matchMedia('(max-width: 850px)');
    let requestSectionUpdate = function () {};

    function setMenuOpen(open) {
        navigation.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        if (!open) requestSectionUpdate();
    }

    toggle.addEventListener('click', function () {
        setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    links.forEach(function (link) {
        link.addEventListener('click', function () { setMenuOpen(false); });
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
            setMenuOpen(false);
            toggle.focus();
        }
    });

    document.addEventListener('click', function (event) {
        if (!navigation.contains(event.target)) setMenuOpen(false);
    });

    compact.addEventListener('change', function () { setMenuOpen(false); });
    navigation.classList.add('navigation-ready');

    if (document.body.dataset.page !== 'home') return;

    const sections = links.map(function (link) {
        return { link: link, target: document.getElementById(link.dataset.navigationSection) };
    }).filter(function (section) { return section.target; });
    if (!sections.length) return;

    let pending = false;
    function updateCurrentSection() {
        pending = false;
        if (navigation.classList.contains('is-open')) return;

        const offset = navigation.getBoundingClientRect().height + 32;
        let current = sections[0];
        sections.forEach(function (section) {
            if (section.target.getBoundingClientRect().top <= offset) current = section;
        });
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
            current = sections[sections.length - 1];
        }

        links.forEach(function (link) {
            const active = link === current.link;
            link.parentElement.classList.toggle('active', active);
            if (active) {
                link.setAttribute('aria-current', current === sections[0] ? 'page' : 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    function scheduleUpdate() {
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(updateCurrentSection);
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('hashchange', scheduleUpdate);
    if (document.fonts) document.fonts.ready.then(scheduleUpdate);
    requestSectionUpdate = scheduleUpdate;
    scheduleUpdate();
}());
