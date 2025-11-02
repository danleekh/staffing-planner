package backend

import (
	"context"
	"fmt"
	"sort"
	"strconv"
	"strings"
	"time"
)

type WeekISO = string
type InitiativeID = string
type EngineerID = string
type TeamID = string

type Initiative struct {
	ID            InitiativeID
	Name          string
	PlannedStart  string // ISO date
	PlannedEnd    string // ISO date
	HardStart     *string
	HardDeadline  *string
	TotalStoryPts int
}

type Engineer struct {
	ID           EngineerID
	Name         string
	CapacityName string
	SPPerWeek    int
	Competencies []string
	TeamID       TeamID
}

type Team struct {
	ID                 TeamID
	Name               string
	LeadEngineerID     *EngineerID
	CapacityAdjustment *float64
	Notes              string
}

type TeamAssignment struct {
	InitiativeID  InitiativeID
	TeamID        TeamID
	StartWeek     WeekISO // "YYYY-Www" (Mon-based)
	DurationW     int
	AllocationPct float64 // 0.0-1.0, defaults to 1.0 (100%)
}

type EngineerAssignment struct {
	InitiativeID  InitiativeID
	EngineerID    EngineerID
	StartWeek     WeekISO // "YYYY-Www" (Mon-based)
	DurationW     int
	AllocationPct float64 // 0.0-1.0, defaults to 1.0 (100%)
}

// --- View Models ---
// Two complementary views:
// 1. Engineer View: Shows each engineer's row with initiative assignments
// 2. Initiative View: Shows each initiative's row with engineer allocations

// Engineer View Models
type BarData struct {
	InitiativeID  InitiativeID // Which initiative
	AllocationPct float64      // Allocation percentage (0.0-1.0)
}

type Cell struct {
	Week   WeekISO
	Span   int       // How many weeks this cell spans
	HasBar bool      // Does this cell have initiative bars?
	Bars   []BarData // Multiple bars for stacked initiatives (if HasBar=true)
}

type Row struct {
	Engineer Engineer
	Cells    []Cell
}

type SchedulePage struct {
	Weeks       []WeekISO
	Rows        []Row
	Initiatives map[InitiativeID]Initiative
}

// Initiative View Models
type InitiativeCell struct {
	Week         WeekISO
	Span         int                    // How many weeks this cell spans
	HasEngineers bool                   // Are there engineers assigned?
	EngineerIDs  []EngineerID           // Which engineers (if HasEngineers=true)
	Allocations  map[EngineerID]float64 // Allocation percentage per engineer (0.0-1.0)
}

type InitiativeRow struct {
	Initiative Initiative
	Cells      []InitiativeCell
}

type InitiativesPage struct {
	Weeks     []WeekISO
	Rows      []InitiativeRow
	Engineers map[EngineerID]Engineer
}

// --- Engineer Initiative View Models ---
// New view model with pre-calculated positions for rendering

type EngineerInfo struct {
	ID           EngineerID
	Name         string
	CapacityName string
	SPPerWeek    int
	Competencies []string
	TeamID       TeamID
	TeamName     string
}

type TeamInfo struct {
	ID             TeamID
	Name           string
	LeadEngineerID *EngineerID
	MemberIDs      []EngineerID
}

type InitiativeBar struct {
	// Initiative metadata
	InitiativeID      InitiativeID
	InitiativeName    string
	InitiativeTotalSP int

	// Timeline info (in weeks)
	InitiativeStartWeek WeekISO
	InitiativeEndWeek   WeekISO
	InitiativeDuration  int

	// Engineer's assignment info
	AssignmentStartWeek WeekISO
	AssignmentEndWeek   WeekISO
	AssignmentDuration  int
	AllocationPct       float64

	// Position info for rendering
	OffsetFromStart int // Weeks between initiative start and assignment start
	OffsetFromEnd   int // Weeks between assignment end and initiative end

	// Derived values
	AllocatedSPPerWeek float64
	TotalAllocatedSP   float64
}

type EngineerRow struct {
	Engineer       EngineerInfo
	InitiativeBars []InitiativeBar
}

type WeeklyTotal struct {
	Week          WeekISO
	AllocationPct float64 // Total allocation percentage for this week
	TotalSP       float64 // Total SP allocated for this week
}

