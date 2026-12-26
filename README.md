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
