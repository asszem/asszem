# Development

## Start the site

Run `npm install` once to install the development dependencies. Start the live
preview with `npm run dev`, then open the local URL printed by Vite. Save a JSON
or template file to rebuild the pages and refresh the browser automatically.

## Portfolio maintenance

Edit `content/site.json` for contact details and the featured project. Edit
`content/projects.json` for project order, URLs, and artwork identifiers.

Write new copy in `content/hu.json`. Replace `null` with a quoted string for an
introduction or summary, or an array of strings for a project description. Use
the existing project slug to find the matching entry in `content/en.json`.
Each language uses `content/placeholders.json` for its own `null` fields.

Ask Codex: "Translate the Hungarian copy I changed in `content/hu.json` into
natural English. Update only the matching fields in `content/en.json`. Preserve
project names unless I give an English title." Review the English wording before
building. The build reports the JSON path when a field is omitted or invalid.

## Live preview

The preview rebuilds the HTML and refreshes the browser when you save a JSON
file or a generation template. If a build fails, check the terminal for the
error. The preview keeps serving the last successful build until you fix it.

Run `npm run build` or `node build.mjs` for a one-off rebuild. Commit the generated
HTML with its sources. GitHub Pages serves the repository root as static files.

Keep every code file at or below 500 lines. Refactor files into smaller modules
when they reach the limit. See [AGENTS.md](../AGENTS.md) for contributor guidance.