type EngineerTotal struct {
	TotalSP           float64 // Total SP across all weeks
	AverageAllocation float64 // Average allocation percentage
	WeeksWithWork     int     // Number of weeks with assignments
}

type EngineerScheduleView struct {
	Weeks          []WeekISO
	Engineers      []EngineerInfo
	Teams          []TeamInfo
	EngineerRows   []EngineerRow
	EngineerTotals map[EngineerID]EngineerTotal // Per-engineer totals
	WeeklyTotals   []WeeklyTotal                // Grand totals per week
}

type App struct {
	ctx         context.Context
	dataFile    string
	initiatives map[InitiativeID]Initiative
	teams       map[TeamID]Team
	engineers   []Engineer
	assignments []EngineerAssignment
	teamAssigns []TeamAssignment
	weeks       []WeekISO
}

type CreateAllocationRequest struct {
	InitiativeID  string  `json:"initiativeId"`
	TeamID        string  `json:"teamId"`
	StartWeek     string  `json:"startWeek"`
	DurationWeeks int     `json:"durationWeeks"`
	AllocationPct float64 `json:"allocationPct"`
}

func NewApp() *App {
	return &App{
		dataFile: "data/staffing-plan.yaml",
	}
}

func (a *App) Startup(ctx context.Context) {
	a.ctx = ctx
	// Load data from YAML file
	initiatives, teams, engineers, teamAssignments, weeks, err := LoadDataFromYAML(a.dataFile)
	if err != nil {
		fmt.Printf("Error loading YAML data: %v\n", err)
		// Fall back to hardcoded data if file not found
		a.initiatives, a.teams, a.engineers, a.teamAssigns, a.weeks = a.getHardcodedData()
	} else {
		a.initiatives = initiatives
		a.teams = teams
		a.engineers = engineers
		a.teamAssigns = teamAssignments
		a.weeks = weeks
		fmt.Printf("✅ Loaded data from %s: %d initiatives, %d engineers, %d assignments\n",
			a.dataFile, len(initiatives), len(engineers), len(teamAssignments))

		// Validate assignments and print warnings
		warnings := ValidateTeamAssignments(teamAssignments, teams, engineers, weeks)
		PrintWarnings(warnings)
	}
	a.assignments = deriveEngineerAssignments(a.teams, a.engineers, a.teamAssigns)
}

// --- Data Source (shared by both views) ---

func (a *App) getData() (map[InitiativeID]Initiative, map[TeamID]Team, []Engineer, []TeamAssignment, []WeekISO) {
	return a.initiatives, a.teams, a.engineers, a.teamAssigns, a.weeks
}

