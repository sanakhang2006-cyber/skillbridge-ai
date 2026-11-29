import { Router } from "express";
import { analyzeSkillGap } from "../services/geminiService.js";
import { AppError } from "../utils/errors.js";

const router = Router();

/**
 * Normalizes `skills` input (array of strings or comma/newline-separated string).
 * @param {unknown} skills
 * @returns {string[]}
 */
function normalizeSkillsInput(skills) {
  if (Array.isArray(skills)) {
    return skills
      .filter((item) => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof skills === "string") {
    return skills
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

router.post("/", async (req, res) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    throw new AppError(
      "Request body must be a JSON object containing skills and jobDescription.",
      400,
      "INVALID_REQUEST_BODY"
    );
  }

  const { skills, jobDescription } = req.body;
  const normalizedSkills = normalizeSkillsInput(skills);

  if (normalizedSkills.length === 0) {
    throw new AppError(
      'Field "skills" is required and must be a non-empty array of strings or comma-separated string.',
      400,
      "VALIDATION_ERROR"
    );
  }

  if (typeof jobDescription !== "string" || !jobDescription.trim()) {
    throw new AppError(
      'Field "jobDescription" is required and must be a non-empty string.',
      400,
      "VALIDATION_ERROR"
    );
  }

  const analysis = await analyzeSkillGap({
    skills: normalizedSkills,
    jobDescription: jobDescription.trim(),
  });

  res.status(200).json(analysis);
});

export default router;
