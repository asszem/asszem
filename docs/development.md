# Development

## Start the site

Run `npm install` once to install the development dependencies. Start the live
preview with `npm run dev`, then open the local URL printed by Vite. Save a JSON
or template file to rebuild the pages and refresh the browser automatically.

## Portfolio maintenance

Edit `configuration/site.json` for contact details and the featured project. Edit
`configuration/project-cards.json` for project order, URLs, artwork identifiers, and
the `displayUrl` card option. Set `displayUrl` to `true` to show a project's URL
at the bottom of its card.

Use `\n` inside a JSON string to start a new paragraph in an introduction or
summary, for example `"intro": "First line.\nSecond line."`. Project descriptions
can use an array of strings, with each item rendered as a separate paragraph.

Write new copy in `content/hu.json`. Replace `null` with a quoted string for an
introduction or summary, or an array of strings for a project description. Use
the existing project slug to find the matching entry in `content/en.json`.
Each language uses `configuration/placeholders.json` for its own `null` fields.

Within each project, edit `card.summary` for the main dashboard card and
`page.description` for the dedicated project page. Keep the project `name`
alongside those sections.

Ask Codex: "Translate the Hungarian copy I changed in `content/hu.json` into
natural English. Update only the matching fields in `content/en.json`. Preserve
project names unless I give an English title." Review the English wording before
building. The build reports the JSON path when a field is omitted or invalid.

Each generated page includes both languages. The language switch remembers the
selection in the browser and keeps the current URL. Edit
`configuration/starfield.json` to adjust the starfield.

## Live preview

The preview rebuilds the HTML and refreshes the browser when you save a JSON
file or a generation template. If a build fails, check the terminal for the
error. The preview keeps serving the last successful build until you fix it.

Run `npm run build` or `node src/build.mjs` for a one-off rebuild. Commit the generated
HTML with its sources. GitHub Pages serves the repository root as static files.

Keep every code file at or below 500 lines. Refactor files into smaller modules
when they reach the limit. See [AGENTS.md](../AGENTS.md) for contributor guidance.

## GitHub Pages deployment

Set the repository's Pages source to **GitHub Actions** under **Settings →
Pages → Build and deployment**. The workflow builds from the source files and
publishes the static site on every push to `main`. You can also run it manually
from the repository's **Actions** tab.
