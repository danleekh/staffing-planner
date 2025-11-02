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

type BarData = {
  InitiativeID: InitiativeID;
  AllocationPct: number; // 0.0-1.0
};

type Cell = {
  Week: WeekISO;
  Span: number;
  HasBar: boolean;
  Bars: BarData[]; // Multiple bars for stacked initiatives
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
    GetSchedule().then((data) => {
      console.log('📊 EngineersView: Raw data received:', data);
      // Log cells with multiple bars
      data.Rows.forEach((row) => {
        const multiBarCells = row.Cells.filter(c => c.Bars && c.Bars.length > 1);
        if (multiBarCells.length > 0) {
          console.log(`  ✨ ${row.Engineer.Name} has ${multiBarCells.length} cells with multiple bars:`, multiBarCells);
        }
      });
      setData(data);
    }).catch(console.error);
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
      Cells: row.Cells.map((cell) => {
        if (!cell.HasBar || !cell.Bars) {
          return cell;
        }
        
        // Filter bars to only include selected initiatives
        const filteredBars = cell.Bars.filter((bar) => 
          selectedInitiatives.has(bar.InitiativeID)
        );
        
        return {
          ...cell,
          HasBar: filteredBars.length > 0,
          Bars: filteredBars,
        };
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
        if (!row) return 0;
        
        // Sum up all allocations in this cell
        if (cell.Bars && cell.Bars.length > 0) {
          return cell.Bars.reduce((sum, bar) => {
            const allocationPct = bar.AllocationPct || 1.0;
            return sum + (row.Engineer.SPPerWeek * allocationPct);
          }, 0);
        }
        return 0;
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
          
          console.log('🎨 Rendering cell:', cell);
          
          // For cells with multiple bars, render them stacked
          if (cell.Bars && cell.Bars.length > 0) {
            const totalAllocation = cell.Bars.reduce((sum, bar) => sum + (bar.AllocationPct || 1.0), 0);
            
            return {
              style: {
                background: 'transparent',
                padding: '4px',
              },
              label: (
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '3px', 
                  width: '100%',
                  alignItems: 'stretch'
                }}>
                  {cell.Bars.map((bar, idx) => {
                    const initiative = initiatives[bar.InitiativeID];
                    const allocationPct = bar.AllocationPct || 1.0;
                    const allocatedSP = engineer.SPPerWeek * allocationPct;
                    
                    return (
                      <div
                        key={idx}
                        style={{
                          background: iniColors[bar.InitiativeID]?.bg || '#ccc',
                          color: iniColors[bar.InitiativeID]?.text || '#000',
                          padding: '6px 10px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '600',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                        }}
                      >
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {initiative?.Name || bar.InitiativeID}
                        </span>
                        <span style={{ fontWeight: '700', marginLeft: '8px', flexShrink: 0 }}>
                          {allocationPct < 1.0 ? `${Math.round(allocationPct * 100)}%` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ),
              tooltip: (
                <>
                  <strong>{cell.Bars.length > 1 ? 'Multiple Initiatives' : initiatives[cell.Bars[0].InitiativeID]?.Name}</strong>
                  <br />
                  <br />
                  {cell.Bars.map((bar, idx) => {
                    const initiative = initiatives[bar.InitiativeID];
                    const allocationPct = bar.AllocationPct || 1.0;
                    const allocatedSP = engineer.SPPerWeek * allocationPct;
                    return (
                      <div key={idx} style={{ marginBottom: idx < cell.Bars.length - 1 ? '8px' : '0' }}>
                        <strong>{initiative?.Name}</strong>
                        <br />
                        {allocationPct === 1.0 ? (
                          `${engineer.SPPerWeek} SP/week (100%)`
                        ) : (
                          `${allocatedSP} SP/week (${Math.round(allocationPct * 100)}% of ${engineer.SPPerWeek})`
                        )}
                      </div>
                    );
                  })}
                  {cell.Bars.length > 1 && (
                    <>
                      <br />
                      <strong>Total: {Math.round(totalAllocation * 100)}% allocated</strong>
                    </>
                  )}
                </>
              ),
              onClick: () => {
                // Open the first initiative in the stack
                if (cell.Bars.length > 0) {
                  setOpenIni(initiatives[cell.Bars[0].InitiativeID]);
                }
              },
              ariaLabel: cell.Bars.length === 1 
                ? `Open ${initiatives[cell.Bars[0].InitiativeID]?.Name}`
                : `${cell.Bars.length} initiatives`,
            };
          }
          
          // Fallback for empty bars (shouldn't happen)
          return {
            label: '',
            tooltip: null,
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
