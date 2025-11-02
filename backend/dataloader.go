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
}

type YAMLAssignment struct {
	InitiativeID  string   `yaml:"initiative_id"`
	EngineerID    string   `yaml:"engineer_id"`
	StartWeek     string   `yaml:"start_week"`
	DurationWeeks int      `yaml:"duration_weeks"`
	AllocationPct *float64 `yaml:"allocation_pct,omitempty"` // Optional, defaults to 1.0
}

type YAMLConfig struct {
	StartWeek string `yaml:"start_week"`
	EndWeek   string `yaml:"end_week"`
}

type YAMLData struct {
	Initiatives []YAMLInitiative `yaml:"initiatives"`
	Engineers   []YAMLEngineer   `yaml:"engineers"`
	Assignments []YAMLAssignment `yaml:"assignments"`
	Config      YAMLConfig       `yaml:"config"`
}

// LoadDataFromYAML reads and parses the YAML file
func LoadDataFromYAML(filePath string) (map[InitiativeID]Initiative, []Engineer, []Assignment, []WeekISO, error) {
	// Read file
	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, nil, nil, nil, fmt.Errorf("failed to read YAML file: %w", err)
	}

	// Parse YAML
	var yamlData YAMLData
	if err := yaml.Unmarshal(data, &yamlData); err != nil {
		return nil, nil, nil, nil, fmt.Errorf("failed to parse YAML: %w", err)
	}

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

	// Convert engineers
	engineers := make([]Engineer, 0, len(yamlData.Engineers))
	for _, ye := range yamlData.Engineers {
		engineers = append(engineers, Engineer{
			ID:           ye.ID,
			Name:         ye.Name,
			CapacityName: ye.CapacityName,
			SPPerWeek:    ye.SPPerWeek,
			Competencies: ye.Competencies,
		})
	}

	// Convert assignments
	assignments := make([]Assignment, 0, len(yamlData.Assignments))
	for _, ya := range yamlData.Assignments {
		allocationPct := 1.0 // Default to 100%
		if ya.AllocationPct != nil {
			allocationPct = *ya.AllocationPct
		}
		assignments = append(assignments, Assignment{
			InitiativeID:  ya.InitiativeID,
			EngineerID:    ya.EngineerID,
			StartWeek:     ya.StartWeek,
			DurationW:     ya.DurationWeeks,
			AllocationPct: allocationPct,
		})
	}

	// Generate weeks
	weeks := WeeksBetween(yamlData.Config.StartWeek, yamlData.Config.EndWeek)

	return initiatives, engineers, assignments, weeks, nil
}
