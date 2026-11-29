import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { SYSTEM_INSTRUCTION } from "../src/services/geminiService.js";
import {
  computeMatchScore,
  parseAndValidateAnalysis,
  stripCodeFences,
} from "../src/utils/json.js";

describe("stripCodeFences", () => {
  it("strips ```json fences and surrounding whitespace", () => {
    const input = '  ```json\n{"matchScore": 80}\n```  ';
    assert.equal(stripCodeFences(input), '{"matchScore": 80}');
  });

  it("strips plain ``` fences", () => {
    const input = '```\n{"hello": "world"}\n```';
    assert.equal(stripCodeFences(input), '{"hello": "world"}');
  });

  it("leaves plain JSON untouched", () => {
    const input = '{"ok":true}';
    assert.equal(stripCodeFences(input), '{"ok":true}');
  });
});

describe("computeMatchScore", () => {
  it("computes the rounded percentage of requiredSkills in matchedSkills", () => {
    const required = [
      { name: "JavaScript" },
      { name: "React" },
      { name: "RESTful APIs" },
    ];
    const matched = [{ name: "javascript" }, { name: "React" }];
    assert.equal(computeMatchScore(required, matched), 67);
  });

  it("returns 0 when requiredSkills is empty", () => {
    assert.equal(computeMatchScore([], []), 0);
  });
});

describe("SYSTEM_INSTRUCTION", () => {
  it("instructs synonym matching and percentage-based matchScore", () => {
    assert.match(SYSTEM_INSTRUCTION, /JS.*JavaScript/i);
    assert.match(SYSTEM_INSTRUCTION, /ReactJS.*React/i);
    assert.match(SYSTEM_INSTRUCTION, /REST APIs.*RESTful APIs/i);
    assert.match(SYSTEM_INSTRUCTION, /percentage of "requiredSkills" that appear in "matchedSkills"/i);
  });
});

describe("parseAndValidateAnalysis", () => {
  const samplePayload = {
    requiredSkills: [
      { name: "Node.js", priority: "HIGH" },
      { name: "Docker", priority: "medium" },
    ],
    matchedSkills: [{ name: "Node.js", priority: "high" }],
    missingSkills: [{ name: "Docker", priority: "medium" }],
    matchScore: 72.4,
    roadmap: [
      {
        step: 1,
        title: "Containerize Node APIs",
        description: "Learn Dockerfiles and multi-stage builds.",
        project: {
          title: "Dockerized Express API",
          description: "Containerize an Express REST service with compose.",
          skillsCovered: ["Docker"],
        },
      },
      {
        step: 2,
        title: "CI Pipelines",
        description: "Automate testing on pull requests.",
        project: {
          title: "GitHub Actions Workflow",
          description: "Run tests and lint checks in CI.",
          skillsCovered: ["CI/CD"],
        },
      },
      {
        step: 3,
        title: "Caching Layer",
        description: "Use Redis for API response caching.",
        project: {
          title: "Rate-Limited Cache Service",
          description: "Add Redis caching to a search endpoint.",
          skillsCovered: ["Redis"],
        },
      },
      {
        step: 4,
        title: "Observability",
        description: "Add structured logging and health metrics.",
        project: {
          title: "Metrics Dashboard",
          description: "Emit Prometheus metrics from Express.",
          skillsCovered: ["Monitoring"],
        },
      },
    ],
  };

  it("parses fenced JSON, normalizes fields, and enforces exact matchScore percentage", () => {
    const fenced = "```json\n" + JSON.stringify(samplePayload) + "\n```";
    const result = parseAndValidateAnalysis(fenced);
    assert.equal(result.matchScore, 50);
    assert.equal(result.requiredSkills[0].priority, "high");
    assert.equal(result.roadmap.length, 4);
  });

  it("rejects roadmap with fewer than 4 steps", () => {
    const bad = { ...samplePayload, roadmap: samplePayload.roadmap.slice(0, 3) };
    assert.throws(() => parseAndValidateAnalysis(JSON.stringify(bad)), {
      code: "INVALID_AI_RESPONSE",
    });
  });

  it("rejects malformed JSON with INVALID_AI_JSON", () => {
    assert.throws(() => parseAndValidateAnalysis("```json\n{bad json\n```"), {
      code: "INVALID_AI_JSON",
    });
  });
});

describe("POST /analyze validation", () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("returns 400 when skills are missing", async () => {
    const res = await fetch(`${baseUrl}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobDescription: "Looking for React developer" }),
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error.code, "VALIDATION_ERROR");
  });

  it("returns 400 when jobDescription is missing", async () => {
    const res = await fetch(`${baseUrl}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skills: ["JavaScript"] }),
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error.code, "VALIDATION_ERROR");
  });

  it("returns 400 on malformed JSON body", async () => {
    const res = await fetch(`${baseUrl}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not-json",
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error.code, "INVALID_JSON");
  });

  it("returns 404 on unknown route", async () => {
    const res = await fetch(`${baseUrl}/unknown`);
    assert.equal(res.status, 404);
    const data = await res.json();
    assert.equal(data.error.code, "NOT_FOUND");
  });
});
