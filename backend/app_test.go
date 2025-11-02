package backend

import (
	"testing"
)

// Helper function to create test app with custom data
func createTestApp(initiatives map[InitiativeID]Initiative, engineers []Engineer, assignments []Assignment) *App {
	return &App{
		initiatives: initiatives,
		engineers:   engineers,
		assignments: assignments,
		weeks:       WeeksBetween("2025-W01", "2025-W52"),
	}
}

// Helper function to find a bar for a specific engineer and initiative
func findBarForEngineer(view *EngineerScheduleView, engineerID EngineerID, initiativeID InitiativeID) *InitiativeBar {
	for _, row := range view.EngineerRows {
		if row.Engineer.ID == engineerID {
			for i, bar := range row.InitiativeBars {
				if bar.InitiativeID == initiativeID {
					return &row.InitiativeBars[i]
				}
			}
		}
	}
	return nil
}

// Test 1.1: Full Coverage Assignment
func TestInitiativeBar_FullCoverage(t *testing.T) {
	// Given
	initiative := Initiative{
		ID:            "iniA",
		Name:          "API Refactor",
		PlannedStart:  "2025-02-10", // W07
		PlannedEnd:    "2025-04-04", // W14
		TotalStoryPts: 160,
	}

	engineer := Engineer{
		ID:        "e1",
		Name:      "Bob Kumar",
		SPPerWeek: 20,
	}

	assignment := Assignment{
		InitiativeID:  "iniA",
		EngineerID:    "e1",
		StartWeek:     "2025-W07",
		DurationW:     8,
		AllocationPct: 1.0,
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniA": initiative},
		[]Engineer{engineer},
		[]Assignment{assignment},
	)

	// When
	view, err := app.GetEngineerScheduleView()

	// Then
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	if len(view.EngineerRows) != 1 {
		t.Fatalf("Expected 1 row, got %d", len(view.EngineerRows))
	}

	row := view.EngineerRows[0]
	if row.Engineer.Name != "Bob Kumar" {
		t.Errorf("Expected engineer name 'Bob Kumar', got '%s'", row.Engineer.Name)
	}

	if len(row.InitiativeBars) != 1 {
		t.Fatalf("Expected 1 bar, got %d", len(row.InitiativeBars))
	}

	bar := row.InitiativeBars[0]
	if bar.InitiativeID != "iniA" {
		t.Errorf("Expected initiative ID 'iniA', got '%s'", bar.InitiativeID)
	}
	if bar.InitiativeName != "API Refactor" {
		t.Errorf("Expected initiative name 'API Refactor', got '%s'", bar.InitiativeName)
	}
	if bar.InitiativeStartWeek != "2025-W07" {
		t.Errorf("Expected initiative start week '2025-W07', got '%s'", bar.InitiativeStartWeek)
	}
	if bar.InitiativeEndWeek != "2025-W14" {
		t.Errorf("Expected initiative end week '2025-W14', got '%s'", bar.InitiativeEndWeek)
	}
	if bar.InitiativeDuration != 8 {
		t.Errorf("Expected initiative duration 8, got %d", bar.InitiativeDuration)
	}
	if bar.AssignmentStartWeek != "2025-W07" {
		t.Errorf("Expected assignment start week '2025-W07', got '%s'", bar.AssignmentStartWeek)
	}
	if bar.AssignmentEndWeek != "2025-W14" {
		t.Errorf("Expected assignment end week '2025-W14', got '%s'", bar.AssignmentEndWeek)
	}
	if bar.AssignmentDuration != 8 {
		t.Errorf("Expected assignment duration 8, got %d", bar.AssignmentDuration)
	}
	if bar.AllocationPct != 1.0 {
		t.Errorf("Expected allocation 1.0, got %f", bar.AllocationPct)
	}
	if bar.OffsetFromStart != 0 {
		t.Errorf("Expected offset from start 0, got %d", bar.OffsetFromStart)
	}
	if bar.OffsetFromEnd != 0 {
		t.Errorf("Expected offset from end 0, got %d", bar.OffsetFromEnd)
	}
	if bar.AllocatedSPPerWeek != 20.0 {
		t.Errorf("Expected allocated SP per week 20.0, got %f", bar.AllocatedSPPerWeek)
	}
	if bar.TotalAllocatedSP != 160.0 {
		t.Errorf("Expected total allocated SP 160.0, got %f", bar.TotalAllocatedSP)
	}
}

