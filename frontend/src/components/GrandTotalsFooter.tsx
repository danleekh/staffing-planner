import { WeeklyTotal } from "./types";

type GrandTotalsFooterProps = {
  weeks: string[];
  weeklyTotals: WeeklyTotal[];
  engineerCount: number;
};

export default function GrandTotalsFooter({
  weeks,
  weeklyTotals,
  engineerCount,
}: GrandTotalsFooterProps) {
  // Create a map for quick lookup
  const totalsMap = new Map(weeklyTotals.map((t) => [t.Week, t]));

  return (
    <tfoot>
      <tr>
        {weeks.map((week) => {
          const total = totalsMap.get(week);
          const hasSP = total && total.TotalSP > 0;

          return (
            <td
              key={week}
              style={{
                background: hasSP ? "#e3f2fd" : "#f5f5f5",
                textAlign: "center",
                verticalAlign: "middle",
                padding: "6px 4px",
                fontSize: "10px",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <div
                  style={{
                    fontWeight: 600,
                    color: hasSP ? "#1976d2" : "#999",
                    fontSize: "11px",
                  }}
                >
                  {total ? Math.round(total.TotalSP) : 0}
                </div>
                <div style={{ color: "#999", fontSize: "9px" }}>
                  {total ? `${Math.round(total.AllocationPct * 100)}%` : "0%"}
                </div>
              </div>
            </td>
          );
        })}
      </tr>
    </tfoot>
  );
}
