import { ReactNode } from "react";
import "./App.css";

type WeekISO = string;

export type ScheduleCell<TData = unknown> = {
  Week: WeekISO;
  Span: number;
  HasBar: boolean;
  Data?: TData;
};

export type ScheduleRow<TRowData = unknown, TCellData = unknown> = {
  RowData: TRowData;
  Cells: ScheduleCell<TCellData>[];
};

export type ScheduleTableProps<TRowData = unknown, TCellData = unknown> = {
  weeks: WeekISO[];
  rows: ScheduleRow<TRowData, TCellData>[];
  frozenColumnHeader: string;
  weeklyCapacity?: Record<WeekISO, number>;
  renderRowHeader: (rowData: TRowData) => ReactNode;
  renderBar: (rowData: TRowData, cellData: TCellData | undefined) => {
    style?: React.CSSProperties;
    label: ReactNode;
    tooltip?: ReactNode;
    onClick?: () => void;
    ariaLabel?: string;
    className?: string;
  };
};

export default function ScheduleTable<TRowData = unknown, TCellData = unknown>({
  weeks,
  rows,
  frozenColumnHeader,
  weeklyCapacity,
  renderRowHeader,
  renderBar,
}: ScheduleTableProps<TRowData, TCellData>) {
  return (
    <div className="table-wrap">
      <table className="schedule">
        <thead>
          <tr>
            <th className="frozen">{frozenColumnHeader}</th>
            {weeks.map((w) => (
              <th key={w}>
                <div>{w}</div>
                {weeklyCapacity && (
                  <div style={{ fontSize: '0.85em', fontWeight: 'normal', marginTop: '4px' }}>
                    {weeklyCapacity[w] || 0} SP
                  </div>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, rowIdx) => (
            <tr key={rowIdx}>
              <td className="frozen">
                {renderRowHeader(r.RowData)}
              </td>

              {r.Cells.map((c, idx) =>
                c.HasBar ? (
                  <td key={`${c.Week}-${idx}`} className="bar-cell" colSpan={c.Span}>
                    {(() => {
                      const barProps = renderBar(r.RowData, c.Data);
                      return (
                        <button
                          className={`bar ${barProps.className || ''}`}
                          style={barProps.style}
                          onClick={barProps.onClick}
                          aria-label={barProps.ariaLabel}
                        >
                          <span className="bar-label">{barProps.label}</span>
                          {barProps.tooltip && (
                            <span className="tooltip">{barProps.tooltip}</span>
                          )}
                        </button>
                      );
                    })()}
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
  );
}
