package backend

import (
	"fmt"
	"testing"
)

// Helper function to create test app with custom data
func createTestApp(initiatives map[InitiativeID]Initiative, engineers []Engineer, assignments []EngineerAssignment) *App {
	teams := make(map[TeamID]Team)
	engineersByID := make(map[EngineerID]*Engineer)
	for idx := range engineers {
		eng := &engineers[idx]
		if eng.TeamID == "" {
			eng.TeamID = TeamID(fmt.Sprintf("team_%s", eng.ID))
		}
		if _, exists := teams[eng.TeamID]; !exists {
			teams[eng.TeamID] = Team{
				ID:   eng.TeamID,
				Name: fmt.Sprintf("%s Team", eng.Name),
			}
		}
		engineersByID[eng.ID] = eng
	}

	teamAssignments := make([]TeamAssignment, 0, len(assignments))
	for _, assign := range assignments {
		eng := engineersByID[assign.EngineerID]
		teamAssignments = append(teamAssignments, TeamAssignment{
			InitiativeID:  assign.InitiativeID,
			TeamID:        eng.TeamID,
			StartWeek:     assign.StartWeek,
			DurationW:     assign.DurationW,
			AllocationPct: assign.AllocationPct,
		})
	}

	app := &App{
		initiatives: initiatives,
		teams:       teams,
		engineers:   engineers,
		teamAssigns: teamAssignments,
		weeks:       WeeksBetween("2025-W01", "2025-W52"),
	}
	app.assignments = deriveEngineerAssignments(app.teams, app.engineers, app.teamAssigns)
	return app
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

// Helper to retrieve weekly totals by week key
func findWeeklyTotal(view *EngineerScheduleView, week WeekISO) *WeeklyTotal {
	for i := range view.WeeklyTotals {
		if view.WeeklyTotals[i].Week == week {
			return &view.WeeklyTotals[i]
		}
	}
	return nil
}

// Test 1.1: Full Coverage EngineerAssignment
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

	assignment := EngineerAssignment{
		InitiativeID:  "iniA",
		EngineerID:    "e1",
		StartWeek:     "2025-W07",
		DurationW:     8,
		AllocationPct: 1.0,
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniA": initiative},
		[]Engineer{engineer},
		[]EngineerAssignment{assignment},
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

	assignment := EngineerAssignment{
		InitiativeID:  "iniB",
		EngineerID:    "e1",
		StartWeek:     "2025-W12",
		DurationW:     4,
		AllocationPct: 0.3,
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniB": initiative},
		[]Engineer{engineer},
		[]EngineerAssignment{assignment},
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

	assignment := EngineerAssignment{
		InitiativeID:  "iniC",
		EngineerID:    "e2",
		StartWeek:     "2025-W16",
		DurationW:     5,
		AllocationPct: 0.4,
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniC": initiative},
		[]Engineer{engineer},
		[]EngineerAssignment{assignment},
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

	assignments := []EngineerAssignment{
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

	assignment := EngineerAssignment{
		InitiativeID:  "iniA",
		EngineerID:    "e1",
		StartWeek:     "2025-W07",
		DurationW:     1,
		AllocationPct: 1.0,
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniA": initiative},
		[]Engineer{engineer},
		[]EngineerAssignment{assignment},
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

	assignment := EngineerAssignment{
		InitiativeID:  "iniA",
		EngineerID:    "e1",
		StartWeek:     "2025-W07",
		DurationW:     8,
		AllocationPct: 0.0, // Should default to 1.0
	}

	app := createTestApp(
		map[InitiativeID]Initiative{"iniA": initiative},
		[]Engineer{engineer},
		[]EngineerAssignment{assignment},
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
		[]EngineerAssignment{}, // No assignments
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
		[]EngineerAssignment{},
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

// Test: engineer totals and weekly totals are calculated per engineer without double-counting
func TestEngineerScheduleView_TotalsAndWeeklyTotals(t *testing.T) {
	initiatives := map[InitiativeID]Initiative{
		"iniA": {
			ID:           "iniA",
			Name:         "Onboarding Flow",
			PlannedStart: "2025-01-06", // W02
			PlannedEnd:   "2025-01-31", // W05
		},
	}
	engineers := []Engineer{
		{ID: "e1", Name: "Alice", SPPerWeek: 20},
		{ID: "e2", Name: "Bob", SPPerWeek: 10},
	}
	assignments := []EngineerAssignment{
		{InitiativeID: "iniA", EngineerID: "e1", StartWeek: "2025-W02", DurationW: 2, AllocationPct: 1.0},
		{InitiativeID: "iniA", EngineerID: "e2", StartWeek: "2025-W03", DurationW: 2, AllocationPct: 0.5},
	}

	app := createTestApp(initiatives, engineers, assignments)

	view, err := app.GetEngineerScheduleView()
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	engTotals := view.EngineerTotals
	if len(engTotals) != 2 {
		t.Fatalf("expected totals for 2 engineers, got %d", len(engTotals))
	}

	// Alice: 2 weeks * 20 SP = 40, average allocation 1.0, weeks with work 2
	aliceTotals, ok := engTotals["e1"]
	if !ok {
		t.Fatalf("expected totals for e1")
	}
	if aliceTotals.TotalSP != 40 {
		t.Errorf("expected Alice total SP 40, got %f", aliceTotals.TotalSP)
	}
	if aliceTotals.AverageAllocation != 1.0 {
		t.Errorf("expected Alice average allocation 1.0, got %f", aliceTotals.AverageAllocation)
	}
	if aliceTotals.WeeksWithWork != 2 {
		t.Errorf("expected Alice weeks with work 2, got %d", aliceTotals.WeeksWithWork)
	}

	// Bob: 2 weeks * (10 * 0.5) = 10, average allocation 0.5, weeks with work 2
	bobTotals, ok := engTotals["e2"]
	if !ok {
		t.Fatalf("expected totals for e2")
	}
	if bobTotals.TotalSP != 10 {
		t.Errorf("expected Bob total SP 10, got %f", bobTotals.TotalSP)
	}
	if bobTotals.AverageAllocation != 0.5 {
		t.Errorf("expected Bob average allocation 0.5, got %f", bobTotals.AverageAllocation)
	}
	if bobTotals.WeeksWithWork != 2 {
		t.Errorf("expected Bob weeks with work 2, got %d", bobTotals.WeeksWithWork)
	}

	// Weekly totals should reflect combined allocations
	checks := map[WeekISO]struct {
		wantSP   float64
		wantPerc float64
	}{
		"2025-W02": {wantSP: 20, wantPerc: 20.0 / 30.0},
		"2025-W03": {wantSP: 25, wantPerc: 25.0 / 30.0},
		"2025-W04": {wantSP: 5, wantPerc: 5.0 / 30.0},
	}

	for week, want := range checks {
		total := findWeeklyTotal(view, week)
		if total == nil {
			t.Fatalf("expected weekly total for %s", week)
		}
		if total.TotalSP != want.wantSP {
			t.Errorf("%s: expected total SP %.2f, got %.2f", week, want.wantSP, total.TotalSP)
		}
		if total.AllocationPct != want.wantPerc {
			t.Errorf("%s: expected allocation pct %.4f, got %.4f", week, want.wantPerc, total.AllocationPct)
		}
	}
}

func TestEngineerScheduleView_IncludesTeamMetadata(t *testing.T) {
	initiatives := map[InitiativeID]Initiative{
		"iniA": {
			ID:           "iniA",
			Name:         "Search Revamp",
			PlannedStart: "2025-01-06",
			PlannedEnd:   "2025-01-20",
		},
	}
	teams := map[TeamID]Team{
		"team_alpha": {ID: "team_alpha", Name: "Alpha Squad"},
	}
	engineers := []Engineer{
		{ID: "e1", Name: "Alice", SPPerWeek: 20, TeamID: "team_alpha"},
		{ID: "e2", Name: "Bob", SPPerWeek: 15, TeamID: "team_alpha"},
	}
	teamAssignments := []TeamAssignment{
		{InitiativeID: "iniA", TeamID: "team_alpha", StartWeek: "2025-W02", DurationW: 2, AllocationPct: 1.0},
	}
	app := &App{
		initiatives: initiatives,
		teams:       teams,
		engineers:   engineers,
		teamAssigns: teamAssignments,
		weeks:       WeeksBetween("2025-W01", "2025-W04"),
	}
	app.assignments = deriveEngineerAssignments(app.teams, app.engineers, app.teamAssigns)

	view, err := app.GetEngineerScheduleView()
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	if len(view.Teams) != 1 {
		t.Fatalf("expected 1 team summary, got %d", len(view.Teams))
	}
	team := view.Teams[0]
	if team.ID != "team_alpha" {
		t.Fatalf("expected team ID team_alpha, got %s", team.ID)
	}
	if team.Name != "Alpha Squad" {
		t.Fatalf("expected team name Alpha Squad, got %s", team.Name)
	}
	if len(team.MemberIDs) != 2 {
		t.Fatalf("expected 2 team members, got %d", len(team.MemberIDs))
	}
	if view.EngineerRows[0].Engineer.TeamName != "Alpha Squad" {
		t.Fatalf("expected engineer team name Alpha Squad, got %s", view.EngineerRows[0].Engineer.TeamName)
	}
}

// Test: weekDiff handles ISO year boundaries including week 53
func TestWeekDiffAcrossISOYears(t *testing.T) {
	tests := []struct {
		name      string
		startWeek WeekISO
		endWeek   WeekISO
		want      int
	}{
		{"Consecutive across year", "2020-W53", "2021-W01", 1},
		{"Same week", "2021-W01", "2021-W01", 0},
		{"Multi-year span", "2019-W52", "2021-W02", 55},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := weekDiff(tt.startWeek, tt.endWeek)
			if got != tt.want {
				t.Fatalf("expected %d, got %d", tt.want, got)
			}
		})
	}
}

// Test: initiatives with invalid planned dates should be ignored without panic
func TestEngineerScheduleView_SkipsInvalidInitiativeDates(t *testing.T) {
	initiatives := map[InitiativeID]Initiative{
		"iniA": {
			ID:           "iniA",
			Name:         "Broken Plan",
			PlannedStart: "not-a-date",
			PlannedEnd:   "2025-01-31",
		},
	}

	engineer := Engineer{ID: "e1", Name: "Alice", SPPerWeek: 20}
	assignments := []EngineerAssignment{
		{InitiativeID: "iniA", EngineerID: "e1", StartWeek: "2025-W02", DurationW: 2, AllocationPct: 1.0},
	}

	app := createTestApp(initiatives, []Engineer{engineer}, assignments)

	view, err := app.GetEngineerScheduleView()
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	if len(view.EngineerRows) != 1 {
		t.Fatalf("expected a single engineer row, got %d", len(view.EngineerRows))
	}

	if len(view.EngineerRows[0].InitiativeBars) != 0 {
		t.Fatalf("expected no bars when initiative dates are invalid, got %d", len(view.EngineerRows[0].InitiativeBars))
	}
}

// Test: GetInitiativesView aggregates engineer assignments into cells
func TestGetInitiativesView_BasicAggregation(t *testing.T) {
	initiatives := map[InitiativeID]Initiative{
		"iniA": {
			ID:   "iniA",
			Name: "Onboarding Flow",
		},
	}

	engineers := []Engineer{
		{ID: "e1", Name: "Alice"},
		{ID: "e2", Name: "Bob"},
	}

	assignments := []EngineerAssignment{
		{InitiativeID: "iniA", EngineerID: "e1", StartWeek: "2025-W02", DurationW: 2, AllocationPct: 1.0},
		{InitiativeID: "iniA", EngineerID: "e2", StartWeek: "2025-W03", DurationW: 1, AllocationPct: 0.5},
	}

	app := createTestApp(initiatives, engineers, assignments)

	view, err := app.GetInitiativesView()
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	if len(view.Rows) != 1 {
		t.Fatalf("expected 1 initiative row, got %d", len(view.Rows))
	}

	row := view.Rows[0]
	if row.Initiative.ID != "iniA" {
		t.Fatalf("expected initiative iniA, got %s", row.Initiative.ID)
	}

	var w02Cell, w03Cell *InitiativeCell
	for i := range row.Cells {
		if row.Cells[i].Week == "2025-W02" {
			w02Cell = &row.Cells[i]
		}
		if row.Cells[i].Week == "2025-W03" {
			w03Cell = &row.Cells[i]
		}
	}

	if w02Cell == nil || !w02Cell.HasEngineers {
		t.Fatalf("expected engineers in week 2025-W02")
	}
	if len(w02Cell.EngineerIDs) != 1 || w02Cell.EngineerIDs[0] != "e1" {
		t.Fatalf("expected e1 assigned in week 2025-W02, got %+v", w02Cell.EngineerIDs)
	}
	if w02Cell.Allocations["e1"] != 1.0 {
		t.Fatalf("expected allocation 1.0 for e1 in 2025-W02, got %f", w02Cell.Allocations["e1"])
	}

	if w03Cell == nil || !w03Cell.HasEngineers {
		t.Fatalf("expected engineers in week 2025-W03")
	}
	if len(w03Cell.EngineerIDs) != 2 {
		t.Fatalf("expected two engineers in week 2025-W03, got %d", len(w03Cell.EngineerIDs))
	}
	if w03Cell.Allocations["e1"] != 1.0 {
		t.Fatalf("expected allocation 1.0 for e1 in 2025-W03, got %f", w03Cell.Allocations["e1"])
	}
	if w03Cell.Allocations["e2"] != 0.5 {
		t.Fatalf("expected allocation 0.5 for e2 in 2025-W03, got %f", w03Cell.Allocations["e2"])
	}

	if len(view.Engineers) != 2 {
		t.Fatalf("expected engineer map seeded with 2 engineers, got %d", len(view.Engineers))
	}
}
