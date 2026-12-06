import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { headerFilters, initialCardLoading, languages, projectPage, profile, projects, showHeaderAvatar } from './js/load.mjs';

const starfield = JSON.parse(await readFile(new URL('../configuration/starfield.json', import.meta.url), 'utf8'));
const mobileMedia = '(max-width: 43rem), (max-width: 56rem) and (hover: none) and (pointer: coarse)';

const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

function copyText(copy, language) {
  return copy[language] ?? copy.la;
}

function paragraph(copy, language, className = '') {
  const latin = copy[language] == null ? ' lang="la"' : '';
  const classAttribute = className ? ` class="${className}"` : '';
  return [].concat(copyText(copy, language)).flatMap((text) => text.split(/\r?\n/)).map((text) => (
    `<p${latin}${classAttribute}>${escape(text)}</p>`
  )).join('\n');
}

function projectName(project, language) {
  return escape(project.name[language]);
}

function projectArt(project, base, isCard = false) {
  const mobileArt = isCard
    ? 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
    : project.artworkPreview && `${base}${escape(project.artworkPreview)}`;
  const mobileSource = mobileArt ? `<source media="${mobileMedia}" srcset="${mobileArt}">` : '';
  return `<picture class="project-art project-art-${project.slug}">${mobileSource}<img src="${base}${escape(project.artworkImage)}" alt=""></picture>`;
}

const contactPath = 'contact/';

function projectFilters(language) {
  const rows = Object.entries(headerFilters).filter(([, enabled]) => enabled).map(([field]) => {
    const values = new Set(projects.map((project) => project[field][language]).filter((value) => value !== null));
    if (!values.size) return '';
    const buttons = [...values].map((value) => (
      `<button type="button" data-project-filter="${field}" value="${escape(value)}" aria-pressed="false">${escape(value)}</button>`
    )).join('');
    return `<div class="header-filter-row" role="group" aria-label="${escape(languages[language].labels[field])}">${buttons}</div>`;
  }).join('');
  return rows ? `<div class="header-filters">${rows}</div>` : '';
}

function header(language, base, path, project) {
  const words = languages[language];
  const { title, subtitle, quote } = words.header;
  const heading = [
    title && `<span class="header-title">${escape(title)}</span>`,
    subtitle && `<p class="header-subtitle">${escape(subtitle)}</p>`,
    quote && `<blockquote class="header-quote">${escape(quote)}</blockquote>`,
  ].filter(Boolean).join('');
  const avatar = showHeaderAvatar
    ? `<img class="header-avatar" src="${base}${escape(profile.avatar)}" width="36" height="36" alt="${title ? '' : escape(words.name)}">`
    : '';
  const copy = heading ? `<div class="header-copy">${heading}</div>` : '';
  const isContact = path === contactPath;
  const pageHeading = project ? projectName(project, language) : isContact ? escape(words.contact) : '';
  const contactHref = `${base}${contactPath}`;
  const identityLabel = escape(`${words.contact} · ${words.name}`);
  const filters = path ? '' : projectFilters(language);
  const localizedLinks = Object.keys(languages).map((locale) => {
    const label = locale === 'en' ? 'English' : 'Magyar';
    const current = locale === language ? ' aria-pressed="true"' : ' aria-pressed="false"';
    return `<button type="button" data-language="${locale}" lang="${locale}" aria-label="${label}"${current}>${locale.toUpperCase()}</button>`;
  }).join('');

  return `<header class="site-header">
    <div class="header-inner${path ? ' subpage-header' : ''}${project ? ' project-header' : ''}">
${path ? `      ${projectsLink(language, base, isContact)}
      <span class="header-title">${pageHeading}</span>` : avatar || copy ? `      <a class="header-identity" href="${contactHref}" data-contact-link aria-label="${identityLabel}">${avatar}${copy}</a>` : ''}
${filters ? `      ${filters}\n` : ''}      <nav class="header-nav" aria-label="${escape(words.navigation)}">
${isContact ? '' : `        <a href="${contactHref}"${path ? '' : ' data-contact-link'}>${escape(words.contact)}</a>\n`}        <div class="language-switch" role="group" aria-label="${escape(words.language)}">${localizedLinks}</div>
      </nav>
    </div>
  </header>`;
}

function projectMetadata(project, language, display, context) {
  const values = ['category', 'status']
    .filter((field) => display[field] && project[field][language] !== null)
    .map((field) => {
      const label = languages[language].labels[field];
      return `<span><strong>${escape(label)}:</strong> <span class="${context}-${field}">${escape(project[field][language])}</span></span>`;
    }).join('');
  return values ? `        <div class="${context}-metadata">${values}</div>
` : '';
}

