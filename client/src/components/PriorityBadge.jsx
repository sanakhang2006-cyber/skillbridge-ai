const PRIORITY_LABELS = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

/**
 * Renders a color-coded priority pill (high=red, medium=orange, low=green).
 * @param {{ priority: "high" | "medium" | "low" }} props
 */
export function PriorityBadge({ priority }) {
  const normalized = PRIORITY_LABELS[priority] ? priority : "medium";

  return (
    <span className={`priority-badge priority-${normalized}`}>
      {PRIORITY_LABELS[normalized]}
    </span>
  );
}