// getHardcodedData returns fallback hardcoded data
func (a *App) getHardcodedData() (map[InitiativeID]Initiative, map[TeamID]Team, []Engineer, []TeamAssignment, []WeekISO) {
	initiatives := map[InitiativeID]Initiative{
		"iniA": {ID: "iniA", Name: "Platform Migration", PlannedStart: "2025-01-06", PlannedEnd: "2025-03-14", HardDeadline: ptr("2025-03-21"), TotalStoryPts: 180},
		"iniB": {ID: "iniB", Name: "Mobile App v2", PlannedStart: "2025-01-20", PlannedEnd: "2025-04-11", TotalStoryPts: 240},
		"iniC": {ID: "iniC", Name: "API Refactor", PlannedStart: "2025-02-10", PlannedEnd: "2025-04-04", TotalStoryPts: 160},
		"iniD": {ID: "iniD", Name: "Analytics Dashboard", PlannedStart: "2025-03-17", PlannedEnd: "2025-06-06", HardDeadline: ptr("2025-06-13"), TotalStoryPts: 200},
		"iniE": {ID: "iniE", Name: "Security Audit", PlannedStart: "2025-04-14", PlannedEnd: "2025-06-27", TotalStoryPts: 140},
		"iniF": {ID: "iniF", Name: "Performance Optimization", PlannedStart: "2025-05-12", PlannedEnd: "2025-08-01", TotalStoryPts: 220},
		"iniG": {ID: "iniG", Name: "User Onboarding Flow", PlannedStart: "2025-07-07", PlannedEnd: "2025-09-19", TotalStoryPts: 180},
		"iniH": {ID: "iniH", Name: "Payment Integration", PlannedStart: "2025-08-04", PlannedEnd: "2025-10-17", HardDeadline: ptr("2025-10-24"), TotalStoryPts: 260},
		"iniI": {ID: "iniI", Name: "ML Recommendations", PlannedStart: "2025-09-15", PlannedEnd: "2025-12-05", TotalStoryPts: 300},
		"iniJ": {ID: "iniJ", Name: "Infrastructure Upgrade", PlannedStart: "2025-10-13", PlannedEnd: "2025-12-26", TotalStoryPts: 160},
	}

	teams := map[TeamID]Team{}
	engineers := []Engineer{
		{ID: "e1", Name: "Alice Chen", CapacityName: "Senior", SPPerWeek: 25, Competencies: []string{"FE", "API"}, TeamID: "team_e1"},
		{ID: "e2", Name: "Bob Kumar", CapacityName: "Mid", SPPerWeek: 20, Competencies: []string{"API", "Data"}, TeamID: "team_e2"},
		{ID: "e3", Name: "Carol Davis", CapacityName: "Senior", SPPerWeek: 25, Competencies: []string{"FE", "Mobile"}, TeamID: "team_e3"},
		{ID: "e4", Name: "David Park", CapacityName: "Junior", SPPerWeek: 15, Competencies: []string{"API", "Testing"}, TeamID: "team_e4"},
		{ID: "e5", Name: "Emma Wilson", CapacityName: "Senior", SPPerWeek: 25, Competencies: []string{"Data", "ML"}, TeamID: "team_e5"},
		{ID: "e6", Name: "Ashok Patel", CapacityName: "Mid", SPPerWeek: 20, Competencies: []string{"API", "Performance"}, TeamID: "team_e6"},
	}
	for _, eng := range engineers {
		teamID := eng.TeamID
		teams[teamID] = Team{
			ID:   TeamID(teamID),
			Name: fmt.Sprintf("%s Team", eng.Name),
		}
	}

	legacyAssignments := []struct {
		initiativeID InitiativeID
		engineerID   EngineerID
		startWeek    WeekISO
		duration     int
		allocation   float64
	}{
		// Platform Migration (iniA)
		{initiativeID: "iniA", engineerID: "e1", startWeek: "2025-W02", duration: 10, allocation: 1.0},
		{initiativeID: "iniA", engineerID: "e4", startWeek: "2025-W02", duration: 10, allocation: 1.0},

		// Mobile App v2 (iniB)
		{initiativeID: "iniB", engineerID: "e3", startWeek: "2025-W04", duration: 12, allocation: 1.0},
		{initiativeID: "iniB", engineerID: "e1", startWeek: "2025-W12", duration: 4, allocation: 1.0},

		// API Refactor (iniC)
		{initiativeID: "iniC", engineerID: "e2", startWeek: "2025-W07", duration: 8, allocation: 1.0},
		{initiativeID: "iniC", engineerID: "e4", startWeek: "2025-W12", duration: 3, allocation: 1.0},

		// Analytics Dashboard (iniD)
		{initiativeID: "iniD", engineerID: "e5", startWeek: "2025-W12", duration: 12, allocation: 1.0},
		{initiativeID: "iniD", engineerID: "e1", startWeek: "2025-W16", duration: 8, allocation: 1.0},

		// Security Audit (iniE)
		{initiativeID: "iniE", engineerID: "e2", startWeek: "2025-W16", duration: 11, allocation: 1.0},
		{initiativeID: "iniE", engineerID: "e4", startWeek: "2025-W16", duration: 11, allocation: 1.0},

		// Performance Optimization (iniF)
		{initiativeID: "iniF", engineerID: "e3", startWeek: "2025-W20", duration: 12, allocation: 1.0},
		{initiativeID: "iniF", engineerID: "e1", startWeek: "2025-W24", duration: 8, allocation: 1.0},
		{initiativeID: "iniF", engineerID: "e6", startWeek: "2025-W22", duration: 4, allocation: 1.0},

		// User Onboarding Flow (iniG)
		{initiativeID: "iniG", engineerID: "e2", startWeek: "2025-W28", duration: 10, allocation: 1.0},
		{initiativeID: "iniG", engineerID: "e4", startWeek: "2025-W28", duration: 10, allocation: 1.0},

		// Payment Integration (iniH)
		{initiativeID: "iniH", engineerID: "e1", startWeek: "2025-W32", duration: 11, allocation: 1.0},
		{initiativeID: "iniH", engineerID: "e3", startWeek: "2025-W32", duration: 11, allocation: 1.0},

		// ML Recommendations (iniI)
		{initiativeID: "iniI", engineerID: "e5", startWeek: "2025-W24", duration: 12, allocation: 1.0},
		{initiativeID: "iniI", engineerID: "e2", startWeek: "2025-W38", duration: 8, allocation: 1.0},

		// Infrastructure Upgrade (iniJ)
		{initiativeID: "iniJ", engineerID: "e4", startWeek: "2025-W38", duration: 11, allocation: 1.0},
		{initiativeID: "iniJ", engineerID: "e5", startWeek: "2025-W36", duration: 13, allocation: 1.0},
	}

	teamAssignments := make([]TeamAssignment, 0, len(legacyAssignments))
	for _, legacy := range legacyAssignments {
		teamAssignments = append(teamAssignments, TeamAssignment{
			InitiativeID:  legacy.initiativeID,
			TeamID:        TeamID(fmt.Sprintf("team_%s", legacy.engineerID)),
			StartWeek:     legacy.startWeek,
			DurationW:     legacy.duration,
			AllocationPct: legacy.allocation,
		})
	}

	weeks := WeeksBetween("2025-W01", "2025-W52")
	return initiatives, teams, engineers, teamAssignments, weeks
}