// Test 1.2: Partial Coverage - End Portion
func TestInitiativeBar_PartialCoverage_EndPortion(t *testing.T) {
	// Given
	initiative := Initiative{
		ID:            "iniB",
		Name:          "Mobile App v2",
		PlannedStart:  "2025-01-20", // W04
		PlannedEnd:    "2025-04-11", // W15
		TotalStoryPts: 240,
	}

	engineer := Engineer{
		ID:        "e1",
		Name:      "Alice Chen",
		SPPerWeek: 25,
	}

	assignment := Assignment{
		InitiativeID:  "iniB",
		EngineerID:    "e1",
		StartWeek:     "2025-W12",
		DurationW:     4,
		AllocationPct: 0.3,
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniB": initiative},
		[]Engineer{engineer},
		[]Assignment{assignment},
	)

	// When
	view, err := app.GetEngineerScheduleView()

	// Then
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	bar := view.EngineerRows[0].InitiativeBars[0]

	if bar.InitiativeStartWeek != "2025-W04" {
		t.Errorf("Expected initiative start week '2025-W04', got '%s'", bar.InitiativeStartWeek)
	}
	if bar.InitiativeEndWeek != "2025-W15" {
		t.Errorf("Expected initiative end week '2025-W15', got '%s'", bar.InitiativeEndWeek)
	}
	if bar.InitiativeDuration != 12 {
		t.Errorf("Expected initiative duration 12, got %d", bar.InitiativeDuration)
	}
	if bar.AssignmentStartWeek != "2025-W12" {
		t.Errorf("Expected assignment start week '2025-W12', got '%s'", bar.AssignmentStartWeek)
	}
	if bar.AssignmentEndWeek != "2025-W15" {
		t.Errorf("Expected assignment end week '2025-W15', got '%s'", bar.AssignmentEndWeek)
	}
	if bar.AssignmentDuration != 4 {
		t.Errorf("Expected assignment duration 4, got %d", bar.AssignmentDuration)
	}
	if bar.OffsetFromStart != 8 {
		t.Errorf("Expected offset from start 8, got %d", bar.OffsetFromStart)
	}
	if bar.OffsetFromEnd != 0 {
		t.Errorf("Expected offset from end 0, got %d", bar.OffsetFromEnd)
	}
	if bar.AllocatedSPPerWeek != 7.5 {
		t.Errorf("Expected allocated SP per week 7.5, got %f", bar.AllocatedSPPerWeek)
	}
	if bar.TotalAllocatedSP != 30.0 {
		t.Errorf("Expected total allocated SP 30.0, got %f", bar.TotalAllocatedSP)
	}
}

// Test 1.3: Partial Coverage - Middle Portion
func TestInitiativeBar_PartialCoverage_MiddlePortion(t *testing.T) {
	// Given
	initiative := Initiative{
		ID:            "iniC",
		Name:          "Analytics Dashboard",
		PlannedStart:  "2025-03-10", // W11
		PlannedEnd:    "2025-06-20", // W25
		TotalStoryPts: 300,
	}

	engineer := Engineer{
		ID:        "e2",
		Name:      "Carol Davis",
		SPPerWeek: 25,
	}

	assignment := Assignment{
		InitiativeID:  "iniC",
		EngineerID:    "e2",
		StartWeek:     "2025-W16",
		DurationW:     5,
		AllocationPct: 0.4,
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniC": initiative},
		[]Engineer{engineer},
		[]Assignment{assignment},
	)

	// When
	view, err := app.GetEngineerScheduleView()

	// Then
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	bar := view.EngineerRows[0].InitiativeBars[0]

	if bar.InitiativeDuration != 15 {
		t.Errorf("Expected initiative duration 15, got %d", bar.InitiativeDuration)
	}
	if bar.AssignmentDuration != 5 {
		t.Errorf("Expected assignment duration 5, got %d", bar.AssignmentDuration)
	}
	if bar.OffsetFromStart != 5 {
		t.Errorf("Expected offset from start 5, got %d", bar.OffsetFromStart)
	}
	if bar.OffsetFromEnd != 5 {
		t.Errorf("Expected offset from end 5, got %d", bar.OffsetFromEnd)
	}
	if bar.AllocatedSPPerWeek != 10.0 {
		t.Errorf("Expected allocated SP per week 10.0, got %f", bar.AllocatedSPPerWeek)
	}
	if bar.TotalAllocatedSP != 50.0 {
		t.Errorf("Expected total allocated SP 50.0, got %f", bar.TotalAllocatedSP)
	}
}

