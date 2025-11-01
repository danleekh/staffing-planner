package backend

import (
	"context"
	"fmt"
	"strconv"
	"strings"
	"time"
)

type WeekISO = string
type InitiativeID = string
type EngineerID = string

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
}

type Assignment struct {
	InitiativeID InitiativeID
	EngineerID   EngineerID
	StartWeek    WeekISO // "YYYY-Www" (Mon-based)
	DurationW    int
}

type Cell struct {
	Week         WeekISO
	Span         int
	HasBar       bool
	InitiativeID InitiativeID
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

type App struct {
	ctx context.Context
}

func NewApp() *App                         { return &App{} }
func (a *App) Startup(ctx context.Context) { a.ctx = ctx }

// --- Public API exposed to frontend ---

func (a *App) GetSchedule() (*SchedulePage, error) {
	// Sample data spanning 52 weeks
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
	engineers := []Engineer{
		{ID: "e1", Name: "Alice Chen", CapacityName: "Senior", SPPerWeek: 25, Competencies: []string{"FE", "API"}},
		{ID: "e2", Name: "Bob Kumar", CapacityName: "Mid", SPPerWeek: 20, Competencies: []string{"API", "Data"}},
		{ID: "e3", Name: "Carol Davis", CapacityName: "Senior", SPPerWeek: 25, Competencies: []string{"FE", "Mobile"}},
		{ID: "e4", Name: "David Park", CapacityName: "Junior", SPPerWeek: 15, Competencies: []string{"API", "Testing"}},
		{ID: "e5", Name: "Emma Wilson", CapacityName: "Senior", SPPerWeek: 25, Competencies: []string{"Data", "ML"}},
	}
	assignments := []Assignment{
		// Platform Migration (iniA)
		{InitiativeID: "iniA", EngineerID: "e1", StartWeek: "2025-W02", DurationW: 10},
		{InitiativeID: "iniA", EngineerID: "e4", StartWeek: "2025-W02", DurationW: 10},

		// Mobile App v2 (iniB)
		{InitiativeID: "iniB", EngineerID: "e3", StartWeek: "2025-W04", DurationW: 12},
		{InitiativeID: "iniB", EngineerID: "e1", StartWeek: "2025-W12", DurationW: 4},

		// API Refactor (iniC)
		{InitiativeID: "iniC", EngineerID: "e2", StartWeek: "2025-W07", DurationW: 8},
		{InitiativeID: "iniC", EngineerID: "e4", StartWeek: "2025-W12", DurationW: 3},

		// Analytics Dashboard (iniD)
		{InitiativeID: "iniD", EngineerID: "e5", StartWeek: "2025-W12", DurationW: 12},
		{InitiativeID: "iniD", EngineerID: "e1", StartWeek: "2025-W16", DurationW: 8},

		// Security Audit (iniE)
		{InitiativeID: "iniE", EngineerID: "e2", StartWeek: "2025-W16", DurationW: 11},
		{InitiativeID: "iniE", EngineerID: "e4", StartWeek: "2025-W16", DurationW: 11},

		// Performance Optimization (iniF)
		{InitiativeID: "iniF", EngineerID: "e3", StartWeek: "2025-W20", DurationW: 12},
		{InitiativeID: "iniF", EngineerID: "e1", StartWeek: "2025-W24", DurationW: 8},

		// User Onboarding Flow (iniG)
		{InitiativeID: "iniG", EngineerID: "e2", StartWeek: "2025-W28", DurationW: 10},
		{InitiativeID: "iniG", EngineerID: "e4", StartWeek: "2025-W28", DurationW: 10},

		// Payment Integration (iniH)
		{InitiativeID: "iniH", EngineerID: "e1", StartWeek: "2025-W32", DurationW: 11},
		{InitiativeID: "iniH", EngineerID: "e3", StartWeek: "2025-W32", DurationW: 11},

		// ML Recommendations (iniI)
		{InitiativeID: "iniI", EngineerID: "e5", StartWeek: "2025-W24", DurationW: 12},
		{InitiativeID: "iniI", EngineerID: "e2", StartWeek: "2025-W38", DurationW: 8},

		// Infrastructure Upgrade (iniJ)
		{InitiativeID: "iniJ", EngineerID: "e4", StartWeek: "2025-W38", DurationW: 11},
		{InitiativeID: "iniJ", EngineerID: "e5", StartWeek: "2025-W36", DurationW: 13},
	}

	weeks := WeeksBetween("2025-W01", "2025-W52")

	var rows []Row
	for _, e := range engineers {
		cells := buildRowCells(e.ID, weeks, assignments)
		rows = append(rows, Row{Engineer: e, Cells: cells})
	}

	return &SchedulePage{
		Weeks:       weeks,
		Rows:        rows,
		Initiatives: initiatives,
	}, nil
}

// --- Helpers ---

func ptr(s string) *string { return &s }

func buildRowCells(engineerID EngineerID, weeks []WeekISO, assigns []Assignment) []Cell {
	slots := make(map[WeekISO]*InitiativeID, len(weeks))
	for _, w := range weeks {
		slots[w] = nil
	}
	for _, a := range assigns {
		if a.EngineerID != engineerID {
			continue
		}
		startIdx := indexOf(weeks, a.StartWeek)
		if startIdx < 0 {
			continue
		}
		for i := 0; i < a.DurationW && startIdx+i < len(weeks); i++ {
			w := weeks[startIdx+i]
			id := a.InitiativeID
			slots[w] = &id
		}
	}

	var cells []Cell
	for i := 0; i < len(weeks); {
		w := weeks[i]
		idPtr := slots[w]
		if idPtr == nil {
			cells = append(cells, Cell{Week: w, HasBar: false, Span: 1})
			i++
			continue
		}
		span := 1
		for i+span < len(weeks) {
			next := weeks[i+span]
			if slots[next] == nil || *slots[next] != *idPtr {
				break
			}
			span++
		}
		cells = append(cells, Cell{Week: w, HasBar: true, Span: span, InitiativeID: *idPtr})
		i += span
	}
	return cells
}

func indexOf(xs []string, v string) int {
	for i, s := range xs {
		if s == v {
			return i
		}
	}
	return -1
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