func deriveEngineerAssignments(teams map[TeamID]Team, engineers []Engineer, teamAssignments []TeamAssignment) []EngineerAssignment {
	assignments := make([]EngineerAssignment, 0, len(teamAssignments))
	teamMembers := make(map[TeamID][]Engineer)
	for _, eng := range engineers {
		teamMembers[eng.TeamID] = append(teamMembers[eng.TeamID], eng)
	}

	for _, ta := range teamAssignments {
		alloc := ta.AllocationPct
		if alloc == 0 {
			alloc = 1.0
		}
		members := teamMembers[ta.TeamID]
		if len(members) == 0 {
			fmt.Printf("⚠️ team %s has no engineers for assignment to %s\n", ta.TeamID, ta.InitiativeID)
			continue
		}
		for _, eng := range members {
			assignments = append(assignments, EngineerAssignment{
				InitiativeID:  ta.InitiativeID,
				EngineerID:    eng.ID,
				StartWeek:     ta.StartWeek,
				DurationW:     ta.DurationW,
				AllocationPct: alloc,
			})
		}
	}
	return assignments
}

// --- Public API exposed to frontend ---

// GetSchedule returns the engineer-centric view
func (a *App) GetSchedule() (*SchedulePage, error) {
	initiatives, teams, engineers, teamAssignments, weeks := a.getData()
	assignments := deriveEngineerAssignments(teams, engineers, teamAssignments)

	var rows []Row
	for _, e := range engineers {
		cells := buildRowCells(e.ID, weeks, assignments)

		// Debug: log cells with multiple bars
		for _, cell := range cells {
			if len(cell.Bars) > 1 {
				fmt.Printf("🔥 %s has cell at %s with %d bars: ", e.Name, cell.Week, len(cell.Bars))
				for _, bar := range cell.Bars {
					fmt.Printf("%s (%.0f%%) ", bar.InitiativeID, bar.AllocationPct*100)
				}
				fmt.Println()
			}
		}

		rows = append(rows, Row{Engineer: e, Cells: cells})
	}

	return &SchedulePage{
		Weeks:       weeks,
		Rows:        rows,
		Initiatives: initiatives,
	}, nil
}

// GetInitiativesView returns the initiative-centric view
func (a *App) GetInitiativesView() (*InitiativesPage, error) {
	initiatives, teams, engineers, teamAssignments, weeks := a.getData()
	assignments := deriveEngineerAssignments(teams, engineers, teamAssignments)
	// Build engineer map
	engMap := make(map[EngineerID]Engineer)
	for _, e := range engineers {
		engMap[e.ID] = e
	}

	var rows []InitiativeRow
	for _, ini := range initiatives {
		cells := buildInitiativeRowCells(ini.ID, weeks, assignments)
		rows = append(rows, InitiativeRow{Initiative: ini, Cells: cells})
	}

	return &InitiativesPage{
		Weeks:     weeks,
		Rows:      rows,
		Engineers: engMap,
	}, nil
}

