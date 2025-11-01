import { useState, useEffect } from "react";
import { initiativeColors } from "./colors";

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

type InitiativesFilterProps = {
  initiatives: Initiative[];
  colorMap: Record<InitiativeID, typeof initiativeColors[0]>;
  selectedIds: Set<InitiativeID>;
  onSelectionChange: (selectedIds: Set<InitiativeID>) => void;
};

export default function InitiativesFilter({
  initiatives,
  colorMap,
  selectedIds,
  onSelectionChange,
}: InitiativesFilterProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const allSelected = selectedIds.size === initiatives.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < initiatives.length;

  const handleToggle = (id: InitiativeID) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    onSelectionChange(newSet);
  };

  const handleSelectAll = () => {
    if (allSelected) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(initiatives.map((i) => i.ID)));
    }
  };

  return (
    <div className="initiatives-filter">
      <button
        className="filter-toggle"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
      >
        <span className="filter-icon">🎯</span>
        <span className="filter-label">
          Filter Initiatives ({selectedIds.size}/{initiatives.length})
        </span>
        <span className="filter-chevron">{isExpanded ? "▲" : "▼"}</span>
      </button>

      {isExpanded && (
        <div className="filter-dropdown">
          <div className="filter-controls">
            <button
              className="filter-control-btn"
              onClick={handleSelectAll}
            >
              {allSelected ? "Deselect All" : "Select All"}
            </button>
          </div>

          <div className="filter-list">
            {initiatives.map((ini) => {
              const isSelected = selectedIds.has(ini.ID);
              const color = colorMap[ini.ID];

              return (
                <label
                  key={ini.ID}
                  className={`filter-item ${isSelected ? "selected" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggle(ini.ID)}
                  />
                  <span
                    className="filter-color-box"
                    style={{ backgroundColor: color?.bg }}
                  />
                  <span className="filter-name">{ini.Name}</span>
                  <span className="filter-meta">
                    {ini.TotalStoryPts} SP
                    {ini.HardDeadline && " • 🔴"}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
