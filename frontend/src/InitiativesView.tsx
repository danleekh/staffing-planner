import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { GetInitiativesView } from "../wailsjs/go/backend/App";
import { initiativeColors } from "./colors";
import InitiativesFilter from "./InitiativesFilter";
import ScheduleTable, { ScheduleRow } from "./ScheduleTable";
import { calculateCapacityMetrics } from "./scheduleUtils";

type WeekISO = string;
type InitiativeID = string;
type EngineerID = string;

type Initiative = {
  ID: InitiativeID;
  Name: string;
  PlannedStart: string;
  PlannedEnd: string;
  HardStart?: string | null;
  HardDeadline?: string | null;
  TotalStoryPts: number;
};

type Engineer = {
  ID: EngineerID;
  Name: string;
  CapacityName: string;
  SPPerWeek: number;
  Competencies: string[];
};

type InitiativeCell = {
  Week: WeekISO;
  Span: number;
  HasEngineers: boolean;
  EngineerIDs: EngineerID[];
};

type InitiativeRow = {
  Initiative: Initiative;
  Cells: InitiativeCell[];
};

type InitiativesPage = {
  Weeks: WeekISO[];
  Rows: InitiativeRow[];
  Engineers: Record<EngineerID, Engineer>;
};

export default function InitiativesView() {
  const [data, setData] = useState<InitiativesPage | null>(null);
  const [openInitiative, setOpenInitiative] = useState<Initiative | null>(null);
  const [selectedInitiatives, setSelectedInitiatives] = useState<Set<InitiativeID>>(new Set());

  useEffect(() => {
    GetInitiativesView().then(setData).catch(console.error);
  }, []);

  const weeks = data?.Weeks ?? [];
  const rows = data?.Rows ?? [];
  const engineers = data?.Engineers ?? {};

  // Initialize selected initiatives when data loads
  const allInitiatives = useMemo(() => 
    rows.map(r => r.Initiative).sort((a, b) => a.Name.localeCompare(b.Name)),
    [rows]
  );

  useEffect(() => {
    if (allInitiatives.length > 0 && selectedInitiatives.size === 0) {
      setSelectedInitiatives(new Set(allInitiatives.map(i => i.ID)));
    }
  }, [allInitiatives]);

  // Map initiatives to colors
  const iniColors = useMemo(() => {
    const map: Record<InitiativeID, typeof initiativeColors[0]> = {};
    rows.forEach((r, i) => {
      map[r.Initiative.ID] = initiativeColors[i % initiativeColors.length];
    });
    return map;
  }, [rows]);

  // Filter rows to only show selected initiatives
  const filteredRows = useMemo(() => {
    return rows.filter((row) => selectedInitiatives.has(row.Initiative.ID));
  }, [rows, selectedInitiatives]);

  // Convert to generic schedule table format
  const scheduleRows: ScheduleRow<Initiative, InitiativeCell>[] = useMemo(() => {
    return filteredRows.map((row) => ({
      RowData: row.Initiative,
      Cells: row.Cells.map((cell) => ({
        Week: cell.Week,
        Span: cell.Span,
        HasBar: cell.HasEngineers,
        Data: cell,
      })),
    }));
  }, [filteredRows]);

  // Calculate capacity metrics (planned and available)
  const capacityMetrics = useMemo(() => {
    // Convert rows to a format that has base capacity per row
    const allRowsWithCapacity = rows.map((row) => ({
      ...row,
      totalCapacity: row.Cells.reduce((sum, cell) => {
        if (cell.HasEngineers) {
          return sum + cell.EngineerIDs.reduce((eSum, eId) => {
            return eSum + (engineers[eId]?.SPPerWeek ?? 0);
          }, 0);
        }
        return sum;
      }, 0)
    }));

    return calculateCapacityMetrics(
      weeks,
      rows, // All rows for total capacity
      filteredRows, // Filtered rows for planned capacity  
      (row) => {
        // Sum all engineers' capacity for this initiative
        return row.Cells.reduce((sum, cell) => {
          if (cell.HasEngineers) {
            return sum + cell.EngineerIDs.reduce((eSum, eId) => {
              return eSum + (engineers[eId]?.SPPerWeek ?? 0);
            }, 0);
          }
          return sum;
        }, 0);
      },
      (cell) => {
        // Sum up capacity for all engineers on this initiative cell
        return cell.EngineerIDs.reduce((sum, engineerId) => {
          const engineer = engineers[engineerId];
          return sum + (engineer?.SPPerWeek ?? 0);
        }, 0);
      }
    );
  }, [weeks, rows, filteredRows, engineers]);

  return (
    <div className="wrap">
      <h2>Initiatives Timeline</h2>
      
      <InitiativesFilter
        initiatives={allInitiatives}
        colorMap={iniColors}
        selectedIds={selectedInitiatives}
        onSelectionChange={setSelectedInitiatives}
      />

      <ScheduleTable
        weeks={weeks}
        rows={scheduleRows}
        frozenColumnHeader="Initiative"
        capacityMetrics={capacityMetrics}
        renderRowHeader={(initiative) => (
          <>
            <div className="ini-name">{initiative.Name}</div>
            <div className="ini-meta">
              {initiative.TotalStoryPts} SP
              {initiative.HardDeadline && " • 🔴 Deadline"}
            </div>
          </>
        )}
        renderBar={(initiative, cellData) => {
          const cell = cellData!;
          const engineerCount = cell.EngineerIDs.length;
          return {
            style: {
              background: iniColors[initiative.ID]?.bg,
              color: iniColors[initiative.ID]?.text,
            },
            label: `${engineerCount} engineer${engineerCount !== 1 ? "s" : ""}`,
            tooltip: (
              <>
                <strong>{initiative.Name}</strong>
                <br />
                {engineerCount} engineer{engineerCount !== 1 ? "s" : ""}:
                <br />
                {cell.EngineerIDs.map((eID) => engineers[eID]?.Name).join(", ")}
              </>
            ),
            onClick: () => setOpenInitiative(initiative),
            ariaLabel: `Open ${initiative.Name}`,
            className: "initiative-bar",
          };
        }}
      />

      <dialog id="dlg" open={!!openInitiative} onClose={() => setOpenInitiative(null)}>
        {openInitiative && (
          <>
            <div className="head">
              <h3>{openInitiative.Name}</h3>
              <button className="close" onClick={() => setOpenInitiative(null)}>
                Close
              </button>
            </div>
            <ul className="kv">
              <li>
                <b>Total SP</b>
                <span>{openInitiative.TotalStoryPts}</span>
              </li>
              <li>
                <b>Planned</b>
                <span>
                  {openInitiative.PlannedStart} → {openInitiative.PlannedEnd}
                </span>
              </li>
              {openInitiative.HardStart && (
                <li>
                  <b>Hard start</b>
                  <span>{openInitiative.HardStart}</span>
                </li>
              )}
              {openInitiative.HardDeadline && (
                <li>
                  <b>Deadline</b>
                  <span>{openInitiative.HardDeadline}</span>
                </li>
              )}
            </ul>
          </>
        )}
      </dialog>
    </div>
  );
}
