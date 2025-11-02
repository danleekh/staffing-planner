import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { GetEngineerScheduleView } from "../wailsjs/go/backend/App";
import { initiativeColors } from "./colors";
import InitiativesFilter from "./InitiativesFilter";
import EngineerSection from "./components/EngineerSection";
import TimelineHeader from "./components/TimelineHeader";
import GrandTotalsFooter from "./components/GrandTotalsFooter";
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
          <GrandTotalsFooter
            weeks={weeks}
            weeklyTotals={data.WeeklyTotals || []}
            engineerCount={filteredRows.length}
          />
        </table>
      </div>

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
