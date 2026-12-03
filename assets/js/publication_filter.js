(() => {
    const browser = document.querySelector('[data-publication-browser]');
    if (!browser) return;

    const filters = browser.querySelector('.publication-filters');
    const buttons = [...filters.querySelectorAll('[data-publication-filter]')];
    const items = [...browser.querySelectorAll('.publication-item')];
    const years = [...browser.querySelectorAll('.publication-year-group')];
    const yearLinks = [...browser.querySelectorAll('.publication-years a')];
    const status = browser.querySelector('[data-publication-status]');

    function showPublications(view) {
        const selectedOnly = view === 'selected';
        items.forEach(item => {
            item.hidden = selectedOnly && item.dataset.selected !== 'true';
        });
        years.forEach(year => {
            const hasVisibleItems = [...year.querySelectorAll('.publication-item')]
                .some(item => !item.hidden);
            year.hidden = !hasVisibleItems;
            const heading = year.querySelector('.publication-year');
            const link = yearLinks.find(link => link.getAttribute('href') === `#${heading.id}`);
            if (link) link.hidden = !hasVisibleItems;
        });
        buttons.forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.publicationFilter === view));
        });
        const visibleCount = items.filter(item => !item.hidden).length;
        status.textContent = selectedOnly
            ? `Showing ${visibleCount} selected publications.`
            : `Showing all ${visibleCount} publications.`;
    }

    buttons.forEach(button => {
        button.addEventListener('click', () => showPublications(button.dataset.publicationFilter));
    });
    filters.hidden = false;
})();