// Test 2.1: Multiple Initiatives Per Engineer
func TestEngineerRow_MultipleInitiatives(t *testing.T) {
	// Given
	initiatives := map[InitiativeID]Initiative{
		"iniA": {
			ID:            "iniA",
			Name:          "Platform Migration",
			PlannedStart:  "2025-01-06",
			PlannedEnd:    "2025-03-14",
			TotalStoryPts: 180,
		},
		"iniB": {
			ID:            "iniB",
			Name:          "API Refactor",
			PlannedStart:  "2025-02-10",
			PlannedEnd:    "2025-04-04",
			TotalStoryPts: 160,
		},
	}

	engineer := Engineer{
		ID:        "e1",
		Name:      "Alice Chen",
		SPPerWeek: 25,
	}

	assignments := []Assignment{
		{
			InitiativeID:  "iniA",
			EngineerID:    "e1",
			StartWeek:     "2025-W02",
			DurationW:     10,
			AllocationPct: 0.5,
		},
		{
			InitiativeID:  "iniB",
			EngineerID:    "e1",
			StartWeek:     "2025-W02",
			DurationW:     10,
			AllocationPct: 0.5,
		},
	}

	app := createTestApp(initiatives, []Engineer{engineer}, assignments)

	// When
	view, err := app.GetEngineerScheduleView()

	// Then
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	if len(view.EngineerRows) != 1 {
		t.Fatalf("Expected 1 row, got %d", len(view.EngineerRows))
	}

	row := view.EngineerRows[0]
	if len(row.InitiativeBars) != 2 {
		t.Fatalf("Expected 2 bars, got %d", len(row.InitiativeBars))
	}

	// Verify both bars are present
	barNames := make(map[string]bool)
	for _, bar := range row.InitiativeBars {
		barNames[bar.InitiativeName] = true
		if bar.AllocationPct != 0.5 {
			t.Errorf("Expected allocation 0.5, got %f for %s", bar.AllocationPct, bar.InitiativeName)
		}
		if bar.AllocatedSPPerWeek != 12.5 {
			t.Errorf("Expected allocated SP per week 12.5, got %f for %s", bar.AllocatedSPPerWeek, bar.InitiativeName)
		}
	}

	if !barNames["Platform Migration"] {
		t.Error("Expected 'Platform Migration' bar not found")
	}
	if !barNames["API Refactor"] {
		t.Error("Expected 'API Refactor' bar not found")
	}
}

// Test 3.1: Single Week Initiative
func TestInitiativeBar_SingleWeek(t *testing.T) {
	// Given
	initiative := Initiative{
		ID:            "iniA",
		Name:          "Hotfix",
		PlannedStart:  "2025-02-10", // W07
		PlannedEnd:    "2025-02-16", // W07 (same week)
		TotalStoryPts: 10,
	}

	engineer := Engineer{
		ID:        "e1",
		Name:      "Bob Kumar",
		SPPerWeek: 20,
	}

	assignment := Assignment{
		InitiativeID:  "iniA",
		EngineerID:    "e1",
		StartWeek:     "2025-W07",
		DurationW:     1,
		AllocationPct: 1.0,
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniA": initiative},
		[]Engineer{engineer},
		[]Assignment{assignment},
	)

	// When
	view, err := app.GetEngineerScheduleView()

	// Then
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	bar := view.EngineerRows[0].InitiativeBars[0]

	if bar.InitiativeDuration != 1 {
		t.Errorf("Expected initiative duration 1, got %d", bar.InitiativeDuration)
	}
	if bar.AssignmentDuration != 1 {
		t.Errorf("Expected assignment duration 1, got %d", bar.AssignmentDuration)
	}
	if bar.OffsetFromStart != 0 {
		t.Errorf("Expected offset from start 0, got %d", bar.OffsetFromStart)
	}
	if bar.OffsetFromEnd != 0 {
		t.Errorf("Expected offset from end 0, got %d", bar.OffsetFromEnd)
	}
	if bar.TotalAllocatedSP != 20.0 {
		t.Errorf("Expected total allocated SP 20.0, got %f", bar.TotalAllocatedSP)
	}
}

