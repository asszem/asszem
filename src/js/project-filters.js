{
  const filtersByLanguage = new Map();

  function selectedFilters() {
    const language = document.documentElement.lang;
    if (!filtersByLanguage.has(language)) {
      filtersByLanguage.set(language, { category: new Set(), status: new Set() });
    }
    return filtersByLanguage.get(language);
  }

  function updateFilters() {
    const selected = selectedFilters();
    const activeFilters = Object.entries(selected).filter(([, values]) => values.size > 0);
    for (const button of document.querySelectorAll('button[data-project-filter]')) {
      button.setAttribute('aria-pressed', selected[button.dataset.projectFilter].has(button.value));
    }
    for (const card of document.querySelectorAll('.project-grid > .project-card')) {
      const matches = activeFilters.every(([field, values]) => values.has(card.dataset[field]));
      const emphasized = activeFilters.length > 0 && matches;
      const newlyEmphasized = emphasized && !card.classList.contains('is-filter-match');
      card.classList.toggle('is-filtered-out', !matches);
      card.classList.toggle('is-filter-match', emphasized);
      if (newlyEmphasized) wiggleProjectCard(card);
    }
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-project-filter]');
    if (!button) return;
    const values = selectedFilters()[button.dataset.projectFilter];
    if (values.has(button.value)) values.delete(button.value);
    else values.add(button.value);
    updateFilters();
  });

  document.addEventListener('portfolio:languagechange', updateFilters);
}
