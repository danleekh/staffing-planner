type WeekISO = string;

export interface CapacityCell {
  Week: WeekISO;
  Span: number;
  HasBar: boolean;
}

export interface CapacityRow<TCell extends CapacityCell = CapacityCell> {
  Cells: TCell[];
}

export interface WeeklyCapacityMetrics {
  planned: Record<WeekISO, number>;
  available: Record<WeekISO, number>;
  total: Record<WeekISO, number>;
}

/**
 * Calculate total capacity per week from schedule rows
 * @param weeks - Array of week identifiers
 * @param rows - Array of rows containing cells with week spans
 * @param getCapacity - Function to extract capacity value from a cell
 * @returns Record mapping each week to its total capacity
 */
export function calculateWeeklyCapacity<TCell extends CapacityCell>(
  weeks: WeekISO[],
  rows: CapacityRow<TCell>[],
  getCapacity: (cell: TCell) => number
): Record<WeekISO, number> {
  const capacityMap: Record<WeekISO, number> = {};
  
  weeks.forEach((week) => {
    capacityMap[week] = 0;
  });

  rows.forEach((row) => {
    row.Cells.forEach((cell) => {
      if (cell.HasBar) {
        const weekIndex = weeks.indexOf(cell.Week);
        const capacity = getCapacity(cell as TCell);
        
        for (let i = 0; i < cell.Span; i++) {
          const targetWeek = weeks[weekIndex + i];
          if (targetWeek) {
            capacityMap[targetWeek] = (capacityMap[targetWeek] || 0) + capacity;
          }
        }
      }
    });
  });

  return capacityMap;
}

/**
 * Calculate weekly capacity metrics including planned, total, and available capacity
 * @param weeks - Array of week identifiers
 * @param allRows - All rows (unfiltered) for calculating total capacity
 * @param filteredRows - Filtered rows for calculating planned capacity
 * @param getRowCapacity - Function to get the base capacity per week for a row
 * @param getCellCapacity - Function to extract capacity from a cell when allocated
 * @returns Object with planned, available, and total capacity per week
 */
export function calculateCapacityMetrics<TRow, TCell extends CapacityCell>(
  weeks: WeekISO[],
  allRows: TRow[],
  filteredRows: CapacityRow<TCell>[],
  getRowCapacity: (row: TRow) => number,
  getCellCapacity: (cell: TCell) => number
): WeeklyCapacityMetrics {
  // Calculate total capacity (all engineers, all weeks)
  const total: Record<WeekISO, number> = {};
  weeks.forEach((week) => {
    total[week] = allRows.reduce((sum, row) => sum + getRowCapacity(row), 0);
  });

  // Calculate planned capacity (allocated to selected initiatives)
  const planned = calculateWeeklyCapacity(weeks, filteredRows, getCellCapacity);

  // Calculate available capacity (total - planned)
  const available: Record<WeekISO, number> = {};
  weeks.forEach((week) => {
    available[week] = total[week] - planned[week];
  });

  return { planned, available, total };
}