function projectCard(project, language, base) {
  const name = projectName(project, language);
  const featured = project.featured ? ' project-card-featured' : '';
  const badge = project.featured ? `      <span class="featured-badge">${escape(languages[language].featured)}</span>\n` : '';
  const artwork = project.artworkPosition === 'none' ? '' : `      ${projectArt(project, base, true)}\n`;
  const filterAttributes = Object.keys(headerFilters)
    .filter((field) => headerFilters[field] && project[field][language] !== null)
    .map((field) => ` data-${field}="${escape(project[field][language])}"`).join('');
  const metadata = projectMetadata(project, language, {
    category: project.categoryDisplay === 'on',
    status: project.statusDisplay === 'on',
  }, 'card');
  const contentId = `card-content-${project.slug}`;
  const urlId = `card-url-${project.slug}`;
  const url = project.displayUrl ? `
    <a class="project-url" id="${urlId}" href="${escape(project.url)}" target="_blank" rel="noopener">${escape(project.url.replace(/^https:\/\//i, ''))}</a>` : '';
  return `<article class="project-card${featured} card-size-${project.cardSize} artwork-${project.artworkPosition}" data-project="${project.slug}" data-initial-position="${project.initialPosition}"${filterAttributes}>
    <h3 class="card-accordion-heading"><button type="button" class="card-accordion-toggle" aria-expanded="false" aria-controls="${contentId}${project.displayUrl ? ` ${urlId}` : ''}">${name}<span aria-hidden="true"></span></button></h3>
    <div class="card-main" id="${contentId}">
${artwork}      <div class="card-content">
${badge}        <h3><a class="project-detail-link" href="projects/${project.slug}/" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight"><span class="card-project-title">${name}</span><span class="card-accordion-detail">${escape(languages[language].about)}</span></a></h3>
${metadata}        <div class="card-summary">${paragraph(project.summary, language)}</div>
      </div>
    </div>${url}
    ${projectBookTemplate(project, language)}
  </article>`;
}

function homePage(language, base) {
  const words = languages[language];
  const orderedProjects = projects.toSorted((a, b) => Number(b.featured) - Number(a.featured));
  return `<main id="content" class="container dashboard" tabindex="-1">
    <section class="project-grid" id="projects" aria-label="${escape(words.projects)}" data-initial-card-loading="${escape(initialCardLoading)}">
      ${orderedProjects.map((project) => projectCard(project, language, base)).join('\n      ')}
    </section>
    <p class="filter-empty" role="status">${escape(words.noFilteredProjects)}</p>
    <div class="project-layout-menu" role="menu" aria-label="${escape(words.projects)}" hidden>
      <button type="button" role="menuitem" data-project-layout="spread">${escape(words.spreadCards)}</button>
      <button type="button" role="menuitem" data-project-layout="stacked">${escape(words.stacked)}</button>
      <button type="button" role="menuitem" data-project-layout="circle">${escape(words.circle)}</button>
      <button type="button" role="menuitem" data-project-layout="reset">${escape(words.resetPositions)}</button>
    </div>
    ${pageTemplate('contact-page-content', pageCopy(language, '../', contactPath))}
  </main>`;
}

function projectsLink(language, base, isContact) {
  const href = isContact ? base : `${base}#projects`;
  return `<a class="back-link" href="${href}"><span aria-hidden="true">←</span>${escape(languages[language].allProjects)}</a>`;
}

function contactPage(language, base) {
  const words = languages[language];
  return `<main id="content" class="container contact-page" tabindex="-1">
    <section class="profile-panel" aria-labelledby="intro-heading">
      <img class="profile-avatar" src="${base}${escape(profile.avatar)}" width="144" height="144" alt="${escape(words.name)}">
      <div class="profile-copy">
        <h1 id="intro-heading">${escape(words.name)}</h1>
        <p class="profile-role">${escape(words.role)}</p>
        ${paragraph(profile.intro, language, 'profile-intro')}
        <a class="profile-email" id="contact" href="mailto:${escape(profile.email)}">${escape(profile.email)}</a>
      </div>
      <ul class="social-links">
        ${profile.socials.map(({ name, url, icon }) => `<li><a href="${escape(url)}" aria-label="${escape(name)}" title="${escape(name)}"><img src="${base}${escape(icon)}" width="17" height="17" alt=""></a></li>`).join('\n        ')}
      </ul>
    </section>
  </main>`;
}

