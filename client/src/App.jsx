import { useEffect, useRef, useState } from "react";
import { analyzeSkillGap } from "./api/analyzeClient.js";
import { MatchScoreCard } from "./components/MatchScoreCard.jsx";
import { RoadmapSection } from "./components/RoadmapSection.jsx";
import { SkillListSection } from "./components/SkillListSection.jsx";
import { SAMPLE_JOB } from "./constants/sampleJob.js";
import { formatAnalysisReport } from "./utils/reportFormatter.js";

function parseCommaSeparatedSkills(input) {
  return input
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
}

export default function App() {
  const [skillsInput, setSkillsInput] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  function resetCopyState() {
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopied(false);
  }

  function handleTrySample() {
    setSkillsInput(SAMPLE_JOB.skills);
    setJobDescription(SAMPLE_JOB.jobDescription);
    setError("");
    resetCopyState();
  }

  function handleClear() {
    setSkillsInput("");
    setJobDescription("");
    setResult(null);
    setError("");
    resetCopyState();
  }

  async function handleCopyReport() {
    if (!result) return;
    setError("");

    const reportText = formatAnalysisReport(result);
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      setError("Could not copy report to clipboard. Please check browser permissions.");
    }
  }

  function handleDownloadReport() {
    if (!result) return;
    const reportText = formatAnalysisReport(result);
    const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "skillbridge-report.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    resetCopyState();

    const parsedSkills = parseCommaSeparatedSkills(skillsInput);
    const trimmedDescription = jobDescription.trim();

    if (parsedSkills.length === 0) {
      setError("Please enter at least one skill separated by commas.");
      return;
    }

    if (!trimmedDescription) {
      setError("Please paste a job description to analyze.");
      return;
    }

    setLoading(true);
    try {
      const analysis = await analyzeSkillGap({
        skills: parsedSkills,
        jobDescription: trimmedDescription,
      });
      setResult(analysis);
    } catch (err) {
      setError(err.message || "Something went wrong while analyzing.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-shell">
      <header className="app-header">
        <div className="brand-pill">SkillBridge AI</div>
        <h1>Bridge the gap to your next role</h1>
        <p className="subtitle">Know your skill gap. Get your roadmap.</p>
        <p className="subtitle">
          Enter your current skills and a target job description to see your
          match score, prioritized gaps, and a hands‑on learning roadmap.
        </p>
        <div className="brand-pill">SkillBridge AI</div>
        <h1>Bridge the gap to your next role</h1>
        <p className="subtitle">
          Enter your current skills and a target job description to see your
          match score, prioritized gaps, and a hands-on learning roadmap.
        </p>
      </header>

      <main className="main-content">
        <form className="card form-card" onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <label htmlFor="skills-input" className="field-label">
              Your Skills <span className="hint">(comma separated)</span>
            </label>
            <input
              id="skills-input"
              type="text"
              className="text-input"
              placeholder="e.g. JavaScript, React, HTML, CSS, Git"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="job-description-input" className="field-label">
              Job Description
            </label>
            <textarea
              id="job-description-input"
              className="textarea-input"
              rows={6}
              placeholder="Paste the job description or required qualifications here..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <strong>Error:</strong> {error}
            </div>
          )}

          <div className="form-actions">
            <div className="secondary-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={handleTrySample}
                disabled={loading}
              >
                Try a sample job
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={handleClear}
                disabled={loading}
              >
                Clear
              </button>
            </div>

            <button
              type="submit"
              className="primary-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Analyzing...
                </>
              ) : (
                "Analyze"
              )}
            </button>
          </div>
        </form>

        {loading && (
          <section className="card loading-card" aria-live="polite">
            <div className="loading-spinner-lg" aria-hidden="true" />
            <div>
              <p className="loading-title">Analyzing your skill match...</p>
              <p className="loading-subtitle">
                Comparing your skills against the role and building your roadmap.
              </p>
            </div>
          </section>
        )}

        {!loading && result && (
          <div className="results-stack" aria-live="polite">
            <div className="results-toolbar">
              <div className="report-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleCopyReport}
                >
                  Copy report
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleDownloadReport}
                >
                  Download report
                </button>
              </div>
              {copied && (
                <span className="copied-note" role="status">
                  Copied!
                </span>
              )}
            </div>

            <MatchScoreCard
              matchScore={result.matchScore}
              requiredCount={result.requiredSkills?.length ?? 0}
              matchedCount={result.matchedSkills?.length ?? 0}
              missingCount={result.missingSkills?.length ?? 0}
            />

            <div className="skills-grid">
              <SkillListSection
                title="Matched Skills"
                skills={result.matchedSkills ?? []}
                emptyMessage="None of the listed skills matched the required qualifications."
                variant="matched"
              />
              <SkillListSection
                title="Missing Skills"
                skills={result.missingSkills ?? []}
                emptyMessage="No skill gaps found — you meet all listed requirements!"
                variant="missing"
              />
            </div>

            <RoadmapSection roadmap={result.roadmap ?? []} />
          </div>
        )}
      </main>
    </div>
  );
}
