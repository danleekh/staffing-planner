import { useState } from "react";
import { EngineerInfo, InitiativeID, TeamInfo, TeamID } from "./types";

type AllocationFormProps = {
  engineers: EngineerInfo[];
  teams: TeamInfo[];
  initiatives: Array<{ ID: string; Name: string }>;
  weeks: string[];
  onClose: () => void;
  onSubmit: (allocation: {
    initiativeId: string;
    teamId: TeamID;
    startWeek: string;
    durationWeeks: number;
    allocationPct: number;
  }) => void;
};

export default function AllocationForm({
  engineers,
  teams,
  initiatives,
  weeks,
  onClose,
  onSubmit,
}: AllocationFormProps) {
  const [initiativeId, setInitiativeId] = useState(initiatives[0]?.ID || "");
  const [teamId, setTeamId] = useState<TeamID>(teams[0]?.ID || "");
  const [startWeek, setStartWeek] = useState(weeks[0] || "");
  const [durationWeeks, setDurationWeeks] = useState(4);
  const [allocationPct, setAllocationPct] = useState(100);
  const teamMembers = new Map<TeamID, EngineerInfo[]>();
  teams.forEach((team) => {
    const members = engineers.filter((eng) => eng.TeamID === team.ID);
    teamMembers.set(team.ID, members);
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      initiativeId,
      teamId,
      startWeek,
      durationWeeks,
      allocationPct: allocationPct / 100,
    });
  };

  return (
    <dialog open style={{ 
      padding: 0, 
      border: "none", 
      borderRadius: "8px",
      boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
      maxWidth: "500px",
      width: "90%",
    }}>
      <form onSubmit={handleSubmit}>
        <div style={{ 
          background: "#2c3e50", 
          color: "#fff", 
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}>
          <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>
            Create Allocation
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              color: "#fff",
              fontSize: "24px",
              cursor: "pointer",
              padding: "0 4px",
            }}
          >
            ×
          </button>
        </div>

        <div style={{ padding: "20px" }}>
          <div style={{ marginBottom: "16px" }}>
            <label style={{ 
              display: "block", 
              marginBottom: "6px", 
              fontWeight: 600,
              fontSize: "13px",
              color: "#2c3e50",
            }}>
              Initiative
            </label>
            <select
              value={initiativeId}
              onChange={(e) => setInitiativeId(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                border: "1px solid #ddd",
                borderRadius: "4px",
                fontSize: "14px",
              }}
              required
            >
              {initiatives.map((ini) => (
                <option key={ini.ID} value={ini.ID}>
                  {ini.Name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label style={{ 
              display: "block", 
              marginBottom: "6px", 
              fontWeight: 600,
              fontSize: "13px",
              color: "#2c3e50",
            }}>
              Team
            </label>
            <select
              value={teamId}
              onChange={(e) => setTeamId(e.target.value as TeamID)}
              style={{
                width: "100%",
                padding: "8px 12px",
                border: "1px solid #ddd",
                borderRadius: "4px",
                fontSize: "14px",
              }}
              required
            >
              {teams.map((team) => (
                <option key={team.ID} value={team.ID}>
                  {team.Name}
                </option>
              ))}
            </select>
            <div style={{ marginTop: "8px", fontSize: "12px", color: "#666", lineHeight: 1.4 }}>
              <strong>Members:</strong>{" "}
              {teamMembers.get(teamId)?.map((eng) => `${eng.Name} (${eng.CapacityName})`).join(", ") || "—"}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
            <div>
              <label style={{ 
                display: "block", 
                marginBottom: "6px", 
                fontWeight: 600,
                fontSize: "13px",
                color: "#2c3e50",
              }}>
                Start Week
              </label>
              <select
                value={startWeek}
                onChange={(e) => setStartWeek(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                  fontSize: "14px",
                }}
                required
              >
                {weeks.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ 
                display: "block", 
                marginBottom: "6px", 
                fontWeight: 600,
                fontSize: "13px",
                color: "#2c3e50",
              }}>
                Duration (weeks)
              </label>
              <input
                type="number"
                min="1"
                max="52"
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(parseInt(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                  fontSize: "14px",
                }}
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={{ 
              display: "block", 
              marginBottom: "6px", 
              fontWeight: 600,
              fontSize: "13px",
              color: "#2c3e50",
            }}>
              Allocation: {allocationPct}%
            </label>
            <input
              type="range"
              min="10"
              max="100"
              step="10"
              value={allocationPct}
              onChange={(e) => setAllocationPct(parseInt(e.target.value))}
              style={{ width: "100%" }}
            />
            <div style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              fontSize: "11px",
              color: "#666",
              marginTop: "4px",
            }}>
              <span>10%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "10px 20px",
                border: "1px solid #ddd",
                background: "#fff",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: 500,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: "10px 20px",
                border: "none",
                background: "#2c3e50",
                color: "#fff",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              Create Allocation
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
