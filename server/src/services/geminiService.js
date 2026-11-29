import { GoogleGenAI } from "@google/genai";
import { config, getGeminiApiKey } from "../config/env.js";
import { AppError } from "../utils/errors.js";
import { parseAndValidateAnalysis } from "../utils/json.js";

const SYSTEM_INSTRUCTION = `You are SkillBridge AI, an expert technical career advisor and curriculum designer.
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

Rules:
- "priority" MUST be one of "high", "medium", or "low" based on importance in the job description.
- "matchScore" MUST be an integer from 0 to 100 reflecting how well the candidate's skills match the job requirements. It should be calculated as the percentage of requiredSkills that appear in matchedSkills (synonyms count as matches).
- Synonyms should be treated as matches (e.g., "Node.js" matches "Node JS").
- "roadmap" MUST contain 4 or 5 ordered steps (step 1 to 4 or 5), prioritizing missing high/medium-priority skills, and each step MUST include a concrete, small hands-on "project".
- Output ONLY raw JSON.`;

/**
 * Builds the user prompt sent to Gemini.
 * @param {{ skills: string[], jobDescription: string }} input
 * @returns {string}
 */
function buildAnalysisPrompt({ skills, jobDescription }) {
  return `Candidate Current Skills:
${skills.map((skill) => `- ${skill}`).join("\n")}

Target Job Description:
${jobDescription}

Return ONLY the JSON analysis object.`;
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

  // Parse raw JSON from Gemini
  const rawResult = parseAndValidateAnalysis(response?.text ?? "");

  // Compute matchScore as percentage of requiredSkills that appear in matchedSkills (case‑insensitive).
  // Simple synonym handling: treat hyphens/underscores and spaces as equivalent.
  const required = rawResult.requiredSkills || [];
  const matched = rawResult.matchedSkills || [];
  const normalize = (str) => str.replace(/[\s_-]+/g, "").toLowerCase();
  const requiredNorm = required.map((s) => normalize(s.name));
  const matchedNormSet = new Set(matched.map((s) => normalize(s.name)));
  const matchedCount = requiredNorm.reduce((cnt, name) => (matchedNormSet.has(name) ? cnt + 1 : cnt), 0);
  const calcScore = required.length > 0 ? Math.round((matchedCount / required.length) * 100) : 0;
  rawResult.matchScore = calcScore;

  return rawResult;
}

