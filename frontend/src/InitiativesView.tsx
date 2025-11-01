import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { GetInitiativesView } from "../wailsjs/go/backend/App";
import { initiativeColors } from "./colors";
import InitiativesFilter from "./InitiativesFilter";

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

  return (
    <div className="wrap">
      <h2>Initiatives Timeline</h2>
      
      <InitiativesFilter
        initiatives={allInitiatives}
        colorMap={iniColors}
        selectedIds={selectedInitiatives}
        onSelectionChange={setSelectedInitiatives}
      />

      <div className="table-wrap">
        <table className="schedule">
          <thead>
            <tr>
              <th className="frozen">Initiative</th>
              {weeks.map((w) => (
                <th key={w}>{w}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((r) => (
              <tr key={r.Initiative.ID}>
                <td className="frozen">
                  <div className="ini-name">{r.Initiative.Name}</div>
                  <div className="ini-meta">
                    {r.Initiative.TotalStoryPts} SP
                    {r.Initiative.HardDeadline && " • 🔴 Deadline"}
                  </div>
                </td>

                {r.Cells.map((c, idx) =>
                  c.HasEngineers ? (
                    <td key={`${c.Week}-${idx}`} className="bar-cell" colSpan={c.Span}>
                      <button
                        className="bar initiative-bar"
                        style={{
                          background: iniColors[r.Initiative.ID]?.bg,
                          color: iniColors[r.Initiative.ID]?.text,
                        }}
                        onClick={() => setOpenInitiative(r.Initiative)}
                        aria-label={`Open ${r.Initiative.Name}`}
                      >
                        <span className="bar-label">
                          {c.EngineerIDs.length} engineer{c.EngineerIDs.length !== 1 ? "s" : ""}
                        </span>
                        <span className="tooltip">
                          <strong>{r.Initiative.Name}</strong>
                          <br />
                          {c.EngineerIDs.length} engineer{c.EngineerIDs.length !== 1 ? "s" : ""}:
                          <br />
                          {c.EngineerIDs.map((eID) => engineers[eID]?.Name).join(", ")}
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
