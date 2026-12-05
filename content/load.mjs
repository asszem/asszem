import { readFile } from 'node:fs/promises';

async function readJson(name) {
  const file = new URL(`${name}.json`, import.meta.url);
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    throw new Error(`content/${name}.json: ${error.message}`, { cause: error });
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
  ['site', 'projects', 'placeholders', 'en', 'hu'].map(readJson),
);
const locales = { en, hu };

function localizedCopy(path, fields, fallback, validate) {
  for (const [locale, value] of Object.entries(fields)) {
    if (value !== null) validate(value, `content/${locale}.json → ${path}`);
  }
  return { ...fields, la: fallback };
}

validateText(site.email, 'content/site.json → email');
validateText(site.avatar, 'content/site.json → avatar');
requireValue(Array.isArray(site.socials), 'content/site.json → socials', 'an array');
for (const [index, social] of site.socials.entries()) {
  const path = `content/site.json → socials[${index}]`;
  validateText(social?.name, `${path}.name`);
  validateUrl(social?.url, `${path}.url`);
  validateText(social?.icon, `${path}.icon`);
}

validateText(placeholders.intro, 'content/placeholders.json → intro');
validateText(placeholders.summary, 'content/placeholders.json → summary');
validateParagraphs(placeholders.description, 'content/placeholders.json → description');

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

requireValue(Array.isArray(catalog), 'content/projects.json', 'an array of projects');
const slugs = new Set();
export const projects = catalog.map((project, index) => {
  const path = `content/projects.json → [${index}]`;
  const slug = project?.slug;
  requireValue(typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), `${path}.slug`, 'a lowercase hyphen-separated slug');
  requireValue(!slugs.has(slug), `${path}.slug`, `a unique slug (duplicate: ${slug})`);
  slugs.add(slug);
  validateUrl(project.url, `${path}.url`);
  validateText(project.artwork, `${path}.artwork`);

  const english = en.projects?.[slug];
  const hungarian = hu.projects?.[slug];
  validateText(english?.name, `content/en.json → projects.${slug}.name`);
  validateText(hungarian?.name, `content/hu.json → projects.${slug}.name`);

  return {
    ...project,
    name: { en: english.name, hu: hungarian.name },
    summary: localizedCopy(`projects.${slug}.summary`, { en: english.summary, hu: hungarian.summary }, placeholders.summary, validateText),
    description: localizedCopy(`projects.${slug}.description`, { en: english.description, hu: hungarian.description }, placeholders.description, validateParagraphs),
  };
});
requireValue(slugs.has(site.featuredProject), 'content/site.json → featuredProject', 'a slug from content/projects.json');