// Test 3.2: Zero Allocation (Default to 100%)
func TestInitiativeBar_ZeroAllocationDefaultsToFull(t *testing.T) {
	// Given
	initiative := Initiative{
		ID:            "iniA",
		Name:          "API Refactor",
		PlannedStart:  "2025-02-10",
		PlannedEnd:    "2025-04-04",
		TotalStoryPts: 160,
	}

	engineer := Engineer{
		ID:        "e1",
		Name:      "Bob Kumar",
		SPPerWeek: 20,
	}

	assignment := Assignment{
		InitiativeID:  "iniA",
		EngineerID:    "e1",
		StartWeek:     "2025-W07",
		DurationW:     8,
		AllocationPct: 0.0, // Should default to 1.0
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniA": initiative},
		[]Engineer{engineer},
		[]Assignment{assignment},
	)

	// When
	view, err := app.GetEngineerScheduleView()

	// Then
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	bar := view.EngineerRows[0].InitiativeBars[0]

	if bar.AllocationPct != 1.0 {
		t.Errorf("Expected allocation 1.0, got %f", bar.AllocationPct)
	}
	if bar.AllocatedSPPerWeek != 20.0 {
		t.Errorf("Expected allocated SP per week 20.0, got %f", bar.AllocatedSPPerWeek)
	}
	if bar.TotalAllocatedSP != 160.0 {
		t.Errorf("Expected total allocated SP 160.0, got %f", bar.TotalAllocatedSP)
	}
}

// Test 3.4: Engineer with No Assignments
func TestEngineerRow_NoAssignments(t *testing.T) {
	// Given
	engineer := Engineer{
		ID:        "e1",
		Name:      "Bob Kumar",
		SPPerWeek: 20,
	}

	app := createTestApp(
		map[InitiativeID]Initiative{},
		[]Engineer{engineer},
		[]Assignment{}, // No assignments
	)

	// When
	view, err := app.GetEngineerScheduleView()

	// Then
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	if len(view.EngineerRows) != 1 {
		t.Fatalf("Expected 1 row, got %d", len(view.EngineerRows))
	}

	row := view.EngineerRows[0]
	if row.Engineer.Name != "Bob Kumar" {
		t.Errorf("Expected engineer name 'Bob Kumar', got '%s'", row.Engineer.Name)
	}
	if len(row.InitiativeBars) != 0 {
		t.Errorf("Expected 0 bars, got %d", len(row.InitiativeBars))
	}
}

// Test 4.1: Week Range Coverage
func TestView_WeeksArray(t *testing.T) {
	// Given
	app := createTestApp(
		map[InitiativeID]Initiative{},
		[]Engineer{},
		[]Assignment{},
	)

	// When
	view, err := app.GetEngineerScheduleView()

	// Then
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	if len(view.Weeks) != 52 {
		t.Errorf("Expected 52 weeks, got %d", len(view.Weeks))
	}
	if view.Weeks[0] != "2025-W01" {
		t.Errorf("Expected first week '2025-W01', got '%s'", view.Weeks[0])
	}
	if view.Weeks[51] != "2025-W52" {
		t.Errorf("Expected last week '2025-W52', got '%s'", view.Weeks[51])
	}
}

// Test 5.1: Week Difference Calculation
func TestWeekDiff(t *testing.T) {
	tests := []struct {
		name      string
		startWeek WeekISO
		endWeek   WeekISO
		expected  int
	}{
		{"Same week", "2025-W07", "2025-W07", 0},
		{"Next week", "2025-W07", "2025-W08", 1},
		{"Multiple weeks", "2025-W07", "2025-W14", 7},
		{"Across months", "2025-W10", "2025-W20", 10},
		{"End of year", "2025-W50", "2025-W52", 2},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := weekDiff(tt.startWeek, tt.endWeek)
			if result != tt.expected {
				t.Errorf("Expected %d, got %d", tt.expected, result)
			}
		})
	}
}

// Test 5.2: Date to Week Conversion
func TestDateToWeek(t *testing.T) {
	tests := []struct {
		name     string
		date     string
		expected WeekISO
	}{
		{"Start of year", "2025-01-06", "2025-W02"},
		{"Mid February", "2025-02-10", "2025-W07"},
		{"End March", "2025-03-31", "2025-W14"},
		{"Mid year", "2025-06-15", "2025-W24"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := dateToWeek(tt.date)
			if result != tt.expected {
				t.Errorf("Expected %s, got %s", tt.expected, result)
			}
		})
	}
}
