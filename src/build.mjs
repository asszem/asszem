import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { projectArt } from './assets/project-art.mjs';
import { languages, profile, projects } from './content/load.mjs';

const starfield = JSON.parse(await readFile(new URL('../configuration/starfield.json', import.meta.url), 'utf8'));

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

function footer(language, base, project) {
  const words = languages[language];
  const home = base;
  const localizedLinks = Object.keys(languages).map((locale) => {
    const label = locale === 'en' ? 'English' : 'Magyar';
    const current = locale === language ? ' aria-pressed="true"' : ' aria-pressed="false"';
    return `<button type="button" data-language="${locale}" lang="${locale}" aria-label="${label}"${current}>${locale.toUpperCase()}</button>`;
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
  return `<article class="project-card${featured}">
    ${projectArt(project.artwork)}
    <div class="card-content">
      <h3><a class="project-detail-link" href="projects/${project.slug}/">${name}</a></h3>
      ${paragraph(project.summary, language)}
${project.displayUrl ? `      <a class="project-url" href="${escape(project.url)}" target="_blank" rel="noopener">${escape(project.url)}</a>\n` : ''}    </div>
  </article>`;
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
    <a class="back-link" href="${base}#projects"><span class="icon-grid" aria-hidden="true"></span>${escape(words.allProjects)}</a>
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

function pageCopy(language, base, project) {
  const words = languages[language];
  const title = project ? `${project.name[language]} · ${words.name}` : `${words.name} · ${words.portfolio}`;
  const description = (project ? [].concat(copyText(project.summary, language)).join(' ') : words.meta)
    .replace(/\s+/g, ' ').trim();
  const body = `<a class="skip-link" href="#content">${escape(words.skip)}</a>
  ${project ? detailPage(language, base, project) : homePage(language, base)}
  ${footer(language, base, project)}`;
  return { title, description, body };
}

async function writePage(project) {
  const path = project ? `projects/${project.slug}/` : '';
  const base = project ? '../../' : './';
  const english = pageCopy('en', base, project);
  const hungarian = pageCopy('hu', base, project);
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
  <link rel="stylesheet" href="${base}src/assets/portfolio.css">
  <script src="${base}src/assets/galaxy.js" defer></script>
${project ? '' : `  <script src="${base}src/assets/dashboard.js" defer></script>`}
  <script src="${base}src/assets/language.js" defer></script>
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

await Promise.all([writePage(), ...projects.map(writePage)]);
