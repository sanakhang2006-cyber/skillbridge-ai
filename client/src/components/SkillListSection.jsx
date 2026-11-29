import { PriorityBadge } from "./PriorityBadge.jsx";

/**
 * Reusable section for displaying a categorized list of skills with priority badges.
 */
export function SkillListSection({ title, skills, emptyMessage, variant }) {
  return (
    <section className={`card skill-card skill-card-${variant}`}>
      <div className="skill-card-header">
        <h2 className="section-title">{title}</h2>
        <span className="count-pill">{skills.length}</span>
      </div>

      {skills.length === 0 ? (
        <p className="empty-text">{emptyMessage}</p>
      ) : (
        <ul className="skill-list">
          {skills.map((skill, index) => (
            <li key={`${skill.name}-${index}`} className="skill-item">
              <span className="skill-name">{skill.name}</span>
              <PriorityBadge priority={skill.priority} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
