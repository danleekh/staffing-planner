import AssignmentBlock from "./AssignmentBlock";
import { InitiativeBar } from "./types";

type InitiativeRowProps = {
  bar: InitiativeBar;
  weeks: string[];
  color: { bg: string; text: string };
  engineerSPPerWeek: number;
};

export default function InitiativeRow({
  bar,
  weeks,
  color,
  engineerSPPerWeek,
}: InitiativeRowProps) {
  const iniStartIdx = weeks.indexOf(bar.InitiativeStartWeek);
  const iniEndIdx = weeks.indexOf(bar.InitiativeEndWeek);
  const initiativeSpan = iniEndIdx - iniStartIdx + 1;

  if (iniStartIdx < 0) {
    return null; // Initiative not in visible weeks
  }

  return (
    <>
      {/* Initiative timeline row */}
      <tr style={{ height: "32px" }}>
        {/* Empty cells before initiative starts */}
        {iniStartIdx > 0 &&
          Array.from({ length: iniStartIdx }).map((_, idx) => (
            <td key={`empty-before-${idx}`}></td>
          ))}

        {/* Initiative bar spanning its full timeline */}
        <td
          colSpan={initiativeSpan}
          style={{
            padding: "4px",
            background: `${color.bg}20`, // 20 = 12.5% opacity
            borderLeft: `3px solid ${color.bg}`,
            borderRight: `3px solid ${color.bg}`,
          }}
        >
          <div
            style={{
              fontSize: "11px",
              fontWeight: 600,
              color: "#666",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {bar.InitiativeName}
            <span style={{ marginLeft: "8px", fontWeight: 400, opacity: 0.7 }}>
              {bar.InitiativeStartWeek} → {bar.InitiativeEndWeek} ({bar.InitiativeDuration} weeks, {bar.InitiativeTotalSP} SP)
            </span>
          </div>

          {/* Tooltip */}
          <div className="tooltip">
            <strong>{bar.InitiativeName}</strong>
            <br />
            <br />
            <strong>Initiative Timeline:</strong>
            <br />
            {bar.InitiativeStartWeek} → {bar.InitiativeEndWeek} (
            {bar.InitiativeDuration} weeks)
            <br />
            Total: {bar.InitiativeTotalSP} SP
          </div>
        </td>

        {/* Empty cells after initiative ends */}
        {iniEndIdx < weeks.length - 1 &&
          Array.from({ length: weeks.length - 1 - iniEndIdx }).map((_, idx) => (
            <td key={`empty-after-${idx}`}></td>
          ))}
      </tr>

      {/* Assignment row (thin line at bottom) */}
      <tr style={{ height: "12px" }}>
        <AssignmentBlock
          bar={bar}
          weeks={weeks}
          color={color}
          engineerSPPerWeek={engineerSPPerWeek}
        />
      </tr>
    </>
  );
}
