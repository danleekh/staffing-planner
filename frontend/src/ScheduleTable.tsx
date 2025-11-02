import { ReactNode } from "react";
import "./App.css";
import { WeeklyCapacityMetrics } from "./scheduleUtils";
import SpanCell from "./components/SpanCell";

type WeekISO = string;

export type ScheduleCell<TData = unknown, TRowData = unknown> = {
  Week: WeekISO;
  Span: number;
  HasBar: boolean;
  Data?: TData;
  render?: (args: {
    rowData: TRowData;
    cellData: TData | undefined;
    week: WeekISO;
    span: number;
    hasBar: boolean;
    defaultBlank: () => ReactNode;
  }) => ReactNode;
  blankRender?: () => ReactNode;
};

export type ScheduleRow<TRowData = unknown, TCellData = unknown> = {
  RowData: TRowData;
  Cells: ScheduleCell<TCellData, TRowData>[];
};

export type ScheduleTableProps<TRowData = unknown, TCellData = unknown> = {
  weeks: WeekISO[];
  rows: ScheduleRow<TRowData, TCellData>[];
  frozenColumnHeader: string;
  weeklyCapacity?: Record<WeekISO, number>;
  capacityMetrics?: WeeklyCapacityMetrics;
  renderRowHeader: (rowData: TRowData) => ReactNode;
  renderBar: (
    rowData: TRowData,
    cellData: TCellData | undefined,
  ) => {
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
  capacityMetrics,
  renderRowHeader,
  renderBar,
}: ScheduleTableProps<TRowData, TCellData>) {
  // Use capacityMetrics if provided, otherwise fall back to weeklyCapacity
  const metrics =
    capacityMetrics ||
    (weeklyCapacity
      ? { planned: weeklyCapacity, available: {}, total: {} }
      : null);

  return (
    <div className="table-wrap">
      <table className="schedule">
        <thead>
          <tr>
            <th className="frozen">{frozenColumnHeader}</th>
            {weeks.map((w) => (
              <th key={w}>
                <div>{w}</div>
                {metrics && (
                  <div
                    style={{
                      fontSize: "0.85em",
                      fontWeight: "normal",
                      marginTop: "4px",
                      lineHeight: "1.4",
                    }}
                  >
                    <div>Planned: {metrics.planned[w] || 0} SP</div>
                    {capacityMetrics && (
                      <div>Available: {metrics.available[w] || 0} SP</div>
                    )}
                  </div>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, rowIdx) => (
            <tr key={rowIdx}>
              <td className="frozen">{renderRowHeader(r.RowData)}</td>

              {r.Cells.map((c, idx) => (
                <SpanCell
                  key={`${c.Week}-${idx}`}
                  span={c.Span}
                  hasBar={c.HasBar}
                  barClassName="bar-cell"
                  blankClassName="blank-span"
                  blankRender={
                    c.blankRender ?? (() => (
                      <span className="blank-label">0 SP</span>
                    ))
                  }
                  render={({ defaultBlank }) => {
                    if (!c.HasBar) {
                      return defaultBlank();
                    }

                    if (c.render) {
                      return c.render({
                        rowData: r.RowData,
                        cellData: c.Data,
                        week: c.Week,
                        span: c.Span,
                        hasBar: c.HasBar,
                        defaultBlank,
                      });
                    }

                    const barProps = renderBar(r.RowData, c.Data);
                    return (
                      <button
                        className={`bar ${barProps.className || ""}`}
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
                  }}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
