import { useEffect, useMemo, useState } from "react";
import "./App.css";
// Wails auto-generates TS bindings under /wailsjs
// If using template name "App", import path may be "@/wailsjs/go/main/App".
import { GetSchedule } from "../wailsjs/go/backend/App";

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

export default function App() {
  const [data, setData] = useState<SchedulePage | null>(null);
  const [openIni, setOpenIni] = useState<Initiative | null>(null);

  useEffect(() => {
    GetSchedule().then(setData).catch(console.error);
  }, []);

  const weeks = data?.Weeks ?? [];
  const rows = data?.Rows ?? [];
  const initiatives = data?.Initiatives ?? {};

  // Generate distinct colors for initiatives
  const iniColors = useMemo(() => {
    const colors = [
      { bg: "#3b82f6", text: "#fff" }, // blue
      { bg: "#10b981", text: "#fff" }, // green
      { bg: "#f59e0b", text: "#fff" }, // amber
      { bg: "#8b5cf6", text: "#fff" }, // violet
      { bg: "#ec4899", text: "#fff" }, // pink
      { bg: "#14b8a6", text: "#fff" }, // teal
      { bg: "#f97316", text: "#fff" }, // orange
      { bg: "#06b6d4", text: "#fff" }, // cyan
      { bg: "#6366f1", text: "#fff" }, // indigo
      { bg: "#84cc16", text: "#fff" }, // lime
    ];
    const map: Record<InitiativeID, typeof colors[0]> = {};
    Object.keys(initiatives).forEach((id, i) => {
      map[id] = colors[i % colors.length];
    });
    return map;
  }, [initiatives]);

  return (
    <div className="wrap">
      <h2>Engineering Schedule</h2>
      <div className="table-wrap">
        <table className="schedule">
          <thead>
          <tr>
            <th className="frozen">Engineer</th>
            {weeks.map((w) => (
              <th key={w}>{w}</th>
            ))}
          </tr>
          </thead>
          <tbody>
          {rows.map((r) => (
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
