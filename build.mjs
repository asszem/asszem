import { mkdir, writeFile } from 'node:fs/promises';
import { projectArt } from './assets/project-art.mjs';
import { languages, profile, projects } from './portfolio.mjs';

const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

function pagePath(language, project) {
  const locale = language === 'en' ? '' : `${language}/`;
  return project ? `${locale}projects/${project.slug}/` : locale;
}

function copyText(copy, language) {
  return copy[language] ?? copy.la;
}

function paragraph(copy, language, className = '') {
  const latin = copy[language] == null ? ' lang="la"' : '';
  const classAttribute = className ? ` class="${className}"` : '';
  return [].concat(copyText(copy, language)).map((text) => (
    `<p${latin}${classAttribute}>${escape(text)}</p>`
  )).join('\n');
}

function projectName(project, language) {
  return escape(typeof project.name === 'string' ? project.name : project.name[language]);
}

function header(language, base, project) {
  const words = languages[language];
  const home = `${base}${pagePath(language)}`;
  const localizedLinks = Object.keys(languages).map((locale) => {
    const label = locale === 'en' ? 'English' : 'Magyar';
    const current = locale === language ? ' aria-current="page"' : '';
    return `<a href="${base}${pagePath(locale, project)}" lang="${locale}" hreflang="${locale}" aria-label="${label}"${current}>${locale.toUpperCase()}</a>`;
  }).join('');

  return `<a class="skip-link" href="#content">${words.skip}</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${home}"><span class="brand-mark" aria-hidden="true">a.</span>${words.name}</a>
      <nav class="header-nav" aria-label="${words.navigation}">
        <a class="nav-projects" href="${home}#projects">${words.projects}</a>
        <a class="nav-contact" href="#contact">${words.contact}</a>
        <div class="language-switch" role="group" aria-label="${words.language}">${localizedLinks}</div>
      </nav>
    </div>
  </header>`;
}

function footer(language) {
  const words = languages[language];
  return `<footer class="site-footer" id="contact">
    <div class="container footer-inner">
      <span>${words.name}</span>
      <a href="mailto:${escape(profile.email)}"><span class="icon-mail" aria-hidden="true"></span>${escape(profile.email)}</a>
    </div>
  </footer>`;
}

function projectCard(project, language) {
  const words = languages[language];
  const name = projectName(project, language);
  return `<article class="project-card">
    ${projectArt(project.slug)}
    <div class="card-content">
      <h3>${name}</h3>
      ${paragraph(project.summary, language)}
      <div class="card-actions">
        <a href="projects/${project.slug}/" aria-label="${name} · ${words.details}">${words.details}</a>
        <a class="direct-link" href="${escape(project.url)}" aria-label="${name} · ${words.open}"><span class="icon-link" aria-hidden="true"></span>${words.open}</a>
      </div>
    </div>
  </article>`;
}

function homePage(language, base) {
  const words = languages[language];
  const name = words.afterName ? words.name : `${words.name}.`;
  const ending = words.afterName ? ` <span class="greeting-tail">${words.afterName}</span>` : '';
  return `<main id="content" tabindex="-1">
    <section class="container hero" aria-labelledby="intro-heading">
      <div class="hero-content">
        <p class="hero-role"><span aria-hidden="true"></span>${words.role}</p>
        <h1 id="intro-heading">${words.greeting}<br> <span class="hero-name">${name}</span>${ending}</h1>
        ${paragraph(profile.intro, language, 'intro-copy')}
        <ul class="social-links">
          ${profile.socials.map(({ name, url }) => `<li><a href="${escape(url)}">${escape(name)}</a></li>`).join('\n          ')}
          <li><a class="email-chip" href="mailto:${escape(profile.email)}"><span class="icon-mail" aria-hidden="true"></span>${words.email}</a></li>
        </ul>
      </div>
      <div class="portrait-panel">
        <div class="portrait-frame">
          <img src="${base}${escape(profile.avatar)}" width="1000" height="1000" alt="${words.name}" fetchpriority="high">
          <a class="portrait-credit" href="${escape(profile.socials[0].url)}">@asszem.bsky.social</a>
        </div>
      </div>
    </section>
    <section class="projects-section" id="projects" aria-labelledby="projects-heading">
      <div class="container">
        <div class="section-heading">
          <h2 id="projects-heading">${words.projects}</h2>
          <span>${words.projectCount(projects.length)}</span>
        </div>
        <div class="project-grid">
          ${projects.map((project) => projectCard(project, language)).join('\n          ')}
        </div>
      </div>
    </section>
  </main>`;
}

function detailPage(language, base, project) {
  const words = languages[language];
  return `<main id="content" class="container detail-page" tabindex="-1">
    <a class="back-link" href="${base}${pagePath(language)}#projects"><span class="icon-grid" aria-hidden="true"></span>${words.allProjects}</a>
    <div class="detail-hero">
      <div class="detail-intro">
        <h1>${projectName(project, language)}</h1>
        ${paragraph(project.summary, language, 'intro-copy')}
        <a class="primary-button" href="${escape(project.url)}"><span class="icon-link" aria-hidden="true"></span>${words.open}</a>
      </div>
      ${projectArt(project.slug)}
    </div>
    <section class="project-description" aria-labelledby="about-heading">
      <h2 id="about-heading">${words.about}</h2>
      ${paragraph(project.description, language)}
    </section>
  </main>`;
}

async function writePage(language, project) {
  const words = languages[language];
  const path = pagePath(language, project);
  const base = '../'.repeat(path.split('/').filter(Boolean).length) || './';
  const title = project ? `${projectName(project, language)} · ${words.name}` : `${words.name} · ${words.portfolio}`;
  const description = project ? copyText(project.summary, language) : words.meta;
  const output = new URL(`${path}index.html`, import.meta.url);
  await mkdir(new URL('./', output), { recursive: true });
  await writeFile(output, `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(description)}">
  <meta name="theme-color" content="#fafbf9">
  <title>${title}</title>
  <link rel="icon" href="${base}${escape(profile.avatar)}" type="image/webp">
  <link rel="stylesheet" href="${base}assets/portfolio.css">
  ${Object.keys(languages).map((locale) => `<link rel="alternate" hreflang="${locale}" href="${base}${pagePath(locale, project)}">`).join('\n  ')}
</head>
<body>
  ${header(language, base, project)}
  ${project ? detailPage(language, base, project) : homePage(language, base)}
  ${footer(language)}
</body>
</html>
`);
}

await Promise.all(Object.keys(languages).flatMap((language) => [
  writePage(language),
  ...projects.map((project) => writePage(language, project)),
]));
