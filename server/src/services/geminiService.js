import { GoogleGenAI } from "@google/genai";
import { config, getGeminiApiKey } from "../config/env.js";
import { AppError } from "../utils/errors.js";
import { parseAndValidateAnalysis } from "../utils/json.js";

export const SYSTEM_INSTRUCTION = `You are SkillBridge AI, an expert technical career advisor and curriculum designer.
Analyze the candidate's current skills against the target job description and return ONLY valid JSON with no markdown, no code fences, and no explanatory prose.

The JSON object MUST have this exact structure:
{
  "requiredSkills": [
    { "name": "string", "priority": "high" | "medium" | "low" }
  ],
  "matchedSkills": [
    { "name": "string", "priority": "high" | "medium" | "low" }
  ],
  "missingSkills": [
    { "name": "string", "priority": "high" | "medium" | "low" }
  ],
  "matchScore": number,
  "roadmap": [
    {
      "step": 1,
      "title": "string",
      "description": "string",
      "project": {
        "title": "string",
        "description": "string",
        "skillsCovered": ["string"]
      }
    }
  ]
}

Matching and Scoring Rules:
- Carefully extract every distinct technical skill, tool, language, framework, or core competency from the job description into "requiredSkills".
- Assign "priority" ("high", "medium", or "low") based on how central the skill is in the job description (core/must-have = "high", supporting = "medium", nice-to-have/bonus = "low").
- Compare the candidate's skills against "requiredSkills" carefully, counting close synonyms, abbreviations, version variants, and directly equivalent/related skills as a match. Examples:
  - "JS" matches "JavaScript"; "TS" matches "TypeScript"; "Py" matches "Python"
  - "ReactJS" / "React.js" matches "React"; "Node" / "NodeJS" matches "Node.js"; "ExpressJS" matches "Express"
  - "REST APIs" matches "RESTful APIs" or "REST"; "SQL" matches "SQL databases"; "Postgres" matches "PostgreSQL"
  - "Git" matches "Git version control"; "LLMs" matches "Large Language Models" or "LLM APIs"; "k8s" matches "Kubernetes"
- Partition "requiredSkills" cleanly: every item in "requiredSkills" MUST appear in EITHER "matchedSkills" OR "missingSkills" (never both, never omitted), using the exact same "name" and "priority" as in "requiredSkills".
- "matchScore" MUST be an integer from 0 to 100 equal to the exact percentage of "requiredSkills" that appear in "matchedSkills": Math.round((matchedSkills.length / requiredSkills.length) * 100), or 0 if "requiredSkills" is empty.
- "roadmap" MUST contain 4 or 5 ordered steps (step 1 to 4 or 5), prioritizing missing high- and medium-priority skills, and each step MUST include a concrete, small hands-on "project".
- Output ONLY raw JSON.`;

/**
 * Builds the user prompt sent to Gemini.
 * @param {{ skills: string[], jobDescription: string }} input
 * @returns {string}
 */
export function buildAnalysisPrompt({ skills, jobDescription }) {
  return `Candidate Current Skills:
${skills.map((skill) => `- ${skill}`).join("\n")}

Target Job Description:
${jobDescription}

Compare the candidate's skills carefully against the job's required skills (including close synonyms and related skills), partition requiredSkills into matchedSkills and missingSkills using identical names, compute matchScore as the exact percentage of requiredSkills in matchedSkills, and return ONLY the JSON analysis object.`;
}

/**
 * Maps errors thrown by the Gemini SDK to clear HTTP AppError instances.
 * @param {unknown} err
 * @returns {AppError}
 */
function mapGeminiError(err) {
  if (err instanceof AppError) {
    return err;
  }

  const status = typeof err?.status === "number" ? err.status : undefined;
  const rawMessage = typeof err?.message === "string" ? err.message : "";

  if (status === 401 || status === 403 || /api key|unauthorized|permission/i.test(rawMessage)) {
    return new AppError(
      "Gemini API authentication failed. Please verify your GEMINI_API_KEY configuration.",
      502,
      "GEMINI_AUTH_ERROR"
    );
  }

  if (status === 429 || /rate limit|quota|resource_exhausted/i.test(rawMessage)) {
    return new AppError(
      "Gemini API rate limit or quota exceeded. Please try again shortly.",
      429,
      "GEMINI_RATE_LIMITED"
    );
  }

  if (status === 404 || /model.*not found/i.test(rawMessage)) {
    return new AppError(
      `Configured Gemini model "${config.geminiModel}" is unavailable or not found.`,
      502,
      "GEMINI_MODEL_UNAVAILABLE"
    );
  }

  if (status === 503 || /unavailable|capacity|overloaded/i.test(rawMessage)) {
    return new AppError(
      "Gemini service is temporarily unavailable. Please try again shortly.",
      503,
      "GEMINI_UNAVAILABLE"
    );
  }

  return new AppError(
    "Failed to generate skill analysis from Gemini.",
    502,
    "GEMINI_UPSTREAM_ERROR",
    rawMessage ? { reason: rawMessage } : undefined
  );
}

/**
 * Calls Gemini to analyze the gap between user skills and a job description.
 * @param {{ skills: string[], jobDescription: string }} input
 */
export async function analyzeSkillGap(input) {
  const apiKey = getGeminiApiKey();
  const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });

  let response;
  try {
    response = await ai.models.generateContent({
      model: config.geminiModel,
      contents: buildAnalysisPrompt(input),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });
  } catch (err) {
    throw mapGeminiError(err);
  }

  return parseAndValidateAnalysis(response?.text ?? "");
}