function detailSection(section, language, base) {
  const { layout, images, alt, text } = section;
  const image = layout === 'text-only' ? '' : `
      <img src="${base}${escape(images[language] ?? 'src/assets/project-placeholder.png')}" alt="${escape(alt[language] ?? '')}" loading="lazy">`;
  return `<div class="detail-section layout-${layout}">${image}
      <div class="detail-section-copy">${paragraph(text, language)}</div>
    </div>`;
}

function detailContent(language, base, project) {
  const words = languages[language];
  const metadata = projectMetadata(project, language, {
    category: projectPage.showCategory,
    status: projectPage.showStatus,
  }, 'detail');
  const summary = projectPage.showSummary ? `        ${paragraph(project.summary, language, 'intro-copy')}
` : '';
  return `
    <h1 class="detail-title">${projectName(project, language)}</h1>
    <div class="detail-hero">
      <div class="detail-intro">
${metadata}        <section class="project-description" aria-labelledby="about-heading">
          <h2 id="about-heading">${escape(words.about)}</h2>
          ${paragraph(project.description, language)}
        </section>
${summary}        <a class="primary-button" href="${escape(project.url)}"><span class="icon-link" aria-hidden="true"></span>${escape(words.open)}</a>
      </div>
      ${projectArt(project, base)}
    </div>
    ${project.sections.map((section) => detailSection(section, language, base)).join('\n    ')}`;
}

function detailPage(language, base, project) {
  return `<main id="content" class="container detail-page" tabindex="-1">${detailContent(language, base, project)}
  </main>`;
}

function pageCopy(language, base, path, project) {
  const words = languages[language];
  const title = project ? `${project.name[language]} · ${words.name}` : `${words.name} · ${path === contactPath ? words.contact : words.portfolio}`;
  const description = (project ? [].concat(copyText(project.summary, language)).join(' ') : words.meta)
    .replace(/\s+/g, ' ').trim();
  const body = `<a class="skip-link" href="#content">${escape(words.skip)}</a>
  ${header(language, base, path, project)}
  ${project ? detailPage(language, base, project) : path === contactPath ? contactPage(language, base) : homePage(language, base)}`;
  return { title, description, body };
}

function projectBookTemplate(project, language) {
  const path = `projects/${project.slug}/`;
  return pageTemplate('project-book-content', pageCopy(language, '../../', path, project));
}

function pageTemplate(className, page) {
  return `<template class="${className}" data-title="${escape(page.title)}" data-description="${escape(page.description)}">
    ${page.body}
    </template>`;
}

async function writePage(path = '', project) {
  const base = '../'.repeat(path.split('/').filter(Boolean).length) || './';
  const english = pageCopy('en', base, path, project);
  const hungarian = pageCopy('hu', base, path, project);
  const output = new URL(`../${path}index.html`, import.meta.url);
  await mkdir(new URL('./', output), { recursive: true });
  await writeFile(output, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(english.description)}">
  <meta name="theme-color" content="#080b16">
  <title>${escape(english.title)}</title>
  <link rel="icon" href="${base}${escape(profile.avatar)}" type="image/webp">
  <link rel="stylesheet" href="${base}src/css/portfolio.css">${path ? '' : `
  <link rel="stylesheet" href="${base}src/css/project-layout.css">`}
  <link id="mobile-styles" rel="stylesheet" href="${base}src/css/mobile.css" media="${mobileMedia}">
  <script src="${base}src/js/galaxy.js" defer></script>
${path === contactPath ? '' : `  <script src="${base}src/js/project-book.js" defer></script>
`}${path ? '' : `  <script src="${base}src/js/project-layout.js" defer></script>
  <script src="${base}src/js/dashboard.js" defer></script>
  <script src="${base}src/js/project-filters.js" defer></script>`}
  <script src="${base}src/js/language.js" defer></script>
</head>
<body>
  <canvas class="galaxy-map" data-starfield="${escape(JSON.stringify(starfield))}" aria-hidden="true"></canvas>
  ${english.body}
  <template id="hungarian-page" data-title="${escape(hungarian.title)}" data-description="${escape(hungarian.description)}">
    ${hungarian.body}
  </template>
</body>
</html>
`);
}

await Promise.all([writePage(), writePage(contactPath), ...projects.map((project) => writePage(`projects/${project.slug}/`, project))]);
