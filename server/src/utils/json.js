import { AppError } from "./errors.js";

const VALID_PRIORITIES = new Set(["high", "medium", "low"]);

/**
 * Removes surrounding markdown code fences (e.g. ```json ... ```) from a model response.
 * @param {string} rawText
 * @returns {string}
 */
export function stripCodeFences(rawText) {
  if (typeof rawText !== "string") {
    return "";
  }

  let cleaned = rawText.trim();

  // Strip a full fenced block if the response starts and ends with ```
  const fencedMatch = cleaned.match(/^```(?:json|JSON)?\s*\r?\n?([\s\S]*?)\r?\n?```\s*$/);
  if (fencedMatch) {
    cleaned = fencedMatch[1].trim();
  } else {
    // Fallback: remove stray leading or trailing fence lines
    cleaned = cleaned
      .replace(/^```(?:json|JSON)?\s*\r?\n?/, "")
      .replace(/\r?\n?```\s*$/, "")
      .trim();
  }

  return cleaned;
}

/**
 * Normalizes a skill list array ensuring each entry has { name, priority }.
 * @param {unknown} list
 * @param {string} fieldName
 * @returns {Array<{ name: string, priority: "high" | "medium" | "low" }>}
 */
function normalizeSkillList(list, fieldName) {
  if (!Array.isArray(list)) {
    throw new AppError(
      `Gemini returned an invalid "${fieldName}" field: expected an array.`,
      502,
      "INVALID_AI_RESPONSE"
    );
  }

  return list.map((item, index) => {
    if (!item || typeof item !== "object" || typeof item.name !== "string" || !item.name.trim()) {
      throw new AppError(
        `Gemini returned an invalid skill entry at ${fieldName}[${index}].`,
        502,
        "INVALID_AI_RESPONSE"
      );
    }

    const rawPriority = typeof item.priority === "string" ? item.priority.trim().toLowerCase() : "";
    const priority = VALID_PRIORITIES.has(rawPriority) ? rawPriority : "medium";

    return {
      name: item.name.trim(),
      priority,
    };
  });
}

/**
 * Normalizes the 4-5 step learning roadmap, ensuring each step includes a small project.
 * @param {unknown} roadmap
 */
function normalizeRoadmap(roadmap) {
  if (!Array.isArray(roadmap) || roadmap.length < 4 || roadmap.length > 5) {
    throw new AppError(
      "Gemini returned an invalid roadmap: expected 4 to 5 steps.",
      502,
      "INVALID_AI_RESPONSE"
    );
  }

  return roadmap.map((entry, index) => {
    if (!entry || typeof entry !== "object") {
      throw new AppError(
        `Gemini returned an invalid roadmap entry at roadmap[${index}].`,
        502,
        "INVALID_AI_RESPONSE"
      );
    }

    const title = typeof entry.title === "string" ? entry.title.trim() : "";
    const description = typeof entry.description === "string" ? entry.description.trim() : "";
    const project = entry.project;

    if (!title || !description) {
      throw new AppError(
        `Roadmap step ${index + 1} is missing a title or description.`,
        502,
        "INVALID_AI_RESPONSE"
      );
    }

    if (
      !project ||
      typeof project !== "object" ||
      typeof project.title !== "string" ||
      !project.title.trim() ||
      typeof project.description !== "string" ||
      !project.description.trim()
    ) {
      throw new AppError(
        `Roadmap step ${index + 1} is missing a valid small project.`,
        502,
        "INVALID_AI_RESPONSE"
      );
    }

    const skillsCovered = Array.isArray(project.skillsCovered)
      ? project.skillsCovered.filter((s) => typeof s === "string" && s.trim()).map((s) => s.trim())
      : [];

    return {
      step: typeof entry.step === "number" && Number.isFinite(entry.step) ? entry.step : index + 1,
      title,
      description,
      project: {
        title: project.title.trim(),
        description: project.description.trim(),
        skillsCovered,
      },
    };
  });
}

/**
 * Computes matchScore as the rounded percentage of requiredSkills present in matchedSkills.
 * @param {Array<{ name: string }>} requiredSkills
 * @param {Array<{ name: string }>} matchedSkills
 * @returns {number}
 */
export function computeMatchScore(requiredSkills, matchedSkills) {
  if (!Array.isArray(requiredSkills) || requiredSkills.length === 0) {
    return 0;
  }

  const matchedNames = new Set(
    matchedSkills.map((skill) => skill.name.trim().toLowerCase())
  );

  const matchedCount = requiredSkills.filter((skill) =>
    matchedNames.has(skill.name.trim().toLowerCase())
  ).length;

  return Math.round((matchedCount / requiredSkills.length) * 100);
}

/**
 * Strips code fences, parses JSON, and validates the SkillBridge analysis schema.
 * @param {string} rawText
 */
export function parseAndValidateAnalysis(rawText) {
  const cleaned = stripCodeFences(rawText);
  if (!cleaned) {
    throw new AppError("Gemini returned an empty response.", 502, "EMPTY_AI_RESPONSE");
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    throw new AppError(
      "Failed to parse Gemini response as valid JSON.",
      502,
      "INVALID_AI_JSON",
      { parseError: err.message }
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new AppError("Gemini response JSON must be an object.", 502, "INVALID_AI_RESPONSE");
  }

  const rawScore = Number(parsed.matchScore);
  if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > 100) {
    throw new AppError(
      "Gemini returned an invalid matchScore: expected a number between 0 and 100.",
      502,
      "INVALID_AI_RESPONSE"
    );
  }

  const requiredSkills = normalizeSkillList(parsed.requiredSkills, "requiredSkills");
  const matchedSkills = normalizeSkillList(parsed.matchedSkills, "matchedSkills");
  const missingSkills = normalizeSkillList(parsed.missingSkills, "missingSkills");

  return {
    requiredSkills,
    matchedSkills,
    missingSkills,
    matchScore: computeMatchScore(requiredSkills, matchedSkills),
    roadmap: normalizeRoadmap(parsed.roadmap),
  };
}
