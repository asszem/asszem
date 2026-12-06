import { access, readdir, readFile } from 'node:fs/promises';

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

const labels = ['featured', 'portfolio', 'projects', 'noFilteredProjects', 'allProjects', 'open', 'about', 'contact', 'navigation', 'language', 'skip',
  'spreadCards', 'stacked', 'circle', 'resetPositions'];
const [profileCard, catalog, placeholders, headerSettings, mainPageSettings, en, hu] = await Promise.all(
  ['configuration/profile-card.json', 'configuration/project-cards.json', 'configuration/placeholders.json',
    'configuration/header.json', 'configuration/main-page.json', 'content/en.json', 'content/hu.json'].map(readJson),
);
const locales = { en, hu };

export const initialCardLoading = mainPageSettings?.initialCardLoading;
requireValue(
  ['Circle', 'Spread', 'Stacked', 'Initial'].includes(initialCardLoading),
  'configuration/main-page.json → initialCardLoading', 'Circle, Spread, Stacked, or Initial',
);

function localizedCopy(path, fields, fallback, validate) {
  for (const [locale, value] of Object.entries(fields)) {
    if (value !== null) validate(value, `content/${locale}.json → ${path}`);
  }
  return { ...fields, la: fallback };
}

validateText(profileCard.email, 'configuration/profile-card.json → email');
validateText(profileCard.avatar, 'configuration/profile-card.json → avatar');
requireValue(Array.isArray(profileCard.socials), 'configuration/profile-card.json → socials', 'an array');
for (const [index, social] of profileCard.socials.entries()) {
  const path = `configuration/profile-card.json → socials[${index}]`;
  validateText(social?.name, `${path}.name`);
  validateUrl(social?.url, `${path}.url`);
  validateText(social?.icon, `${path}.icon`);
}

validateText(placeholders.intro, 'configuration/placeholders.json → intro');
validateText(placeholders.summary, 'configuration/placeholders.json → summary');
validateParagraphs(placeholders.description, 'configuration/placeholders.json → description');

const headerFields = { title: 'showTitle', subtitle: 'showSubtitle', quote: 'showQuote' };
for (const setting of ['showAvatar', 'showCategoryFilter', 'showStatusFilter', ...Object.values(headerFields)]) {
  requireValue(typeof headerSettings?.[setting] === 'boolean', `configuration/header.json → ${setting}`, 'true or false');
}
export const showHeaderAvatar = headerSettings.showAvatar;
export const headerFilters = { category: headerSettings.showCategoryFilter, status: headerSettings.showStatusFilter };

export const languages = Object.fromEntries(Object.entries(locales).map(([locale, copy]) => {
  const file = `content/${locale}.json`;
  validateText(copy.profile?.name, `${file} → profile.name`);
  validateText(copy.profile?.role, `${file} → profile.role`);
  validateText(copy.meta, `${file} → meta`);
  for (const label of labels) validateText(copy.ui?.[label], `${file} → ui.${label}`);
  for (const label of ['category', 'status']) {
    validateText(copy.ui.labels?.[label], `${file} → ui.labels.${label}`);
  }
  const header = Object.fromEntries(Object.entries(headerFields).map(([field, setting]) => {
    const value = copy.header?.[field];
    if (value !== null) validateText(value, `${file} → header.${field}`);
    return [field, headerSettings[setting] ? value : null];
  }));
  return [locale, { ...copy.ui, header, name: copy.profile.name, role: copy.profile.role, meta: copy.meta }];
}));

export const profile = {
  ...profileCard,
  intro: localizedCopy('profile.intro', { en: en.profile.intro, hu: hu.profile.intro }, placeholders.intro, validateText),
};

requireValue(Array.isArray(catalog), 'configuration/project-cards.json', 'an array of projects');
async function validateImage(image, field, directory) {
  requireValue(
    typeof image === 'string' && image.startsWith(directory) &&
      /^[\w.-]+\.(?:png|jpe?g|webp|avif|svg)$/i.test(image.slice(directory.length)),
    field, `an image file in ${directory}`,
  );
  await access(new URL(`../../${image}`, import.meta.url)).catch((error) => {
    throw new Error(`${field}: ${error.message}`, { cause: error });
  });
}

