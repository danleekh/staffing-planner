import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { GetSchedule } from "../wailsjs/go/backend/App";
import { initiativeColors } from "./colors";
import InitiativesFilter from "./InitiativesFilter";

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

  const initiativesList = useMemo(() => 
    Object.values(initiatives).sort((a, b) => a.Name.localeCompare(b.Name)),
    [initiatives]
  );

  // Calculate total capacity per week
  const weeklyCapacity = useMemo(() => {
    const capacityMap: Record<WeekISO, number> = {};
    
    weeks.forEach((week) => {
      capacityMap[week] = 0;
    });

    filteredRows.forEach((row) => {
      row.Cells.forEach((cell) => {
        if (cell.HasBar) {
          // Add capacity for this engineer for this week (and spanned weeks)
          const weekIndex = weeks.indexOf(cell.Week);
          for (let i = 0; i < cell.Span; i++) {
            const targetWeek = weeks[weekIndex + i];
            if (targetWeek) {
              capacityMap[targetWeek] = (capacityMap[targetWeek] || 0) + row.Engineer.SPPerWeek;
            }
          }
        }
      });
    });

    return capacityMap;
  }, [weeks, filteredRows]);

  return (
    <div className="wrap">
      <h2>Engineering Schedule</h2>
      
      <InitiativesFilter
        initiatives={initiativesList}
        colorMap={iniColors}
        selectedIds={selectedInitiatives}
        onSelectionChange={setSelectedInitiatives}
      />

      <div className="table-wrap">
        <table className="schedule">
          <thead>
            <tr>
              <th className="frozen">Engineer</th>
              {weeks.map((w) => (
                <th key={w}>
                  <div>{w}</div>
                  <div style={{ fontSize: '0.85em', fontWeight: 'normal', marginTop: '4px' }}>
                    {weeklyCapacity[w] || 0} SP
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((r) => (
              <tr key={r.Engineer.ID}>
                <td className="frozen">
                  <div className="eng-name">{r.Engineer.Name}</div>
                  <div className="eng-cap">
                    {r.Engineer.CapacityName} · {r.Engineer.SPPerWeek} SP/wk
                  </div>
                </td>

                {r.Cells.map((c, idx) =>
                  c.HasBar ? (
                    <td key={`${c.Week}-${idx}`} className="bar-cell" colSpan={c.Span}>
                      <button
                        className="bar"
                        style={{
                          background: iniColors[c.InitiativeID]?.bg,
                          color: iniColors[c.InitiativeID]?.text,
                        }}
                        onClick={() => setOpenIni(initiatives[c.InitiativeID])}
                        aria-label={`Open ${initiatives[c.InitiativeID]?.Name}`}
                      >
                        <span className="bar-label">{initiatives[c.InitiativeID]?.Name}</span>
                        <span className="tooltip">
                          <strong>{initiatives[c.InitiativeID]?.Name}</strong>
                          <br />
                          SP: {initiatives[c.InitiativeID]?.TotalStoryPts}
                          <br />
                          Planned: {initiatives[c.InitiativeID]?.PlannedStart} →{" "}
                          {initiatives[c.InitiativeID]?.PlannedEnd}
                          {initiatives[c.InitiativeID]?.HardDeadline ? (
                            <>
                              <br />
                              Deadline: {initiatives[c.InitiativeID]?.HardDeadline}
                            </>
                          ) : null}
                        </span>
                      </button>
                    </td>
                  ) : (
                    <td key={`${c.Week}-${idx}`} />
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
