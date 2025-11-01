type WeekISO = string;

export interface CapacityCell {
  Week: WeekISO;
  Span: number;
  HasBar: boolean;
}

export interface CapacityRow<TCell extends CapacityCell = CapacityCell> {
  Cells: TCell[];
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
