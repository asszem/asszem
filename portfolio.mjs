// Edit the portfolio content here, then run `node build.mjs`.
export const profile = {
  email: 'andras@example.com',
  avatar: 'assets/andras-avatar.webp',
  intro: { la: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum vel ligula at velit facilisis pretium.' },
  socials: [
    { name: 'Bluesky', url: 'https://bsky.app/profile/asszem.bsky.social' },
    { name: 'Threads', url: 'https://www.threads.com/@asszem' },
    { name: 'Facebook', url: 'https://www.facebook.com/olahandras78/' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/olahandras78/' },
    { name: 'GitHub', url: 'https://github.com/asszem' },
  ],
};

export const languages = {
  en: {
    name: 'András Oláh',
    greeting: 'Hi, I’m',
    role: 'Software developer',
    portfolio: 'Portfolio',
    meta: 'András Oláh’s portfolio of web projects, games, and experiments.',
    projects: 'Projects',
    projectCount: (count) => `${count} projects`,
    allProjects: 'All projects',
    details: 'Project details',
    open: 'Open project',
    about: 'About the project',
    contact: 'Contact',
    email: 'Email',
    navigation: 'Main navigation',
    language: 'Site language',
    skip: 'Skip to content',
  },
  hu: {
    name: 'Oláh András',
    greeting: 'Szia,',
    afterName: 'vagyok.',
    role: 'Szoftverfejlesztő',
    portfolio: 'Portfólió',
    meta: 'Oláh András webes projektjei, játékai és kísérletei.',
    projects: 'Projektek',
    projectCount: (count) => `${count} projekt`,
    allProjects: 'Összes projekt',
    details: 'Részletek',
    open: 'Megnyitás',
    about: 'A projektről',
    contact: 'Kapcsolat',
    email: 'E-mail',
    navigation: 'Főmenü',
    language: 'Az oldal nyelve',
    skip: 'Ugrás a tartalomra',
  },
};

const placeholder = {
  summary: { la: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.' },
  description: { la: [
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante dapibus diam. Sed nisi. Nulla quis sem at nibh elementum imperdiet.',
    'Duis sagittis ipsum. Praesent mauris. Fusce nec tellus sed augue semper porta. Mauris massa. Vestibulum lacinia arcu eget nulla. Class aptent taciti sociosqu ad litora torquent per conubia nostra.',
  ] },
};

export const projects = [
  { slug: 'ma-megcsinalom', name: 'Ma megcsinálom', url: 'https://mamegcsinalom.hu/' },
  { slug: 'hexcell', name: 'Hexcell', url: 'https://hexcell.hu/' },
  { slug: 'bobblitz', name: 'Böbblitz', url: 'https://asszem.github.io/bobblitz/' },
  {
    slug: 'matrix-multiplication',
    name: { en: 'Matrix multiplication', hu: 'Mátrixszorzás' },
    url: 'https://asszem.github.io/matrix-multiplication/',
  },
  { slug: 'hexrex', name: 'Hexrex', url: 'https://asszem.github.io/hexrex/' },
  { slug: 'vectorion', name: 'Vectorion', url: 'https://asszem.github.io/vectorion/' },
  { slug: 'games-sandbox', name: 'Games sandbox', url: 'https://asszem.github.io/game-sandbox/' },
].map((project) => ({ ...placeholder, ...project }));
