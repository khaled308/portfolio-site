const test = require("node:test");
const assert = require("node:assert/strict");

process.env.PROJECTS_API_SECRET = "test-secret";

const { createHandler } = require("../api/projects.js");

const fixture = () => [
  {
    number: "01",
    category: "backend",
    type: "Backend API",
    title: "Existing project",
    subtitle: "Something that is already on the page.",
    description: "A project that exists before the test writes anything.",
    highlights: [],
    flow: [],
    tags: [],
    links: [],
  },
];

function makeHandler(overrides = {}) {
  const state = { projects: fixture(), writes: [] };
  const handler = createHandler({
    read: async () => state.projects,
    write: async (projects, message) => {
      state.writes.push({ projects: JSON.parse(JSON.stringify(projects)), message });
      state.projects = projects;
    },
    ...overrides,
  });
  return { handler, state };
}

function makeRes() {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

const validProject = {
  title: "New project",
  type: "Backend",
  category: "backend",
  subtitle: "A short line about it.",
  description: "A longer description of what it does and why it exists.",
  highlights: [{ lead: "Fast", text: "answers in under a second" }],
  flow: ["Client", "API", "Database"],
  tags: ["TypeScript"],
  links: [{ label: "Repository", href: "https://github.com/khaled308/example" }],
};

test("a write without the secret is rejected and changes nothing", async () => {
  const { handler, state } = makeHandler();
  const res = makeRes();

  await handler({ method: "POST", headers: {}, body: validProject }, res);

  assert.equal(res.statusCode, 401);
  assert.equal(state.writes.length, 0);
});

test("a malformed project is rejected", async () => {
  const { handler, state } = makeHandler();

  const missingTitle = makeRes();
  await handler(
    { method: "POST", headers: { "x-api-secret": "test-secret" }, body: { ...validProject, title: "" } },
    missingTitle
  );
  assert.equal(missingTitle.statusCode, 400);

  const markup = makeRes();
  await handler(
    {
      method: "POST",
      headers: { "x-api-secret": "test-secret" },
      body: { ...validProject, description: "hello <script>alert(1)</script>" },
    },
    markup
  );
  assert.equal(markup.statusCode, 400);

  const badLink = makeRes();
  await handler(
    {
      method: "POST",
      headers: { "x-api-secret": "test-secret" },
      body: { ...validProject, links: [{ label: "x", href: "javascript:alert(1)" }] },
    },
    badLink
  );
  assert.equal(badLink.statusCode, 400);

  assert.equal(state.writes.length, 0);
});

test("a valid write lands in the file with the next number", async () => {
  const { handler, state } = makeHandler();
  const res = makeRes();

  await handler({ method: "POST", headers: { "x-api-secret": "test-secret" }, body: validProject }, res);

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.project.number, "02");
  assert.equal(state.writes.length, 1);
  assert.equal(state.writes[0].projects.length, 2);
  assert.equal(state.writes[0].projects[1].title, "New project");
});

test("the list is public", async () => {
  const { handler } = makeHandler();
  const res = makeRes();

  await handler({ method: "GET", headers: {} }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.projects.length, 1);
});

test("updating a project that does not exist is refused", async () => {
  const { handler, state } = makeHandler();
  const res = makeRes();

  await handler(
    { method: "PUT", headers: { "x-api-secret": "test-secret" }, query: { number: "99" }, body: validProject },
    res
  );

  assert.equal(res.statusCode, 404);
  assert.equal(state.writes.length, 0);
});