// GetEngineerScheduleView returns the new engineer-initiative view with pre-calculated positions
func (a *App) GetEngineerScheduleView() (*EngineerScheduleView, error) {
	initiatives, teams, engineers, teamAssignments, weeks := a.getData()
	assignments := deriveEngineerAssignments(teams, engineers, teamAssignments)

	// Build team info list
	teamInfos := make([]TeamInfo, 0, len(teams))
	for id, team := range teams {
		memberIDs := []EngineerID{}
		for _, eng := range engineers {
			if eng.TeamID == id {
				memberIDs = append(memberIDs, eng.ID)
			}
		}
		info := TeamInfo{
			ID:        id,
			Name:      team.Name,
			MemberIDs: memberIDs,
		}
		if team.LeadEngineerID != nil {
			info.LeadEngineerID = team.LeadEngineerID
		}
		teamInfos = append(teamInfos, info)
	}
	sort.Slice(teamInfos, func(i, j int) bool {
		return teamInfos[i].Name < teamInfos[j].Name
	})

	// Build engineer info list
	engineerInfos := make([]EngineerInfo, len(engineers))
	for i, e := range engineers {
		teamName := ""
		if team, ok := teams[e.TeamID]; ok {
			teamName = team.Name
		}
		engineerInfos[i] = EngineerInfo{
			ID:           e.ID,
			Name:         e.Name,
			CapacityName: e.CapacityName,
			SPPerWeek:    e.SPPerWeek,
			Competencies: e.Competencies,
			TeamID:       e.TeamID,
			TeamName:     teamName,
		}
	}

	// Build rows for each engineer and track weekly allocations
	var rows []EngineerRow
	weeklyAllocations := make(map[WeekISO]map[EngineerID]float64) // week -> engineer -> allocation%
	weeklyTotals := make(map[WeekISO]float64)                     // week -> total SP
	weeklySPByEngineer := make(map[WeekISO]map[EngineerID]float64)

	// Initialize weekly maps
	for _, w := range weeks {
		weeklyAllocations[w] = make(map[EngineerID]float64)
		weeklySPByEngineer[w] = make(map[EngineerID]float64)
	}

	for _, eng := range engineers {
		// Find all assignments for this engineer
		var bars []InitiativeBar
		teamName := ""
		if team, ok := teams[eng.TeamID]; ok {
			teamName = team.Name
		}
		for _, assignment := range assignments {
			if assignment.EngineerID != eng.ID {
				continue
			}

			// Get initiative info
			initiative, exists := initiatives[assignment.InitiativeID]
			if !exists {
				continue
			}

			// Calculate allocation (default to 1.0 if 0)
			allocationPct := assignment.AllocationPct
			if allocationPct == 0 {
				allocationPct = 1.0
			}

			// Convert dates to weeks
			iniStartWeek := dateToWeek(initiative.PlannedStart)
			iniEndWeek := dateToWeek(initiative.PlannedEnd)
			if iniStartWeek == "" || iniEndWeek == "" {
				continue
			}

			// Calculate assignment end week
			assignStartIdx := indexOf(weeks, assignment.StartWeek)
			if assignStartIdx < 0 {
				continue
			}
			assignEndIdx := min(assignStartIdx+assignment.DurationW-1, len(weeks)-1)
			assignEndWeek := weeks[assignEndIdx]

			// Calculate durations
			iniDuration := weekDiff(iniStartWeek, iniEndWeek) + 1
			assignDuration := assignment.DurationW

			// Calculate offsets
			offsetFromStart := weekDiff(iniStartWeek, assignment.StartWeek)
			offsetFromEnd := weekDiff(assignEndWeek, iniEndWeek)

			// Calculate derived values
			allocatedSPPerWeek := float64(eng.SPPerWeek) * allocationPct
			totalAllocatedSP := allocatedSPPerWeek * float64(assignDuration)

			// Track weekly allocations for this assignment
			for i := assignStartIdx; i <= assignEndIdx; i++ {
				week := weeks[i]
				weeklyAllocations[week][eng.ID] += allocationPct
				weeklySPByEngineer[week][eng.ID] += allocatedSPPerWeek
				weeklyTotals[week] += allocatedSPPerWeek
			}

			// Create initiative bar
			bar := InitiativeBar{
				InitiativeID:        assignment.InitiativeID,
				InitiativeName:      initiative.Name,
				InitiativeTotalSP:   initiative.TotalStoryPts,
				InitiativeStartWeek: iniStartWeek,
				InitiativeEndWeek:   iniEndWeek,
				InitiativeDuration:  iniDuration,
				AssignmentStartWeek: assignment.StartWeek,
				AssignmentEndWeek:   assignEndWeek,
				AssignmentDuration:  assignDuration,
				AllocationPct:       allocationPct,
				OffsetFromStart:     offsetFromStart,
				OffsetFromEnd:       offsetFromEnd,
				AllocatedSPPerWeek:  allocatedSPPerWeek,
				TotalAllocatedSP:    totalAllocatedSP,
			}

			bars = append(bars, bar)
		}

		// Ensure deterministic ordering for renderer
		sort.Slice(bars, func(i, j int) bool {
			if bars[i].AssignmentStartWeek == bars[j].AssignmentStartWeek {
				return bars[i].InitiativeName < bars[j].InitiativeName
			}
			return bars[i].AssignmentStartWeek < bars[j].AssignmentStartWeek
		})

		// Create engineer row
		row := EngineerRow{
			Engineer: EngineerInfo{
				ID:           eng.ID,
				Name:         eng.Name,
				CapacityName: eng.CapacityName,
				SPPerWeek:    eng.SPPerWeek,
				Competencies: eng.Competencies,
				TeamID:       eng.TeamID,
				TeamName:     teamName,
			},
			InitiativeBars: bars,
		}

		rows = append(rows, row)
	}

	// Calculate per-engineer totals
	engineerTotals := make(map[EngineerID]EngineerTotal)
	for _, eng := range engineers {
		var totalSP float64
		var totalAllocation float64
		var weeksWithWork int

		for _, w := range weeks {
			if alloc, exists := weeklyAllocations[w][eng.ID]; exists && alloc > 0 {
				totalSP += weeklySPByEngineer[w][eng.ID]
				totalAllocation += alloc
				weeksWithWork++
			}
		}

		avgAllocation := 0.0
		if weeksWithWork > 0 {
			avgAllocation = totalAllocation / float64(weeksWithWork)
		}

		engineerTotals[eng.ID] = EngineerTotal{
			TotalSP:           totalSP,
			AverageAllocation: avgAllocation,
			WeeksWithWork:     weeksWithWork,
		}
	}

	// Build weekly totals array
	var weeklyTotalsArray []WeeklyTotal

	// Calculate total available capacity per week
	totalCapacityPerWeek := 0.0
	for _, eng := range engineers {
		totalCapacityPerWeek += float64(eng.SPPerWeek)
	}

	for _, w := range weeks {
		allocatedSP := weeklyTotals[w]
		allocationPct := 0.0
		if totalCapacityPerWeek > 0 {
			allocationPct = allocatedSP / totalCapacityPerWeek
		}

		weeklyTotalsArray = append(weeklyTotalsArray, WeeklyTotal{
			Week:          w,
			AllocationPct: allocationPct,
			TotalSP:       allocatedSP,
		})
	}

	return &EngineerScheduleView{
		Weeks:          weeks,
		Engineers:      engineerInfos,
		Teams:          teamInfos,
		EngineerRows:   rows,
		EngineerTotals: engineerTotals,
		WeeklyTotals:   weeklyTotalsArray,
	}, nil
}

