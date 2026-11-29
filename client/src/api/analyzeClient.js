const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

/**
 * Calls POST /analyze with the user's skills and target job description.
 * @param {{ skills: string[], jobDescription: string }} payload
 */
export async function analyzeSkillGap({ skills, jobDescription }) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ skills, jobDescription }),
    });
  } catch {
    throw new Error(
      "Could not connect to the backend server. Please ensure it is running on http://localhost:3001."
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON response fallback handled below
  }

  if (!response.ok) {
    const message =
      data?.error?.message ||
      `Analysis request failed with status ${response.status}.`;
    throw new Error(message);
  }

  return data;
}
