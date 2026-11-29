/**
 * Displays the 4-5 step learning roadmap and each step's hands-on mini project.
 */
export function RoadmapSection({ roadmap }) {
  if (!Array.isArray(roadmap) || roadmap.length === 0) {
    return null;
  }

  return (
    <section className="card roadmap-card">
      <div className="roadmap-header">
        <div>
          <p className="eyebrow">Action Plan</p>
          <h2 className="section-title">Learning Roadmap</h2>
        </div>
        <span className="count-pill">{roadmap.length} Steps</span>
      </div>

      <ol className="roadmap-list">
        {roadmap.map((item, index) => (
          <li key={`${item.step ?? index}-${item.title}`} className="roadmap-step">
            <div className="step-badge" aria-hidden="true">
              {item.step ?? index + 1}
            </div>
            <div className="step-content">
              <h3 className="step-title">{item.title}</h3>
              <p className="step-description">{item.description}</p>

              {item.project && (
                <div className="project-box">
                  <p className="project-label">Small Project</p>
                  <h4 className="project-title">{item.project.title}</h4>
                  <p className="project-description">
                    {item.project.description}
                  </p>
                  {Array.isArray(item.project.skillsCovered) &&
                    item.project.skillsCovered.length > 0 && (
                      <div className="project-tags">
                        {item.project.skillsCovered.map((tag) => (
                          <span key={tag} className="project-tag">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