// --- Helpers ---

func ptr(s string) *string { return &s }

func buildRowCells(engineerID EngineerID, weeks []WeekISO, assigns []EngineerAssignment) []Cell {
	// Build a map of week -> list of initiatives
	weekBars := make(map[WeekISO][]BarData)
	for _, w := range weeks {
		weekBars[w] = []BarData{}
	}

	for _, a := range assigns {
		if a.EngineerID != engineerID {
			continue
		}
		startIdx := indexOf(weeks, a.StartWeek)
		if startIdx < 0 {
			continue
		}
		alloc := a.AllocationPct
		if alloc == 0 {
			alloc = 1.0 // default to 100%
		}
		// Add this initiative to each week it spans
		for i := 0; i < a.DurationW && startIdx+i < len(weeks); i++ {
			w := weeks[startIdx+i]
			weekBars[w] = append(weekBars[w], BarData{
				InitiativeID:  a.InitiativeID,
				AllocationPct: alloc,
			})
		}
	}

	// Build cells by merging consecutive weeks with identical bar sets
	var cells []Cell
	for i := 0; i < len(weeks); {
		w := weeks[i]
		bars := weekBars[w]

		if len(bars) == 0 {
			span := 1
			for i+span < len(weeks) {
				next := weeks[i+span]
				if len(weekBars[next]) != 0 {
					break
				}
				span++
			}
			cells = append(cells, Cell{Week: w, HasBar: false, Span: span})
			i += span
			continue
		}

		// Look ahead for consecutive weeks with same bar set
		span := 1
		for i+span < len(weeks) {
			next := weeks[i+span]
			if !sameBarSet(weekBars[next], bars) {
				break
			}
			span++
		}

		cells = append(cells, Cell{
			Week:   w,
			HasBar: true,
			Span:   span,
			Bars:   bars,
		})
		i += span
	}

	return cells
}

