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
  const iniStartIdx = weeks.indexOf(bar.InitiativeStartWeek);
  const iniEndIdx = weeks.indexOf(bar.InitiativeEndWeek);
  const initiativeSpan = iniEndIdx - iniStartIdx + 1;

  if (iniStartIdx < 0) {
    return null; // Initiative not in visible weeks
  }

  // Calculate fill percentages for the assignment within the initiative
  const fillStartPct = (bar.OffsetFromStart / bar.InitiativeDuration) * 100;
  const fillWidthPct = (bar.AssignmentDuration / bar.InitiativeDuration) * 100;
  const isFullCoverage = bar.OffsetFromStart === 0 && bar.OffsetFromEnd === 0;

  return (
    <>
      {/* Empty cells before initiative starts */}
      {iniStartIdx > 0 &&
        Array.from({ length: iniStartIdx }).map((_, idx) => (
          <td key={`empty-before-${idx}`}></td>
        ))}

      {/* Assignment bar spanning the full initiative timeline */}
      <td
        colSpan={initiativeSpan}
        style={{
          padding: "2px 4px",
          verticalAlign: "bottom",
        }}
      >
        <div
          style={{
            background: isFullCoverage ? color.bg : `${color.bg}20`, // Light background if partial
            height: "8px",
            borderRadius: "2px",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Filled portion (assignment coverage) */}
          {!isFullCoverage && (
            <div
              style={{
                position: "absolute",
                left: `${fillStartPct}%`,
                top: 0,
                bottom: 0,
                width: `${fillWidthPct}%`,
                background: color.bg,
                borderRadius: "1px",
              }}
            />
          )}

          {/* Tooltip */}
          <div className="tooltip">
            <strong>Assignment</strong>
            <br />
            <br />
            <strong>Initiative:</strong> {bar.InitiativeStartWeek} → {bar.InitiativeEndWeek} (
            {bar.InitiativeDuration} weeks)
            <br />
            <strong>Assignment:</strong> {bar.AssignmentStartWeek} → {bar.AssignmentEndWeek} (
            {bar.AssignmentDuration} weeks)
            <br />
            <br />
            <strong>Capacity:</strong>
            <br />
            {bar.AllocatedSPPerWeek} SP/week (
            {Math.round(bar.AllocationPct * 100)}% of {engineerSPPerWeek})
            <br />
            Total: {Math.round(bar.TotalAllocatedSP)} SP
            <br />
            <br />
            <strong>Coverage:</strong>
            <br />
            {bar.OffsetFromStart > 0 && `Starts ${bar.OffsetFromStart} weeks after initiative`}
            {bar.OffsetFromStart === 0 && bar.OffsetFromEnd === 0 && "Full coverage"}
            {bar.OffsetFromStart === 0 && bar.OffsetFromEnd > 0 && "From start"}
            {bar.OffsetFromEnd > 0 && ` (ends ${bar.OffsetFromEnd} weeks before initiative)`}
          </div>
        </div>
      </td>

      {/* Empty cells after initiative ends */}
      {iniEndIdx < weeks.length - 1 &&
        Array.from({ length: weeks.length - 1 - iniEndIdx }).map((_, idx) => (
          <td key={`empty-after-${idx}`}></td>
        ))}
    </>
  );
}
