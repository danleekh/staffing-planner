import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { GetSchedule } from "../wailsjs/go/backend/App";
import { initiativeColors } from "./colors";
import InitiativesFilter from "./InitiativesFilter";
import ScheduleTable, { ScheduleRow, ScheduleCell } from "./ScheduleTable";
import { calculateCapacityMetrics } from "./scheduleUtils";

type WeekISO = string;
type InitiativeID = string;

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
  ID: string;
  Name: string;
  CapacityName: string;
  SPPerWeek: number;
  Competencies: string[];
};

type Cell = {
  Week: WeekISO;
  Span: number;
  HasBar: boolean;
  InitiativeID: InitiativeID;
  AllocationPct: number; // 0.0-1.0
};

type Row = {
  Engineer: Engineer;
  Cells: Cell[];
};

type SchedulePage = {
  Weeks: WeekISO[];
  Rows: Row[];
  Initiatives: Record<InitiativeID, Initiative>;
};

export default function EngineersView() {
  const [data, setData] = useState<SchedulePage | null>(null);
  const [openIni, setOpenIni] = useState<Initiative | null>(null);
  const [selectedInitiatives, setSelectedInitiatives] = useState<Set<InitiativeID>>(new Set());

  useEffect(() => {
    GetSchedule().then(setData).catch(console.error);
  }, []);

  const weeks = data?.Weeks ?? [];
  const rows = data?.Rows ?? [];
  const initiatives = data?.Initiatives ?? {};

  // Initialize selected initiatives when data loads
  useEffect(() => {
    if (Object.keys(initiatives).length > 0 && selectedInitiatives.size === 0) {
      setSelectedInitiatives(new Set(Object.keys(initiatives)));
    }
  }, [initiatives]);

  // Map initiatives to colors
  const iniColors = useMemo(() => {
    const map: Record<InitiativeID, typeof initiativeColors[0]> = {};
    Object.keys(initiatives).forEach((id, i) => {
      map[id] = initiativeColors[i % initiativeColors.length];
    });
    return map;
  }, [initiatives]);

  // Filter rows to only show engineers with selected initiatives
  const filteredRows = useMemo(() => {
    return rows.map((row) => ({
      ...row,
      Cells: row.Cells.filter((cell) => 
        !cell.HasBar || selectedInitiatives.has(cell.InitiativeID)
      ).map((cell) => {
        // Keep the cell structure but only show bars for selected initiatives
        if (cell.HasBar && !selectedInitiatives.has(cell.InitiativeID)) {
          return { ...cell, HasBar: false };
        }
        return cell;
      }),
    })).filter((row) => 
      // Only show engineers who have at least one selected initiative
      row.Cells.some((cell) => cell.HasBar)
    );
  }, [rows, selectedInitiatives]);

  // Convert to generic schedule table format
  const scheduleRows: ScheduleRow<Engineer, Cell>[] = useMemo(() => {
    return filteredRows.map((row) => ({
      RowData: row.Engineer,
      Cells: row.Cells.map((cell) => ({
        Week: cell.Week,
        Span: cell.Span,
        HasBar: cell.HasBar,
        Data: cell,
      })),
    }));
  }, [filteredRows]);

  const initiativesList = useMemo(() => 
    Object.values(initiatives).sort((a, b) => a.Name.localeCompare(b.Name)),
    [initiatives]
  );

  // Calculate capacity metrics (planned and available)
  const capacityMetrics = useMemo(() => {
    return calculateCapacityMetrics(
      weeks,
      rows, // All rows for total capacity
      filteredRows, // Filtered rows for planned capacity
      (row) => row.Engineer.SPPerWeek, // Get capacity from row
      (cell) => {
        // Find the engineer for this cell to get their capacity
        const row = filteredRows.find(r => r.Cells.includes(cell));
        return row?.Engineer.SPPerWeek ?? 0;
      }
    );
  }, [weeks, rows, filteredRows]);

  return (
    <div className="wrap">
      <h2>Engineering Schedule</h2>
      
      <InitiativesFilter
        initiatives={initiativesList}
        colorMap={iniColors}
        selectedIds={selectedInitiatives}
        onSelectionChange={setSelectedInitiatives}
      />

      <ScheduleTable
        weeks={weeks}
        rows={scheduleRows}
        frozenColumnHeader="Engineer"
        capacityMetrics={capacityMetrics}
        renderRowHeader={(engineer) => (
          <>
            <div className="eng-name">{engineer.Name}</div>
            <div className="eng-cap">
              {engineer.CapacityName} · {engineer.SPPerWeek} SP/wk
            </div>
          </>
        )}
        renderBar={(engineer, cellData) => {
          const cell = cellData!;
          const initiative = initiatives[cell.InitiativeID];
          const allocationPct = cell.AllocationPct || 1.0;
          const allocatedSP = engineer.SPPerWeek * allocationPct;
          
          return {
            style: {
              background: iniColors[cell.InitiativeID]?.bg,
              color: iniColors[cell.InitiativeID]?.text,
            },
            label: initiative?.Name,
            tooltip: (
              <>
                <strong>{initiative?.Name}</strong>
                <br />
                Initiative Total SP: {initiative?.TotalStoryPts}
                <br />
                <br />
                <strong>{engineer.Name}'s Allocation:</strong>
                <br />
                {allocationPct === 1.0 ? (
                  `${engineer.SPPerWeek} SP/week (100%)`
                ) : (
                  `${allocatedSP} SP/week (${Math.round(allocationPct * 100)}% of ${engineer.SPPerWeek})`
                )}
                <br />
                <br />
                Planned: {initiative?.PlannedStart} → {initiative?.PlannedEnd}
                {initiative?.HardDeadline && (
                  <>
                    <br />
                    Deadline: {initiative.HardDeadline}
                  </>
                )}
              </>
            ),
            onClick: () => setOpenIni(initiative),
            ariaLabel: `Open ${initiative?.Name}`,
          };
        }}
      />

      <dialog id="dlg" open={!!openIni} onClose={() => setOpenIni(null)}>
        {openIni && (
          <>
            <div className="head">
              <h3>{openIni.Name}</h3>
              <button className="close" onClick={() => setOpenIni(null)}>
                Close
              </button>
            </div>
            <ul className="kv">
              <li>
                <b>Total SP</b>
                <span>{openIni.TotalStoryPts}</span>
              </li>
              <li>
                <b>Planned</b>
                <span>
                  {openIni.PlannedStart} → {openIni.PlannedEnd}
                </span>
              </li>
              {openIni.HardStart && (
                <li>
                  <b>Hard start</b>
                  <span>{openIni.HardStart}</span>
                </li>
              )}
              {openIni.HardDeadline && (
                <li>
                  <b>Deadline</b>
                  <span>{openIni.HardDeadline}</span>
                </li>
              )}
            </ul>
          </>
        )}
      </dialog>
    </div>
  );
}