func sameBarSet(a, b []BarData) bool {
	if len(a) != len(b) {
		return false
	}
	if len(a) == 0 {
		return true
	}
	// Create maps for comparison
	aMap := make(map[InitiativeID]float64)
	for _, bar := range a {
		aMap[bar.InitiativeID] = bar.AllocationPct
	}
	for _, bar := range b {
		alloc, exists := aMap[bar.InitiativeID]
		if !exists || alloc != bar.AllocationPct {
			return false
		}
	}
	return true
}

func indexOf(xs []string, v string) int {
	for i, s := range xs {
		if s == v {
			return i
		}
	}
	return -1
}

type weekAllocation struct {
	engineerIDs []EngineerID
	allocations map[EngineerID]float64
}

func buildInitiativeRowCells(initiativeID InitiativeID, weeks []WeekISO, assigns []EngineerAssignment) []InitiativeCell {
	// Map each week to the engineers working on this initiative with their allocations
	slots := make(map[WeekISO]*weekAllocation, len(weeks))
	for _, w := range weeks {
		slots[w] = &weekAllocation{
			engineerIDs: []EngineerID{},
			allocations: make(map[EngineerID]float64),
		}
	}

	for _, a := range assigns {
		if a.InitiativeID != initiativeID {
			continue
		}
		startIdx := indexOf(weeks, a.StartWeek)
		if startIdx < 0 {
			continue
		}
		for i := 0; i < a.DurationW && startIdx+i < len(weeks); i++ {
			w := weeks[startIdx+i]
			// Check if engineer already in this week (shouldn't happen but handle gracefully)
			if _, exists := slots[w].allocations[a.EngineerID]; !exists {
				slots[w].engineerIDs = append(slots[w].engineerIDs, a.EngineerID)
			}
			// For multiple assignments to same initiative/week, sum allocations
			slots[w].allocations[a.EngineerID] += a.AllocationPct
		}
	}

	var cells []InitiativeCell
	for i := 0; i < len(weeks); {
		w := weeks[i]
		alloc := slots[w]
		if len(alloc.engineerIDs) == 0 {
			span := 1
			for i+span < len(weeks) {
				next := weeks[i+span]
				if len(slots[next].engineerIDs) != 0 {
					break
				}
				span++
			}
			cells = append(cells, InitiativeCell{
				Week:         w,
				HasEngineers: false,
				Span:         span,
				EngineerIDs:  []EngineerID{},
				Allocations:  make(map[EngineerID]float64),
			})
			i += span
			continue
		}
		// Look ahead for consecutive weeks with same engineer set and allocations
		span := 1
		for i+span < len(weeks) {
			next := weeks[i+span]
			if !sameAllocation(slots[next], alloc) {
				break
			}
			span++
		}
		cells = append(cells, InitiativeCell{
			Week:         w,
			HasEngineers: true,
			Span:         span,
			EngineerIDs:  alloc.engineerIDs,
			Allocations:  alloc.allocations,
		})
		i += span
	}
	return cells
}

func sameAllocation(a, b *weekAllocation) bool {
	if len(a.engineerIDs) != len(b.engineerIDs) {
		return false
	}
	if len(a.engineerIDs) == 0 {
		return true
	}
	// Check if all engineers and their allocations match
	for _, id := range a.engineerIDs {
		allocA, existsA := a.allocations[id]
		allocB, existsB := b.allocations[id]
		if !existsA || !existsB || allocA != allocB {
			return false
		}
	}
	return true
}

