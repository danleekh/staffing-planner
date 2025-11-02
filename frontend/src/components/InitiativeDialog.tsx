type Initiative = {
  Name: string;
  TotalStoryPts: number;
  PlannedStart: string;
  PlannedEnd: string;
  HardStart?: string | null;
  HardDeadline?: string | null;
};

type InitiativeDialogProps = {
  initiative: Initiative | null;
  onClose: () => void;
};

export default function InitiativeDialog({ initiative, onClose }: InitiativeDialogProps) {
  if (!initiative) return null;

  return (
    <dialog id="dlg" open={!!initiative} onClose={onClose}>
      <div className="head">
        <h3>{initiative.Name}</h3>
        <button className="close" onClick={onClose}>
          Close
        </button>
      </div>
      <ul className="kv">
        <li>
          <b>Total SP</b>
          <span>{initiative.TotalStoryPts}</span>
        </li>
        <li>
          <b>Planned</b>
          <span>
            {initiative.PlannedStart} → {initiative.PlannedEnd}
          </span>
        </li>
        {initiative.HardStart && (
          <li>
            <b>Hard start</b>
            <span>{initiative.HardStart}</span>
          </li>
        )}
        {initiative.HardDeadline && (
          <li>
            <b>Deadline</b>
            <span>{initiative.HardDeadline}</span>
          </li>
        )}
      </ul>
    </dialog>
  );
}
