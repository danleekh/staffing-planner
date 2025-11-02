type TimelineHeaderProps = {
  weeks: string[];
};

export default function TimelineHeader({ weeks }: TimelineHeaderProps) {
  return (
    <thead>
      <tr>
        {weeks.map((week) => (
          <th key={week}>{week.replace("2025-", "")}</th>
        ))}
      </tr>
    </thead>
  );
}
