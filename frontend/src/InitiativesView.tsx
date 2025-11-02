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
  HasBar: boolean;
  HasEngineers: boolean;
  EngineerIDs: EngineerID[];
  Allocations?: Record<EngineerID, number>; // Allocation percentage per engineer (0.0-1.0)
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
    console.log('🔍 InitiativesView: Fetching data...');
    GetInitiativesView().then((data) => {
      console.log('✅ InitiativesView: Raw data received:', data);
      console.log('  - Weeks:', data.Weeks?.length);
      console.log('  - Rows:', data.Rows?.length);
      console.log('  - Engineers:', Object.keys(data.Engineers || {}).length);
      
      // Transform backend data to add HasBar field based on HasEngineers
      const transformedData = {
        ...data,
        Rows: data.Rows.map(row => ({
          ...row,
          Cells: row.Cells.map(cell => ({
            ...cell,
            HasBar: cell.HasEngineers,
            EngineerIDs: cell.EngineerIDs || [], // Ensure EngineerIDs is always an array
            Allocations: cell.Allocations || {}, // Ensure Allocations is always present
          })),
        })),
      };
      console.log('🔄 InitiativesView: Transformed data:', transformedData);
      setData(transformedData);
    }).catch((error) => {
      console.error('❌ InitiativesView: Error fetching data:', error);
    });
  }, []);

  const weeks = data?.Weeks ?? [];
  const rows = data?.Rows ?? [];
  const engineers = data?.Engineers ?? {};

  // Initialize selected initiatives when data loads
  const allInitiatives = useMemo(() => {
    const initiatives = rows.map(r => r.Initiative).sort((a, b) => a.Name.localeCompare(b.Name));
    console.log('📋 InitiativesView: All initiatives:', initiatives.length, initiatives);
    return initiatives;
  }, [rows]);

  useEffect(() => {
    console.log('🎯 InitiativesView: Selected initiatives check:', {
      allInitiativesCount: allInitiatives.length,
      selectedCount: selectedInitiatives.size
    });
    if (allInitiatives.length > 0 && selectedInitiatives.size === 0) {
      const newSelection = new Set(allInitiatives.map(i => i.ID));
      console.log('✨ InitiativesView: Setting initial selection:', newSelection);
      setSelectedInitiatives(newSelection);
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
    const filtered = rows.filter((row) => selectedInitiatives.has(row.Initiative.ID));
    console.log('🔎 InitiativesView: Filtered rows:', {
      totalRows: rows.length,
      filteredRows: filtered.length,
      selectedInitiatives: Array.from(selectedInitiatives)
    });
    return filtered;
  }, [rows, selectedInitiatives]);

  // Calculate allocated capacity for each initiative
  const initiativeCapacity = useMemo(() => {
    const capacityMap: Record<InitiativeID, number> = {};
    
    rows.forEach((row) => {
      let totalAllocated = 0;
      row.Cells.forEach((cell) => {
        if (cell.HasEngineers) {
          cell.EngineerIDs.forEach((eId) => {
            const engineer = engineers[eId];
            if (engineer) {
              // Get allocation percentage for this engineer (defaults to 1.0)
              const allocationPct = cell.Allocations?.[eId] ?? 1.0;
              // Each week span contributes engineer's SPPerWeek * allocation
              totalAllocated += engineer.SPPerWeek * allocationPct * cell.Span;
            }
          });
        }
      });
      capacityMap[row.Initiative.ID] = totalAllocated;
    });
    
    console.log('💪 InitiativesView: Initiative capacities:', capacityMap);
    return capacityMap;
  }, [rows, engineers]);

  // Convert to generic schedule table format
  const scheduleRows: ScheduleRow<Initiative, InitiativeCell>[] = useMemo(() => {
    const schedule = filteredRows.map((row) => ({
      RowData: row.Initiative,
      Cells: row.Cells.map(cell => ({
        Week: cell.Week,
        Span: cell.Span,
        HasBar: cell.HasBar,
        Data: cell,
      })),
    }));
    console.log('📅 InitiativesView: Schedule rows:', schedule.length, schedule);
    return schedule;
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

    const metrics = calculateCapacityMetrics(
      weeks,
      rows, // All rows for total capacity
      filteredRows, // Filtered rows for planned capacity  
      (row: InitiativeRow) => {
        // Sum all engineers' capacity for this initiative
        return row.Cells.reduce((sum, cell) => {
          if (cell.HasEngineers) {
            return sum + cell.EngineerIDs.reduce((eSum: number, eId: string) => {
              const allocationPct = cell.Allocations?.[eId] ?? 1.0;
              return eSum + (engineers[eId]?.SPPerWeek ?? 0) * allocationPct;
            }, 0);
          }
          return sum;
        }, 0);
      },
      (cell: InitiativeCell) => {
        // Sum up capacity for all engineers on this initiative cell with allocations
        return (cell.EngineerIDs || []).reduce((sum: number, engineerId: string) => {
          const engineer = engineers[engineerId];
          const allocationPct = cell.Allocations?.[engineerId] ?? 1.0;
          return sum + (engineer?.SPPerWeek ?? 0) * allocationPct;
        }, 0);
      }
    );
    console.log('📊 InitiativesView: Capacity metrics:', metrics);
    return metrics;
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
        renderRowHeader={(initiative) => {
          const allocated = initiativeCapacity[initiative.ID] || 0;
          const required = initiative.TotalStoryPts;
          const percentage = required > 0 ? Math.round((allocated / required) * 100) : 0;
          const isOverAllocated = allocated > required;
          const isUnderAllocated = allocated < required;
          
          return (
            <>
              <div className="ini-name">{initiative.Name}</div>
              <div className="ini-meta">
                <div>
                  {allocated} / {required} SP ({percentage}%)
                  {isOverAllocated && " 🔴"}
                  {isUnderAllocated && " ⚠️"}
                </div>
                {initiative.HardDeadline && <div>🔴 Deadline: {initiative.HardDeadline}</div>}
              </div>
            </>
          );
        }}
        renderBar={(initiative, cellData) => {
          const cell = cellData!;
          
          // Calculate capacity per week with fractional allocations
          const capacityPerWeek = cell.EngineerIDs.reduce((sum, eId) => {
            const engineer = engineers[eId];
            const allocationPct = cell.Allocations?.[eId] ?? 1.0;
            return sum + (engineer?.SPPerWeek ?? 0) * allocationPct;
          }, 0);
          
          // Calculate total capacity for the entire span
          const totalCapacity = capacityPerWeek * cell.Span;
          
          // Build label: show total capacity with per-week breakdown below
          // Keep fractional for computation, round for display
          const label = (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
              <div style={{ fontSize: '18px', fontWeight: '700' }}>{Math.round(totalCapacity)} SP</div>
              {cell.Span > 1 && (
                <div style={{ fontSize: '11px', fontWeight: '500', opacity: 0.7 }}>
                  {Math.round(capacityPerWeek)} SP/wk
                </div>
              )}
            </div>
          );
          
          // Build engineer details for tooltip with allocation percentages
          const engineerDetails = cell.EngineerIDs.map((eId) => {
            const engineer = engineers[eId];
            if (!engineer) return '';
            const allocationPct = cell.Allocations?.[eId] ?? 1.0;
            const allocatedSP = engineer.SPPerWeek * allocationPct;
            if (allocationPct === 1.0) {
              return `${engineer.Name}: ${engineer.SPPerWeek} SP/week`;
            } else {
              // Show fractional values (e.g., 7.5 SP instead of 8 SP)
              return `${engineer.Name}: ${allocatedSP} SP/week (${Math.round(allocationPct * 100)}% of ${engineer.SPPerWeek})`;
            }
          }).filter(Boolean);
          
          return {
            style: {
              borderBottomColor: iniColors[initiative.ID]?.bg,
            },
            label,
            tooltip: (
              <>
                <strong>{initiative.Name}</strong>
                <br />
                <strong>Total: {totalCapacity} SP ({capacityPerWeek} SP/week × {cell.Span} {cell.Span === 1 ? 'week' : 'weeks'})</strong>
                <br />
                <br />
                {engineerDetails.map((detail, idx) => (
                  <div key={idx}>{detail}</div>
                ))}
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
