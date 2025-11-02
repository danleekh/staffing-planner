package backend

import (
	"fmt"
	"os"

	"gopkg.in/yaml.v3"
)

// YAML data structures (snake_case for YAML mapping)
type YAMLInitiative struct {
	ID            string  `yaml:"id"`
	Name          string  `yaml:"name"`
	PlannedStart  string  `yaml:"planned_start"`
	PlannedEnd    string  `yaml:"planned_end"`
	HardStart     *string `yaml:"hard_start,omitempty"`
	HardDeadline  *string `yaml:"hard_deadline,omitempty"`
	TotalStoryPts int     `yaml:"total_story_pts"`
}

type YAMLEngineer struct {
	ID           string   `yaml:"id"`
	Name         string   `yaml:"name"`
	CapacityName string   `yaml:"capacity_name"`
	SPPerWeek    int      `yaml:"sp_per_week"`
	Competencies []string `yaml:"competencies"`
	TeamID       string   `yaml:"team_id,omitempty"`
}

type YAMLTeam struct {
	ID                 string   `yaml:"id"`
	Name               string   `yaml:"name"`
	LeadEngineerID     *string  `yaml:"lead_engineer_id,omitempty"`
	CapacityAdjustment *float64 `yaml:"capacity_adjustment,omitempty"`
	Notes              string   `yaml:"notes,omitempty"`
}

type YAMLTeamAssignment struct {
	InitiativeID  string   `yaml:"initiative_id"`
	TeamID        string   `yaml:"team_id"`
	StartWeek     string   `yaml:"start_week"`
	DurationWeeks int      `yaml:"duration_weeks"`
	AllocationPct *float64 `yaml:"allocation_pct,omitempty"`
}

type YAMLConfig struct {
	StartWeek string `yaml:"start_week"`
	EndWeek   string `yaml:"end_week"`
}

type YAMLData struct {
	Initiatives     []YAMLInitiative     `yaml:"initiatives"`
	Teams           []YAMLTeam           `yaml:"teams"`
	Engineers       []YAMLEngineer       `yaml:"engineers"`
	TeamAssignments []YAMLTeamAssignment `yaml:"team_assignments"`
	Assignments     []struct {
		InitiativeID  string   `yaml:"initiative_id"`
		EngineerID    string   `yaml:"engineer_id"`
		StartWeek     string   `yaml:"start_week"`
		DurationWeeks int      `yaml:"duration_weeks"`
		AllocationPct *float64 `yaml:"allocation_pct,omitempty"`
	} `yaml:"assignments"` // legacy support
	Config YAMLConfig `yaml:"config"`
}

func (data *YAMLData) normalizeTeams() {
	if len(data.Teams) > 0 || len(data.TeamAssignments) > 0 {
		// Ensure engineers without explicit team pick the first matching team with same name or create fallback
		teamIDs := make(map[string]bool, len(data.Teams))
		for _, t := range data.Teams {
			teamIDs[t.ID] = true
		}

		for i := range data.Engineers {
			if data.Engineers[i].TeamID == "" {
				teamID := fmt.Sprintf("team_%s", data.Engineers[i].ID)
				if !teamIDs[teamID] {
					data.Teams = append(data.Teams, YAMLTeam{
						ID:   teamID,
						Name: fmt.Sprintf("%s Team", data.Engineers[i].Name),
					})
					teamIDs[teamID] = true
				}
				data.Engineers[i].TeamID = teamID
			}
		}
		return
	}

	// Legacy format without teams: synthesize single-member teams
	teamAssignments := make([]YAMLTeamAssignment, 0, len(data.Assignments))

	for i := range data.Engineers {
		eng := &data.Engineers[i]
		teamID := fmt.Sprintf("team_%s", eng.ID)
		eng.TeamID = teamID
		data.Teams = append(data.Teams, YAMLTeam{
			ID:   teamID,
			Name: fmt.Sprintf("%s Team", eng.Name),
		})
	}

	teamLookup := make(map[string]string, len(data.Engineers))
	for _, eng := range data.Engineers {
		teamLookup[eng.ID] = eng.TeamID
	}

	for _, legacy := range data.Assignments {
		allocation := legacy.AllocationPct
		teamAssignments = append(teamAssignments, YAMLTeamAssignment{
			InitiativeID:  legacy.InitiativeID,
			TeamID:        teamLookup[legacy.EngineerID],
			StartWeek:     legacy.StartWeek,
			DurationWeeks: legacy.DurationWeeks,
			AllocationPct: allocation,
		})
	}

	data.TeamAssignments = teamAssignments
	data.Assignments = nil
}

