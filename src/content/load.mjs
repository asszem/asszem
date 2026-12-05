import { readFile } from 'node:fs/promises';

async function readJson(path) {
  try {
    return JSON.parse(await readFile(new URL(`../../${path}`, import.meta.url), 'utf8'));
  } catch (error) {
    throw new Error(`${path}: ${error.message}`, { cause: error });
  }
}

function requireValue(condition, path, expected) {
  if (!condition) throw new Error(`${path}: expected ${expected}`);
}

function validateText(value, path) {
  requireValue(typeof value === 'string' && value.trim(), path, 'non-empty text');
}

function validateParagraphs(value, path) {
  requireValue(Array.isArray(value) && value.length, path, 'an array of paragraphs');
  value.forEach((text, index) => validateText(text, `${path}[${index}]`));
}

function validateUrl(value, path) {
  validateText(value, path);
  const url = URL.canParse(value) && new URL(value);
  requireValue(url && ['https:', 'http:'].includes(url.protocol), path, 'an HTTP or HTTPS URL');
}

const labels = ['portfolio', 'projects', 'allProjects', 'open', 'about', 'contact', 'navigation', 'language', 'skip'];
const [site, catalog, placeholders, en, hu] = await Promise.all(
  ['configuration/site.json', 'configuration/project-cards.json', 'configuration/placeholders.json',
    'content/en.json', 'content/hu.json'].map(readJson),
);
const locales = { en, hu };

function localizedCopy(path, fields, fallback, validate) {
  for (const [locale, value] of Object.entries(fields)) {
    if (value !== null) validate(value, `content/${locale}.json → ${path}`);
  }
  return { ...fields, la: fallback };
}

validateText(site.email, 'configuration/site.json → email');
validateText(site.avatar, 'configuration/site.json → avatar');
requireValue(Array.isArray(site.socials), 'configuration/site.json → socials', 'an array');
for (const [index, social] of site.socials.entries()) {
  const path = `configuration/site.json → socials[${index}]`;
  validateText(social?.name, `${path}.name`);
  validateUrl(social?.url, `${path}.url`);
  validateText(social?.icon, `${path}.icon`);
}

validateText(placeholders.intro, 'configuration/placeholders.json → intro');
validateText(placeholders.summary, 'configuration/placeholders.json → summary');
validateParagraphs(placeholders.description, 'configuration/placeholders.json → description');

export const languages = Object.fromEntries(Object.entries(locales).map(([locale, copy]) => {
  const file = `content/${locale}.json`;
  validateText(copy.profile?.name, `${file} → profile.name`);
  validateText(copy.profile?.role, `${file} → profile.role`);
  validateText(copy.meta, `${file} → meta`);
  for (const label of labels) validateText(copy.ui?.[label], `${file} → ui.${label}`);
  return [locale, { ...copy.ui, name: copy.profile.name, role: copy.profile.role, meta: copy.meta }];
}));

export const profile = {
  ...site,
  intro: localizedCopy('profile.intro', { en: en.profile.intro, hu: hu.profile.intro }, placeholders.intro, validateText),
};

requireValue(Array.isArray(catalog), 'configuration/project-cards.json', 'an array of projects');
const slugs = new Set();
export const projects = catalog.map((project, index) => {
  const path = `configuration/project-cards.json → [${index}]`;
  const slug = project?.slug;
  requireValue(typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), `${path}.slug`, 'a lowercase hyphen-separated slug');
  requireValue(!slugs.has(slug), `${path}.slug`, `a unique slug (duplicate: ${slug})`);
  slugs.add(slug);
  validateUrl(project.url, `${path}.url`);
  validateText(project.artwork, `${path}.artwork`);
  requireValue(typeof project.displayUrl === 'boolean', `${path}.displayUrl`, 'true or false');

  const english = en.projects?.[slug];
  const hungarian = hu.projects?.[slug];
  validateText(english?.name, `content/en.json → projects.${slug}.name`);
  validateText(hungarian?.name, `content/hu.json → projects.${slug}.name`);

  return {
    ...project,
    name: { en: english.name, hu: hungarian.name },
    summary: localizedCopy(`projects.${slug}.card.summary`, { en: english.card?.summary, hu: hungarian.card?.summary }, placeholders.summary, validateText),
    description: localizedCopy(`projects.${slug}.page.description`, { en: english.page?.description, hu: hungarian.page?.description }, placeholders.description, validateParagraphs),
  };
});
requireValue(slugs.has(site.featuredProject), 'configuration/site.json → featuredProject', 'a slug from configuration/project-cards.json');
