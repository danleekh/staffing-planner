package backend

import (
	"fmt"
)

type ValidationWarning struct {
	Type       string // "over_allocation", "invalid_pct", "under_allocated"
	Severity   string // "error", "warning", "info"
	Message    string
	EngineerID string
	Week       WeekISO
	Details    map[string]interface{}
}

// validateEngineerAssignments checks for common issues once assignments are expanded to individual engineers
func validateEngineerAssignments(assignments []EngineerAssignment, engineers []Engineer, weeks []WeekISO) []ValidationWarning {
	var warnings []ValidationWarning

	// Build engineer map for quick lookup
	engMap := make(map[EngineerID]Engineer)
	for _, eng := range engineers {
		engMap[eng.ID] = eng
	}

	// Check allocation percentages are in valid range
	for _, a := range assignments {
		if a.AllocationPct < 0.0 || a.AllocationPct > 1.0 {
			warnings = append(warnings, ValidationWarning{
				Type:       "invalid_pct",
				Severity:   "error",
				Message:    fmt.Sprintf("Invalid allocation percentage: %.2f (must be between 0.0 and 1.0)", a.AllocationPct),
				EngineerID: a.EngineerID,
				Week:       a.StartWeek,
				Details: map[string]interface{}{
					"initiative_id":  a.InitiativeID,
					"allocation_pct": a.AllocationPct,
				},
			})
		}
	}

	// Check for over-allocation per engineer per week
	engineerWeekAllocation := make(map[EngineerID]map[WeekISO]float64)
	for _, a := range assignments {
		if _, exists := engineerWeekAllocation[a.EngineerID]; !exists {
			engineerWeekAllocation[a.EngineerID] = make(map[WeekISO]float64)
		}

		startIdx := indexOf(weeks, a.StartWeek)
		if startIdx < 0 {
			continue
		}

		for i := 0; i < a.DurationW && startIdx+i < len(weeks); i++ {
			w := weeks[startIdx+i]
			engineerWeekAllocation[a.EngineerID][w] += a.AllocationPct
		}
	}

	// Report over-allocations (>100%)
	for engID, weekAlloc := range engineerWeekAllocation {
		eng, exists := engMap[engID]
		if !exists {
			continue
		}

		for week, totalAlloc := range weekAlloc {
			if totalAlloc > 1.0 {
				warnings = append(warnings, ValidationWarning{
					Type:       "over_allocation",
					Severity:   "warning",
					Message:    fmt.Sprintf("%s is over-allocated in week %s: %.0f%%", eng.Name, week, totalAlloc*100),
					EngineerID: engID,
					Week:       week,
					Details: map[string]interface{}{
						"total_allocation": totalAlloc,
						"percentage":       totalAlloc * 100,
					},
				})
			}
		}
	}

	return warnings
}

// ValidateTeamAssignments expands team assignments down to engineers and reuses existing validation checks.
func ValidateTeamAssignments(teamAssignments []TeamAssignment, teams map[TeamID]Team, engineers []Engineer, weeks []WeekISO) []ValidationWarning {
	var warnings []ValidationWarning

	// Ensure every team has at least one engineer
	teamMembers := make(map[TeamID]int)
	for _, eng := range engineers {
		teamMembers[eng.TeamID]++
	}
	for id, team := range teams {
		if teamMembers[id] == 0 {
			warnings = append(warnings, ValidationWarning{
				Type:     "team_without_engineers",
				Severity: "warning",
				Message:  fmt.Sprintf("Team %s has no engineers assigned", team.Name),
				Details: map[string]interface{}{
					"team_id": id,
				},
			})
		}
	}

	engineerAssignments := deriveEngineerAssignments(teams, engineers, teamAssignments)
	warnings = append(warnings, validateEngineerAssignments(engineerAssignments, engineers, weeks)...)
	return warnings
}

// PrintWarnings outputs validation warnings to console
func PrintWarnings(warnings []ValidationWarning) {
	if len(warnings) == 0 {
		fmt.Println("✅ No validation warnings")
		return
	}

	fmt.Printf("⚠️  Found %d validation warning(s):\n", len(warnings))
	for i, w := range warnings {
		icon := "⚠️"
		if w.Severity == "error" {
			icon = "🔴"
		} else if w.Severity == "info" {
			icon = "ℹ️"
		}
		fmt.Printf("  %d. %s [%s] %s\n", i+1, icon, w.Type, w.Message)
	}
}
