# portfolio-site

Khaled Yassin's portfolio page: a single static page about backend and DevOps work, with the
projects it describes linked to the repositories behind them.

## What is here

| File | What it is |
| --- | --- |
| `index.html` | The page itself: sections for work, skills, credentials and about, plus a filter for the project list |
| `styles.css` | All styling, including the light and dark colour schemes |
| `script.js` | The project filter and the small page interactions |

There is no build step and no framework. The three files are served as they are.

## Editing it

Open `index.html` in a browser to see the page; edit the HTML, CSS or JS and reload. Nothing needs
to be compiled or installed.

Content rules for this page, so it stays honest: every claim on it should be checkable in a
repository that exists, and numbers should match what the code does. The Viewly part-size figure was
removed for that reason.

## Deploying it

The page is static, so any static host works. Publish the repository root and nothing else:

```sh
npx surge . <domain>.surge.sh
```

Or with GitHub Pages, serve the root of the `main` branch.

## The projects API

The project cards are data. `projects.json` holds the list, and `script.js` renders the cards from
it, so adding a project is a write to that file rather than an edit to the page. `api/projects.js`
is the small serverless API that does the writing, and it commits to this repository through the
GitHub API, which triggers the deploy workflow. Nothing is edited in a browser.

| Method and path | Auth | What it does |
| --- | --- | --- |
| `GET /api/projects` | none | Returns `{ "projects": [...] }` |
| `POST /api/projects` | `x-api-secret` header | Adds a project, numbering it next in sequence |
| `PUT /api/projects?number=02` | `x-api-secret` header | Replaces that project, keeping its number |
| `DELETE /api/projects?number=02` | `x-api-secret` header | Removes that project |

A project looks like this:

```json
{
  "title": "New project",
  "type": "Backend",
  "category": "backend",
  "subtitle": "One line about it.",
  "description": "What it does and why it exists.",
  "highlights": [{ "lead": "Fast", "text": "answers in under a second" }],
  "flow": ["Client", "API", "Database"],
  "tags": ["TypeScript"],
  "links": [{ "label": "Repository", "href": "https://github.com/khaled308/example" }]
}
```

Writes are validated before anything is committed: required fields, length limits per field, `<` and
`>` refused everywhere so no markup can be injected into the page, `category` restricted to lowercase
words, and links required to be `https`.

The secret is `PROJECTS_API_SECRET` and the GitHub token is `GITHUB_TOKEN`, both environment
variables on the Vercel project. Neither appears in this repository.

```sh
curl -X POST https://khaledyassin-portfolio.vercel.app/api/projects \
  -H "content-type: application/json" \
  -H "x-api-secret: $PROJECTS_API_SECRET" \
  -d @new-project.json
```

## Tests

```sh
npm test
```

Five tests run with the Node test runner, no dependencies: a write without the secret is rejected, a
malformed project is rejected, a valid write lands with the next number, the list is public, and
updating a project that does not exist is refused.
