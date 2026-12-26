// Projects API for the portfolio.
//
// Reads are public: the page needs the list. Writes are behind a shared secret
// and go to projects.json in this repository through the GitHub API, which
// triggers the deploy workflow, so adding a project is a call and not a commit
// made by hand. The token lives in an environment variable, never in the repo.

const REPO = process.env.PROJECTS_REPO || "khaled308/portfolio-site";
const FILE = "projects.json";
const SECRET_HEADER = "x-api-secret";

const LIMITS = {
  title: 80,
  type: 40,
  subtitle: 160,
  description: 700,
  lead: 120,
  text: 400,
  tag: 24,
  label: 40,
  href: 300,
  flowStep: 60,
  highlights: 8,
  tags: 8,
  links: 4,
  flow: 8,
};

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function cleanString(value, max, field, required) {
  if (value === undefined || value === null) {
    if (required) throw badRequest(field + " is required");
    return undefined;
  }
  if (typeof value !== "string") throw badRequest(field + " must be text");
  const trimmed = value.trim();
  if (!trimmed) {
    if (required) throw badRequest(field + " cannot be empty");
    return undefined;
  }
  if (trimmed.length > max) {
    throw badRequest(field + " is longer than " + max + " characters");
  }
  // The page renders these as text, but a stray tag would still be a way to
  // smuggle markup into the site, so it is refused at the edge.
  if (/[<>]/.test(trimmed)) throw badRequest(field + " cannot contain < or >");
  return trimmed;
}

function cleanList(value, max, field, clean) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw badRequest(field + " must be a list");
  if (value.length > max) throw badRequest(field + " has more than " + max + " entries");
  return value.map(clean);
}

function validateProject(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw badRequest("A project must be an object");
  }

  const project = {
    title: cleanString(input.title, LIMITS.title, "title", true),
    type: cleanString(input.type, LIMITS.type, "type", true),
    category: cleanString(input.category, LIMITS.type, "category", true),
    subtitle: cleanString(input.subtitle, LIMITS.subtitle, "subtitle", true),
    description: cleanString(input.description, LIMITS.description, "description", true),
  };

  if (!/^[a-z ]+$/.test(project.category)) {
    throw badRequest("category is a lowercase filter name such as backend or devops");
  }

  const liveUrl = cleanString(input.liveUrl, LIMITS.href, "liveUrl", false);
  if (liveUrl) {
    if (!/^https:\/\/[^\s]+$/.test(liveUrl)) throw badRequest("liveUrl must be an https URL");
    project.liveUrl = liveUrl;
  }

  project.highlights = cleanList(input.highlights, LIMITS.highlights, "highlights", (item) => {
    if (!item || typeof item !== "object") throw badRequest("each highlight must be an object");
    const highlight = {
      lead: cleanString(item.lead, LIMITS.lead, "highlight.lead", false),
      text: cleanString(item.text, LIMITS.text, "highlight.text", false),
    };
    if (!highlight.lead && !highlight.text) throw badRequest("a highlight needs lead or text");
    return highlight;
  });

  project.flow = cleanList(input.flow, LIMITS.flow, "flow", (step) =>
    cleanString(step, LIMITS.flowStep, "flow step", true)
  );

  project.tags = cleanList(input.tags, LIMITS.tags, "tags", (tag) =>
    cleanString(tag, LIMITS.tag, "tag", true)
  );

  project.links = cleanList(input.links, LIMITS.links, "links", (link) => {
    if (!link || typeof link !== "object") throw badRequest("each link must be an object");
    const href = cleanString(link.href, LIMITS.href, "link.href", true);
    if (!/^https:\/\/[^\s]+$/.test(href)) throw badRequest("link.href must be an https URL");
    return {
      label: cleanString(link.label, LIMITS.label, "link.label", true),
      href,
    };
  });

  return project;
}

function nextNumber(projects) {
  const numbers = projects
    .map((project) => parseInt(String(project.number || "0"), 10))
    .filter((value) => Number.isFinite(value));
  const highest = numbers.length ? Math.max.apply(null, numbers) : 0;
  return String(highest + 1).padStart(2, "0");
}

async function githubRequest(method, url, token, body) {
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "portfolio-projects-api",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error("GitHub rejected " + method + " " + url + " (" + response.status + "): " + detail);
  }

  return response.json();
}

function githubWrite({ token, repo, file, message }) {
  const base = "https://api.github.com/repos/" + repo + "/contents/" + file;

  return async function write(projects) {
    const current = await githubRequest("GET", base, token);
    const content = Buffer.from(JSON.stringify(projects, null, 2) + "\n", "utf8").toString("base64");

    await githubRequest("PUT", base, token, {
      message,
      content,
      sha: current.sha,
    });
  };
}

function createHandler(deps) {
  const read = deps.read;
  const write = deps.write;

  return async function handler(req, res) {
    const send = (status, payload) => {
      res.status(status).json(payload);
      return payload;
    };

    try {
      if (req.method === "GET") {
        const projects = await read();
        return send(200, { projects });
      }

      const expected = process.env.PROJECTS_API_SECRET;
      const given = req.headers && req.headers[SECRET_HEADER];

      if (!expected || !given || String(given) !== expected) {
        return send(401, { message: "Unauthorized" });
      }

      const projects = (await read()).slice();

      if (req.method === "POST") {
        const project = validateProject(req.body);
        project.number = nextNumber(projects);
        projects.push(project);
        await write(projects, "content: add project " + project.title);
        return send(201, { project });
      }

      if (req.method === "PUT" || req.method === "DELETE") {
        const number = String((req.query && req.query.number) || (req.body && req.body.number) || "");
        const index = projects.findIndex((project) => String(project.number) === number);

        if (index === -1) return send(404, { message: "No project numbered " + (number || "(none)") });

        if (req.method === "DELETE") {
          const [removed] = projects.splice(index, 1);
          await write(projects, "content: remove project " + removed.title);
          return send(200, { removed });
        }

        const project = validateProject(req.body);
        project.number = projects[index].number;
        projects[index] = project;
        await write(projects, "content: update project " + project.title);
        return send(200, { project });
      }

      return send(405, { message: "Method not allowed" });
    } catch (error) {
      const status = error.statusCode || 500;
      return send(status, { message: error.message });
    }
  };
}

const handler = createHandler({
  read: async () => require("../projects.json"),
  write: (projects, message) =>
    githubWrite({
      token: process.env.GITHUB_TOKEN,
      repo: REPO,
      file: FILE,
      message,
    })(projects),
});

module.exports = handler;
module.exports.createHandler = createHandler;
module.exports.validateProject = validateProject;
module.exports.nextNumber = nextNumber;