const slugs = new Set();
const initialPositions = new Set();
const artworkExtension = /\.(?:png|jpe?g|webp|avif|svg|gif)$/i;

async function findArtwork(directory) {
  const entries = await readdir(new URL(`../../${directory}/`, import.meta.url), { withFileTypes: true })
    .catch((error) => {
      throw new Error(`${directory}: ${error.message}`, { cause: error });
    });
  const filenames = entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.') && artworkExtension.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  requireValue(filenames.length, directory, 'an image file');
  return `${directory}/${encodeURIComponent(filenames[0])}`;
}

export const projects = await Promise.all(catalog.map(async (project, index) => {
  const path = `configuration/project-cards.json → [${index}]`;
  const slug = project?.slug;
  requireValue(typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), `${path}.slug`, 'a lowercase hyphen-separated slug');
  requireValue(!slugs.has(slug), `${path}.slug`, `a unique slug (duplicate: ${slug})`);
  slugs.add(slug);
  requireValue(
    Number.isInteger(project.initialPosition) && project.initialPosition >= 1 && project.initialPosition <= 9,
    `${path}.initialPosition`, 'an integer from 1 to 9',
  );
  requireValue(!initialPositions.has(project.initialPosition), `${path}.initialPosition`, 'a unique starting square');
  initialPositions.add(project.initialPosition);
  validateUrl(project.url, `${path}.url`);
  requireValue(typeof project.displayUrl === 'boolean', `${path}.displayUrl`, 'true or false');
  const { categoryDisplay = 'on', statusDisplay = 'on' } = project;
  requireValue(['on', 'off'].includes(categoryDisplay), `${path}.categoryDisplay`, 'on or off');
  requireValue(['on', 'off'].includes(statusDisplay), `${path}.statusDisplay`, 'on or off');
  requireValue(
    ['top', 'bottom', 'left', 'right', 'none'].includes(project.artworkPosition),
    `${path}.artworkPosition`, 'top, bottom, left, right, or none',
  );
  requireValue(typeof project.featured === 'boolean', `${path}.featured`, 'true or false');
  requireValue(
    ['small', 'medium', 'big', 'auto'].includes(project.cardSize),
    `${path}.cardSize`, 'small, medium, big, or auto',
  );
  const assetFolder = `src/assets/projects/${slug}`;
  const artworkImage = await findArtwork(`${assetFolder}/artwork`);
  const previewPath = `${assetFolder}/preview.webp`;
  const artworkPreview = await access(new URL(`../../${previewPath}`, import.meta.url)).then(
    () => previewPath,
    (error) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    },
  );
  requireValue(Array.isArray(project.screenshots), `${path}.screenshots`, 'an array of screenshot paths');
  for (const [imageIndex, screenshot] of project.screenshots.entries()) {
    await validateImage(screenshot, `${path}.screenshots[${imageIndex}]`, `${assetFolder}/screenshots/`);
  }

  const english = en.projects?.[slug];
  const hungarian = hu.projects?.[slug];
  validateText(english?.name, `content/en.json → projects.${slug}.name`);
  validateText(hungarian?.name, `content/hu.json → projects.${slug}.name`);

  return {
    ...project,
    categoryDisplay,
    statusDisplay,
    artworkImage,
    artworkPreview,
    name: { en: english.name, hu: hungarian.name },
    category: localizedCopy(`projects.${slug}.card.category`, { en: english.card?.category ?? null, hu: hungarian.card?.category ?? null }, null, validateText),
    status: localizedCopy(`projects.${slug}.card.status`, { en: english.card?.status ?? null, hu: hungarian.card?.status ?? null }, null, validateText),
    summary: localizedCopy(`projects.${slug}.card.summary`, { en: english.card?.summary, hu: hungarian.card?.summary }, placeholders.summary, validateText),
    description: localizedCopy(`projects.${slug}.page.description`, { en: english.page?.description, hu: hungarian.page?.description }, placeholders.description, validateParagraphs),
  };
}));