// LoadDataFromYAML reads and parses the YAML file
func LoadDataFromYAML(filePath string) (map[InitiativeID]Initiative, map[TeamID]Team, []Engineer, []TeamAssignment, []WeekISO, error) {
	// Read file
	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, nil, nil, nil, nil, fmt.Errorf("failed to read YAML file: %w", err)
	}

	// Parse YAML
	var yamlData YAMLData
	if err := yaml.Unmarshal(data, &yamlData); err != nil {
		return nil, nil, nil, nil, nil, fmt.Errorf("failed to parse YAML: %w", err)
	}

	yamlData.normalizeTeams()

	// Convert initiatives
	initiatives := make(map[InitiativeID]Initiative)
	for _, yi := range yamlData.Initiatives {
		initiatives[yi.ID] = Initiative{
			ID:            yi.ID,
			Name:          yi.Name,
			PlannedStart:  yi.PlannedStart,
			PlannedEnd:    yi.PlannedEnd,
			HardStart:     yi.HardStart,
			HardDeadline:  yi.HardDeadline,
			TotalStoryPts: yi.TotalStoryPts,
		}
	}

	// Convert teams
	teams := make(map[TeamID]Team)
	for _, yt := range yamlData.Teams {
		var capAdj *float64
		if yt.CapacityAdjustment != nil {
			val := *yt.CapacityAdjustment
			capAdj = &val
		}
		var leadID *EngineerID
		if yt.LeadEngineerID != nil {
			id := EngineerID(*yt.LeadEngineerID)
			leadID = &id
		}
		teams[TeamID(yt.ID)] = Team{
			ID:                 TeamID(yt.ID),
			Name:               yt.Name,
			LeadEngineerID:     leadID,
			CapacityAdjustment: capAdj,
			Notes:              yt.Notes,
		}
	}

	// Convert engineers
	engineers := make([]Engineer, 0, len(yamlData.Engineers))
	for _, ye := range yamlData.Engineers {
		engineers = append(engineers, Engineer{
			ID:           ye.ID,
			Name:         ye.Name,
			CapacityName: ye.CapacityName,
			SPPerWeek:    ye.SPPerWeek,
			Competencies: ye.Competencies,
			TeamID:       TeamID(ye.TeamID),
		})
	}

	// Convert team assignments
	teamAssignments := make([]TeamAssignment, 0, len(yamlData.TeamAssignments))
	for _, ya := range yamlData.TeamAssignments {
		allocationPct := 1.0 // Default to 100%
		if ya.AllocationPct != nil {
			allocationPct = *ya.AllocationPct
		}
		teamAssignments = append(teamAssignments, TeamAssignment{
			InitiativeID:  ya.InitiativeID,
			TeamID:        ya.TeamID,
			StartWeek:     ya.StartWeek,
			DurationW:     ya.DurationWeeks,
			AllocationPct: allocationPct,
		})
	}

	// Generate weeks
	weeks := WeeksBetween(yamlData.Config.StartWeek, yamlData.Config.EndWeek)

	return initiatives, teams, engineers, teamAssignments, weeks, nil
}

// SaveDataToYAML writes the current data back to the YAML file
func SaveDataToYAML(filePath string, initiatives map[InitiativeID]Initiative, teams map[TeamID]Team, engineers []Engineer, assignments []TeamAssignment) error {
	// Read existing file to preserve config
	data, err := os.ReadFile(filePath)
	if err != nil {
		return fmt.Errorf("failed to read YAML file: %w", err)
	}

	var yamlData YAMLData
	if err := yaml.Unmarshal(data, &yamlData); err != nil {
		return fmt.Errorf("failed to parse YAML: %w", err)
	}

	// Convert initiatives back to YAML format
	yamlData.Initiatives = []YAMLInitiative{}
	for _, ini := range initiatives {
		yamlData.Initiatives = append(yamlData.Initiatives, YAMLInitiative{
			ID:            ini.ID,
			Name:          ini.Name,
			PlannedStart:  ini.PlannedStart,
			PlannedEnd:    ini.PlannedEnd,
			HardStart:     ini.HardStart,
			HardDeadline:  ini.HardDeadline,
			TotalStoryPts: ini.TotalStoryPts,
		})
	}

	// Convert teams back to YAML format
	yamlData.Teams = []YAMLTeam{}
	for _, team := range teams {
		var lead *string
		if team.LeadEngineerID != nil {
			id := string(*team.LeadEngineerID)
			lead = &id
		}
		var capAdj *float64
		if team.CapacityAdjustment != nil {
			val := *team.CapacityAdjustment
			capAdj = &val
		}
		yamlData.Teams = append(yamlData.Teams, YAMLTeam{
			ID:                 string(team.ID),
			Name:               team.Name,
			LeadEngineerID:     lead,
			CapacityAdjustment: capAdj,
			Notes:              team.Notes,
		})
	}

	// Convert engineers back to YAML format
	yamlData.Engineers = []YAMLEngineer{}
	for _, eng := range engineers {
		yamlData.Engineers = append(yamlData.Engineers, YAMLEngineer{
			ID:           eng.ID,
			Name:         eng.Name,
			CapacityName: eng.CapacityName,
			SPPerWeek:    eng.SPPerWeek,
			Competencies: eng.Competencies,
			TeamID:       string(eng.TeamID),
		})
	}

	// Convert team assignments back to YAML format
	yamlData.TeamAssignments = []YAMLTeamAssignment{}
	for _, assign := range assignments {
		yamlAssign := YAMLTeamAssignment{
			InitiativeID:  assign.InitiativeID,
			TeamID:        assign.TeamID,
			StartWeek:     assign.StartWeek,
			DurationWeeks: assign.DurationW,
		}
		// Only include allocation_pct if not 1.0
		if assign.AllocationPct != 1.0 {
			yamlAssign.AllocationPct = &assign.AllocationPct
		}
		yamlData.TeamAssignments = append(yamlData.TeamAssignments, yamlAssign)
	}
	yamlData.Assignments = nil

	// Marshal back to YAML
	output, err := yaml.Marshal(&yamlData)
	if err != nil {
		return fmt.Errorf("failed to marshal YAML: %w", err)
	}

	// Write to file
	if err := os.WriteFile(filePath, output, 0644); err != nil {
		return fmt.Errorf("failed to write YAML file: %w", err)
	}

	return nil
}
