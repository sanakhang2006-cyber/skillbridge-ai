/**
 * Displays the overall match score (0-100) with a visual progress bar and summary counts.
 */
export function MatchScoreCard({
  matchScore,
  requiredCount,
  matchedCount,
  missingCount,
}) {
  const clampedScore = Math.max(0, Math.min(100, Number(matchScore) || 0));

  let scoreTone = "score-low";
  if (clampedScore >= 75) {
    scoreTone = "score-high";
  } else if (clampedScore >= 45) {
    scoreTone = "score-medium";
  }

  return (
    <section className="card score-card" aria-label="Match score summary">
      <div className="score-header">
        <div>
          <p className="eyebrow">Overall Readiness</p>
          <h2 className="section-title">Skill Match Score</h2>
        </div>
        <div className={`score-value ${scoreTone}`}>{clampedScore}%</div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={clampedScore}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`progress-fill ${scoreTone}`}
          style={{ width: `${clampedScore}%` }}
        />
      </div>

      <div className="score-stats">
        <div className="stat-item">
          <span className="stat-number">{requiredCount}</span>
          <span className="stat-label">Required</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">{matchedCount}</span>
          <span className="stat-label">Matched</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">{missingCount}</span>
          <span className="stat-label">Missing</span>
        </div>
      </div>
    </section>
  );
}
