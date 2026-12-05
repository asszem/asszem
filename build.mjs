import { mkdir, writeFile } from 'node:fs/promises';
import { projectArt } from './assets/project-art.mjs';
import { languages, profile, projects } from './content/load.mjs';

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
  return escape(project.name[language]);
}

function footer(language, base, project) {
  const words = languages[language];
  const home = `${base}${pagePath(language)}`;
  const localizedLinks = Object.keys(languages).map((locale) => {
    const label = locale === 'en' ? 'English' : 'Magyar';
    const current = locale === language ? ' aria-current="page"' : '';
    return `<a href="${base}${pagePath(locale, project)}" lang="${locale}" hreflang="${locale}" aria-label="${label}"${current}>${locale.toUpperCase()}</a>`;
  }).join('');

  return `<footer class="site-footer">
    <div class="container footer-inner">
${project ? `      <a class="footer-email" id="contact" href="mailto:${escape(profile.email)}">${escape(profile.email)}</a>` : ''}
      <nav class="footer-nav" aria-label="${escape(words.navigation)}">
        <a href="${home}#projects">${escape(words.projects)}</a>
        <a href="#contact">${escape(words.contact)}</a>
        <div class="language-switch" role="group" aria-label="${escape(words.language)}">${localizedLinks}</div>
      </nav>
    </div>
  </footer>`;
}

function projectCard(project, language) {
  const name = projectName(project, language);
  const featured = project.slug === profile.featuredProject ? ' project-card-featured' : '';
  return `<a class="project-card${featured}" href="projects/${project.slug}/" aria-label="${name}">
    ${projectArt(project.artwork)}
    <div class="card-content">
      <h3>${name}</h3>
      ${paragraph(project.summary, language)}
    </div>
  </a>`;
}

function homePage(language, base) {
  const words = languages[language];
  return `<main id="content" class="container dashboard" tabindex="-1">
    <section class="profile-panel" aria-labelledby="intro-heading">
      <img class="profile-avatar" src="${base}${escape(profile.avatar)}" width="1000" height="1000" alt="${escape(words.name)}">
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
    <section class="project-grid" id="projects" aria-label="${escape(words.projects)}">
      ${projects.map((project) => projectCard(project, language)).join('\n      ')}
    </section>
  </main>`;
}

function detailPage(language, base, project) {
  const words = languages[language];
  return `<main id="content" class="container detail-page" tabindex="-1">
    <a class="back-link" href="${base}${pagePath(language)}#projects"><span class="icon-grid" aria-hidden="true"></span>${escape(words.allProjects)}</a>
    <div class="detail-hero">
      <div class="detail-intro">
        <h1>${projectName(project, language)}</h1>
        ${paragraph(project.summary, language, 'intro-copy')}
        <a class="primary-button" href="${escape(project.url)}"><span class="icon-link" aria-hidden="true"></span>${escape(words.open)}</a>
      </div>
      ${projectArt(project.artwork)}
    </div>
    <section class="project-description" aria-labelledby="about-heading">
      <h2 id="about-heading">${escape(words.about)}</h2>
      ${paragraph(project.description, language)}
    </section>
  </main>`;
}

async function writePage(language, project) {
  const words = languages[language];
  const path = pagePath(language, project);
  const base = '../'.repeat(path.split('/').filter(Boolean).length) || './';
  const title = project ? `${projectName(project, language)} · ${escape(words.name)}` : `${escape(words.name)} · ${escape(words.portfolio)}`;
  const description = project ? copyText(project.summary, language) : words.meta;
  const output = new URL(`${path}index.html`, import.meta.url);
  await mkdir(new URL('./', output), { recursive: true });
  await writeFile(output, `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(description)}">
  <meta name="theme-color" content="#080b16">
  <title>${title}</title>
  <link rel="icon" href="${base}${escape(profile.avatar)}" type="image/webp">
  <link rel="stylesheet" href="${base}assets/portfolio.css">
  <script src="${base}assets/galaxy.js" defer></script>
${project ? '' : `  <script src="${base}assets/dashboard.js" defer></script>`}
  ${Object.keys(languages).map((locale) => `<link rel="alternate" hreflang="${locale}" href="${base}${pagePath(locale, project)}">`).join('\n  ')}
</head>
<body>
  <canvas class="galaxy-map" aria-hidden="true"></canvas>
  <a class="skip-link" href="#content">${escape(words.skip)}</a>
  ${project ? detailPage(language, base, project) : homePage(language, base)}
${footer(language, base, project)}
</body>
</html>
`);
}

await Promise.all(Object.keys(languages).flatMap((language) => [
  writePage(language),
  ...projects.map((project) => writePage(language, project)),
]));
