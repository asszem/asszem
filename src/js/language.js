const hungarian = document.querySelector('#hungarian-page');
const description = document.querySelector('meta[name="description"]');
const languageKey = 'portfolio-language';
let translations = {
  en: {
    title: document.title,
    description: description.content,
    nodes: [...document.querySelectorAll('body > .skip-link, body > main, body > .site-header')],
  },
  hu: {
    title: hungarian.dataset.title,
    description: hungarian.dataset.description,
    nodes: [...hungarian.content.cloneNode(true).children],
  },
};

function showPortfolioPage(page) {
  const language = document.documentElement.lang;
  const next = page[language];
  translations[language].nodes.forEach((node, index) => {
    node.replaceWith(next.nodes[index]);
  });
  translations = page;
  document.title = next.title;
  description.content = next.description;
  document.dispatchEvent(new Event('portfolio:languagechange'));
}

function applyLanguage(language) {
  const current = document.documentElement.lang;
  if (current === language) return;

  const translation = translations[language];
  translations[current].nodes.forEach((node, index) => {
    node.replaceWith(translation.nodes[index]);
  });
  document.documentElement.lang = language;
  document.title = translation.title;
  description.content = translation.description;
  document.dispatchEvent(new Event('portfolio:languagechange'));
}

function restoreLanguage() {
  try {
    applyLanguage(localStorage.getItem(languageKey) === 'hu' ? 'hu' : 'en');
  } catch {
    // The page can still switch languages if browser storage is unavailable.
  }
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-language]');
  if (!button) return;
  const { language } = button.dataset;
  applyLanguage(language);
  document.querySelector(`.site-header button[data-language="${language}"]`).focus({ preventScroll: true });
  try {
    localStorage.setItem(languageKey, language);
  } catch {
    // Keep the current selection even if it cannot be saved.
  }
});

restoreLanguage();
window.addEventListener('pageshow', (event) => {
  if (event.persisted) restoreLanguage();
});
