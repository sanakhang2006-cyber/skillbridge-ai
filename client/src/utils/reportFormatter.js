/**
 * Formats a skill list into human-readable lines with priority tags.
 * @param {Array<{ name: string, priority: string }>} skills
 * @param {string} emptyLabel
 * @returns {string[]}
 */
function formatSkillLines(skills, emptyLabel) {
  if (!Array.isArray(skills) || skills.length === 0) {
    return [`- ${emptyLabel}`];
  }
  return skills.map(
    (skill) => `- ${skill.name} [${String(skill.priority || "medium").toUpperCase()}]`
  );
}

/**
 * Formats the full SkillBridge AI analysis into a clean plain-text report
 * shared by both Copy Report and Download Report.
 * @param {object} result
 * @returns {string}
 */
export function formatAnalysisReport(result) {
  if (!result) {
    return "";
  }

  const lines = [
    "SKILLBRIDGE AI - SKILL GAP REPORT",
    "==================================",
    `Match Score: ${result.matchScore ?? 0}%`,
    "",
    "Matched Skills:",
    ...formatSkillLines(result.matchedSkills, "None"),
    "",
    "Missing Skills (by Priority):",
    ...formatSkillLines(result.missingSkills, "None"),
    "",
    "Learning Roadmap:",
  ];

  const roadmap = Array.isArray(result.roadmap) ? result.roadmap : [];
  if (roadmap.length === 0) {
    lines.push("- No roadmap steps available.");
  } else {
    roadmap.forEach((step, index) => {
      const stepNumber = step.step ?? index + 1;
      lines.push(`${stepNumber}. ${step.title}`);
      lines.push(`   ${step.description}`);
      if (step.project) {
        lines.push(`   Small Project: ${step.project.title}`);
        lines.push(`   ${step.project.description}`);
        if (
          Array.isArray(step.project.skillsCovered) &&
          step.project.skillsCovered.length > 0
        ) {
          lines.push(`   Skills Covered: ${step.project.skillsCovered.join(", ")}`);
        }
      }
      lines.push("");
    });
  }

  return lines.join("\n").trimEnd() + "\n";
}
