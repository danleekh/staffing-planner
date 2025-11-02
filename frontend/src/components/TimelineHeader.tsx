type TimelineHeaderProps = {
  weeks: string[];
};

// Helper to get Monday's date from ISO week format (YYYY-Www)
function getMondayFromISOWeek(isoWeek: string): string {
  const match = isoWeek.match(/(\d{4})-W(\d{2})/);
  if (!match) return "";
  
  const year = parseInt(match[1], 10);
  const week = parseInt(match[2], 10);
  
  // January 4th is always in week 1 (ISO 8601)
  const jan4 = new Date(year, 0, 4);
  const jan4Day = jan4.getDay() || 7; // Sunday = 7
  
  // Find Monday of week 1
  const week1Monday = new Date(jan4);
  week1Monday.setDate(jan4.getDate() - (jan4Day - 1));
  
  // Add weeks to get to target week
  const targetMonday = new Date(week1Monday);
  targetMonday.setDate(week1Monday.getDate() + (week - 1) * 7);
  
  // Format as MMM DD
  const month = targetMonday.toLocaleDateString('en-US', { month: 'short' });
  const day = targetMonday.getDate();
  
  return `${month} ${day}`;
}

export default function TimelineHeader({ weeks }: TimelineHeaderProps) {
  return (
    <thead>
      <tr>
        {weeks.map((week) => {
          const match = week.match(/(\d{4})-W(\d{2})/);
          const year = match ? match[1] : '';
          const weekNum = match ? `W${match[2]}` : week;
          
          return (
            <th key={week}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                <div style={{ fontWeight: 600, fontSize: '13px' }}>
                  {weekNum}
                </div>
                <div style={{ 
                  fontWeight: 400, 
                  fontSize: '9px', 
                  opacity: 0.5,
                  lineHeight: 1,
                }}>
                  {year}
                </div>
                <div style={{ 
                  fontWeight: 400, 
                  fontSize: '10px', 
                  opacity: 0.6,
                  lineHeight: 1,
                }}>
                  {getMondayFromISOWeek(week)}
                </div>
              </div>
            </th>
          );
        })}
      </tr>
    </thead>
  );
}
