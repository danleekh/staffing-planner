import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { GetEngineerScheduleView } from "../wailsjs/go/backend/App";
import { initiativeColors } from "./colors";
import InitiativesFilter from "./InitiativesFilter";
import EngineerSection from "./components/EngineerSection";
import TimelineHeader from "./components/TimelineHeader";
import { InitiativeBar, EngineerInfo, InitiativeID, WeekISO, EngineerID, WeeklyTotal, EngineerTotal } from "./components/types";

interface EngineerRow {
  Engineer: EngineerInfo;
  InitiativeBars: InitiativeBar[];
}

interface EngineerScheduleView {
  Weeks: WeekISO[];
  Engineers: EngineerInfo[];
  EngineerRows: EngineerRow[];
  EngineerTotals: Record<EngineerID, EngineerTotal>;
  WeeklyTotals: WeeklyTotal[];
}

export default function EngineerInitiativeView() {
  const [data, setData] = useState<EngineerScheduleView | null>(null);
  const [selectedInitiatives, setSelectedInitiatives] = useState<Set<InitiativeID>>(new Set());

  useEffect(() => {
    GetEngineerScheduleView()
      .then((data) => {
        console.log("📊 EngineerInitiativeView: Data received:", data);
        console.log("  Weeks:", data.Weeks?.length);
        console.log("  Rows:", data.EngineerRows?.length);
        setData(data);
      })
      .catch((err) => {
        console.error("❌ Error loading data:", err);
      });
  }, []);

  const weeks = data?.Weeks ?? [];
  const rows = data?.EngineerRows ?? [];

  // Build initiatives list and color map
  const { initiatives, iniColors } = useMemo(() => {
    const initiativesMap: Record<InitiativeID, {
      ID: InitiativeID;
      Name: string;
      PlannedStart: string;
      PlannedEnd: string;
      TotalStoryPts: number;
    }> = {};
    const colors: Record<InitiativeID, typeof initiativeColors[0]> = {};
    let colorIdx = 0;

    rows.forEach((row) => {
      row.InitiativeBars.forEach((bar) => {
        if (!initiativesMap[bar.InitiativeID]) {
          initiativesMap[bar.InitiativeID] = {
            ID: bar.InitiativeID,
            Name: bar.InitiativeName,
            PlannedStart: bar.InitiativeStartWeek,
            PlannedEnd: bar.InitiativeEndWeek,
            TotalStoryPts: bar.InitiativeTotalSP,
          };
          colors[bar.InitiativeID] = initiativeColors[colorIdx % initiativeColors.length];
          colorIdx++;
        }
      });
    });

    return {
      initiatives: Object.values(initiativesMap).sort((a, b) => a.Name.localeCompare(b.Name)),
      iniColors: colors,
    };
  }, [rows]);

  // Initialize selected initiatives when data loads
  useEffect(() => {
    if (initiatives.length > 0 && selectedInitiatives.size === 0) {
      setSelectedInitiatives(new Set(initiatives.map((i) => i.ID)));
    }
  }, [initiatives, selectedInitiatives.size]);

  // Filter rows based on selected initiatives
  const filteredRows = useMemo(() => {
    const shouldShowAll = selectedInitiatives.size === 0;
    
    return rows.map((row) => ({
      Engineer: row.Engineer,
      InitiativeBars: row.InitiativeBars.filter((bar) => 
        shouldShowAll || selectedInitiatives.has(bar.InitiativeID)
      ),
    })).filter((row) => row.InitiativeBars.length > 0);
  }, [rows, selectedInitiatives]);

  // Early return AFTER all hooks
  if (!data) {
    return <div className="wrap">Loading...</div>;
  }

  return (
    <div className="wrap">
      <h2>Engineers & Initiatives</h2>

      <InitiativesFilter
        initiatives={initiatives}
        colorMap={iniColors}
        selectedIds={selectedInitiatives}
        onSelectionChange={setSelectedInitiatives}
      />

      <div className="table-wrap">
        <table className="schedule">
          <TimelineHeader weeks={weeks} />
          <tbody>
            {filteredRows.map((row) => (
              <EngineerSection
                key={row.Engineer.ID}
                engineer={row.Engineer}
                bars={row.InitiativeBars}
                weeks={weeks}
                colorMap={iniColors}
                total={data.EngineerTotals?.[row.Engineer.ID]}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Grand Total Footer - Fixed at bottom */}
      {data.WeeklyTotals && (
        <div
          style={{
            position: "sticky",
            bottom: 0,
            left: 0,
            right: 0,
            background: "#fff",
            borderTop: "2px solid #ddd",
            boxShadow: "0 -2px 8px rgba(0,0,0,0.08)",
            zIndex: 100,
            padding: "8px 12px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#2c3e50" }}>
              Grand Totals
            </div>
            <div style={{ fontSize: "11px", color: "#666" }}>
              {filteredRows.length} {filteredRows.length === 1 ? "engineer" : "engineers"}
            </div>
          </div>
          
          <div style={{
            overflowX: "auto",
            overflowY: "hidden",
            maxHeight: "60px",
          }}>
            <div style={{
              display: "flex",
              gap: "6px",
              minWidth: "fit-content",
            }}>
              {data.WeeklyTotals.map((total) => (
                <div
                  key={total.Week}
                  style={{
                    minWidth: "55px",
                    padding: "4px 6px",
                    background: total.TotalSP > 0 ? "#e3f2fd" : "#f5f5f5",
                    borderRadius: "3px",
                    textAlign: "center",
                    fontSize: "10px",
                  }}
                >
                  <div style={{ fontWeight: 600, color: "#1976d2", fontSize: "9px" }}>
                    {total.Week.replace("2025-", "")}
                  </div>
                  <div style={{ color: "#666", marginTop: "1px", fontSize: "11px", fontWeight: 600 }}>
                    {Math.round(total.TotalSP)}
                  </div>
                  <div style={{ color: "#999", fontSize: "9px" }}>
                    {Math.round(total.AllocationPct * 100)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {filteredRows.length === 0 && (
        <div style={{
          textAlign: "center",
          padding: "40px",
          color: "#999",
          fontStyle: "italic",
        }}>
          No engineers with selected initiatives
        </div>
      )}
    </div>
  );
}
