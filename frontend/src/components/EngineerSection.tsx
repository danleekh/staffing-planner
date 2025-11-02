import InitiativeRow from "./InitiativeRow";
import { EngineerInfo, InitiativeBar, EngineerTotal } from "./types";

type EngineerSectionProps = {
  engineer: EngineerInfo;
  bars: InitiativeBar[];
  weeks: string[];
  colorMap: Record<string, { bg: string; text: string }>;
  total?: EngineerTotal;
};

export default function EngineerSection({
  engineer,
  bars,
  weeks,
  colorMap,
  total,
}: EngineerSectionProps) {
  if (bars.length === 0) {
    return null;
  }

  return (
    <>
      {/* Engineer header row */}
      <tr style={{ background: "#f8f9fa", borderTop: "2px solid #ddd" }}>
        <td
          colSpan={weeks.length}
          style={{
            padding: "12px 16px",
            fontWeight: 600,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span style={{ fontSize: "16px", color: "#2c3e50" }}>
                {engineer.Name}
              </span>
              <span style={{ marginLeft: "12px", fontSize: "13px", color: "#666", fontWeight: 400 }}>
                {engineer.CapacityName} · {engineer.SPPerWeek} SP/wk
              </span>
              <span style={{ marginLeft: "12px", fontSize: "13px", color: "#666", fontWeight: 400 }}>
                Team: {engineer.TeamName}
              </span>
            </div>
            <div style={{ fontSize: "13px", color: "#666", fontWeight: 400, display: "flex", gap: "16px" }}>
              <span>{bars.length} {bars.length === 1 ? "initiative" : "initiatives"}</span>
              {total && (
                <>
                  <span>·</span>
                  <span>{total.WeeksWithWork} weeks</span>
                  <span>·</span>
                  <span>{Math.round(total.TotalSP)} SP total</span>
                  <span>·</span>
                  <span>{Math.round(total.AverageAllocation * 100)}% avg allocation</span>
                </>
              )}
            </div>
          </div>
        </td>
      </tr>

      {/* Initiative rows for this engineer */}
      {bars.map((bar, idx) => {
        const color = colorMap[bar.InitiativeID] || { bg: "#ccc", text: "#000" };
        return (
          <InitiativeRow
            key={`${bar.InitiativeID}-${idx}`}
            bar={bar}
            weeks={weeks}
            color={color}
            engineerSPPerWeek={engineer.SPPerWeek}
          />
        );
      })}

      {/* Spacing row after engineer section */}
      <tr style={{ height: "8px" }}>
        <td colSpan={weeks.length} style={{ background: "#fff", borderBottom: "1px solid #eee" }}></td>
      </tr>
    </>
  );
}