func sameEngineerSet(a, b []EngineerID) bool {
	if len(a) != len(b) {
		return false
	}
	if len(a) == 0 {
		return true
	}
	// Simple check: assumes small lists
	aMap := make(map[EngineerID]bool)
	for _, id := range a {
		aMap[id] = true
	}
	for _, id := range b {
		if !aMap[id] {
			return false
		}
	}
	return true
}

func WeeksBetween(startISO, endISO string) []WeekISO {
	y1, w1 := parseISOWeek(startISO)
	y2, w2 := parseISOWeek(endISO)
	var out []WeekISO
	y, w := y1, w1
	for beforeOrEqual(y, w, y2, w2) {
		out = append(out, fmt.Sprintf("%04d-W%02d", y, w))
		w++
		maxW := weeksInISOYear(y)
		if w > maxW {
			w = 1
			y++
		}
	}
	return out
}

func parseISOWeek(s string) (int, int) {
	parts := strings.Split(s, "-W")
	if len(parts) != 2 {
		panic("bad ISO week: " + s)
	}
	Y, _ := strconv.Atoi(parts[0])
	W, _ := strconv.Atoi(parts[1])
	return Y, W
}

func beforeOrEqual(y, w, y2, w2 int) bool {
	return y < y2 || (y == y2 && w <= w2)
}

func weeksInISOYear(year int) int {
	// Use ISO anchor at Dec 28 to get 52/53 correctly
	d := time.Date(year, time.December, 28, 0, 0, 0, 0, time.UTC)
	_, week := d.ISOWeek()
	return week
}

// dateToWeek converts an ISO date string (YYYY-MM-DD) to ISO week format (YYYY-Www)
func dateToWeek(dateStr string) WeekISO {
	t, err := time.Parse("2006-01-02", dateStr)
	if err != nil {
		return ""
	}
	year, week := t.ISOWeek()
	return fmt.Sprintf("%04d-W%02d", year, week)
}

// weekDiff calculates the number of weeks between two ISO week strings
// Returns negative if endWeek is before startWeek
func weekDiff(startWeek, endWeek WeekISO) int {
	y1, w1 := parseISOWeek(startWeek)
	y2, w2 := parseISOWeek(endWeek)

	start := isoWeekStart(y1, w1)
	end := isoWeekStart(y2, w2)

	diff := end.Sub(start)
	return int(diff / (7 * 24 * time.Hour))
}

func isoWeekStart(year, week int) time.Time {
	// ISO week 1 always contains Jan 4. Back up to that week's Monday.
	jan4 := time.Date(year, time.January, 4, 0, 0, 0, 0, time.UTC)
	weekday := int(jan4.Weekday())
	if weekday == 0 { // Sunday
		weekday = 7
	}
	monday := jan4.AddDate(0, 0, 1-weekday)
	return monday.AddDate(0, 0, (week-1)*7)
}

// min returns the smaller of two integers
func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

// CreateAllocation adds a new allocation and saves it to YAML
func (a *App) CreateAllocation(req CreateAllocationRequest) error {
	teamID := TeamID(req.TeamID)
	if _, ok := a.teams[teamID]; !ok {
		return fmt.Errorf("unknown team: %s", req.TeamID)
	}

	if _, ok := a.initiatives[InitiativeID(req.InitiativeID)]; !ok {
		return fmt.Errorf("unknown initiative: %s", req.InitiativeID)
	}

	allocation := req.AllocationPct
	if allocation == 0 {
		allocation = 1.0
	}

	newAssignment := TeamAssignment{
		InitiativeID:  InitiativeID(req.InitiativeID),
		TeamID:        teamID,
		StartWeek:     req.StartWeek,
		DurationW:     req.DurationWeeks,
		AllocationPct: allocation,
	}

	// Add to in-memory data
	a.teamAssigns = append(a.teamAssigns, newAssignment)
	a.assignments = deriveEngineerAssignments(a.teams, a.engineers, a.teamAssigns)

	// Save to YAML file
	return SaveDataToYAML(a.dataFile, a.initiatives, a.teams, a.engineers, a.teamAssigns)
}
