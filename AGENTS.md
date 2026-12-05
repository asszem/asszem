# Repository Guidelines

## Project Structure

- `configuration/profile-card.json` stores profile card settings and `configuration/project-cards.json` stores the ordered project catalog. Write Hungarian copy in `content/hu.json` and keep reviewed English translations in `content/en.json`.
- `src/build.mjs` generates the homepage at `index.html` and project pages under `projects/<slug>/`, and the profile card page at `contact/`. Each page includes both translations and the language switch keeps the current URL.
- `src/js/` contains JavaScript modules. `src/css/` contains stylesheets, and `src/assets/` contains images, icons, and fonts. Project artwork and screenshots live under `src/assets/projects/<slug>/`. `dashboard.js` handles card interactions, and `galaxy.js` draws the starfield using `configuration/starfield.json`.
- GitHub Pages serves the repository root as static files. Use relative URLs so the site also works under a repository subpath.

## Build and Local Development

- `node src/build.mjs` regenerates the HTML. Edit the source content or templates first, then include the regenerated pages in the same change.
- `npm install` sets up the local preview. Run `npm run dev` for a Vite preview that rebuilds and refreshes on content edits. See [the development guide](docs/development.md).
- `node --check src/js/dashboard.js` checks JavaScript syntax. Substitute the path of any changed JavaScript module. Run `git diff --check` to catch whitespace errors.

## Coding Style and Naming

Use two-space indentation and follow the existing JavaScript, CSS, and JSON style. Use lowercase, hyphen-separated project slugs such as `matrix-multiplication`. Use matching keys in both locales. A `null` copy field uses `configuration/placeholders.json` for that locale. Escape values when interpolating them into generated HTML.

Keep every code file at or below 500 lines. When a file reaches 500 lines, refactor it into smaller files grouped by responsibility before adding more code. For generated HTML, make the change in the generator or templates and regenerate the pages.

## Testing

The repository has no checked-in test suite, linter, or coverage requirement. Preview both languages after changes. For layout work, check the dashboard at desktop and narrow mobile widths and verify that all seven cards fit without scrolling. For interaction work, check keyboard activation, reduced motion, the detail page’s live-project link, and language switching on the same project.

## Commits and Pull Requests

Recent commits use short `feat:` subjects, such as `feat: initial profile page`. Describe the change in the subject. In pull requests, summarize what changed and how you verified it. Link a relevant issue when one exists and include desktop or mobile screenshots for visual changes.
