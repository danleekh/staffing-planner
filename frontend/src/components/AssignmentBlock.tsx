import { InitiativeBar } from "./types";

type AssignmentBlockProps = {
  bar: InitiativeBar;
  weeks: string[];
  color: { bg: string; text: string };
  engineerSPPerWeek: number;
};

export default function AssignmentBlock({
  bar,
  weeks,
  color,
  engineerSPPerWeek,
}: AssignmentBlockProps) {
  const assignStartIdx = weeks.indexOf(bar.AssignmentStartWeek);
  const assignEndIdx = weeks.indexOf(bar.AssignmentEndWeek);
  const assignmentSpan = assignEndIdx - assignStartIdx + 1;

  if (assignStartIdx < 0) {
    return null; // Assignment not in visible weeks
  }

  return (
    <>
      {/* Empty cells before assignment starts */}
      {assignStartIdx > 0 &&
        Array.from({ length: assignStartIdx }).map((_, idx) => (
          <td key={`empty-before-${idx}`}></td>
        ))}

      {/* Assignment cell with colspan */}
      <td
        colSpan={assignmentSpan}
        style={{
          padding: "2px 4px",
          verticalAlign: "bottom",
        }}
      >
        <div
          style={{
            background: color.bg,
            height: "8px",
            borderRadius: "2px",
            position: "relative",
          }}
          title={`${bar.InitiativeName} - ${Math.round(bar.AllocationPct * 100)}% (${Math.round(bar.TotalAllocatedSP)} SP)`}
        >
          {/* Tooltip */}
          <div className="tooltip">
            <strong>Assignment</strong>
            <br />
            <br />
            {bar.AssignmentStartWeek} → {bar.AssignmentEndWeek} (
            {bar.AssignmentDuration} weeks)
            <br />
            <br />
            <strong>Capacity:</strong>
            <br />
            {bar.AllocatedSPPerWeek} SP/week (
            {Math.round(bar.AllocationPct * 100)}% of {engineerSPPerWeek})
            <br />
            Total: {Math.round(bar.TotalAllocatedSP)} SP
          </div>
        </div>
      </td>

      {/* Empty cells after assignment ends */}
      {assignEndIdx < weeks.length - 1 &&
        Array.from({ length: weeks.length - 1 - assignEndIdx }).map((_, idx) => (
          <td key={`empty-after-${idx}`}></td>
        ))}
    </>
  );
}
