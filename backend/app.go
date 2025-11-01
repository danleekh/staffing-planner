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
	// Sample data; replace with your real source
	initiatives := map[InitiativeID]Initiative{
		"iniA": {ID: "iniA", Name: "Initiative A", PlannedStart: "2025-01-06", PlannedEnd: "2025-03-07", HardDeadline: ptr("2025-03-07"), TotalStoryPts: 120},
		"iniB": {ID: "iniB", Name: "Initiative B", PlannedStart: "2025-01-20", PlannedEnd: "2025-02-28", TotalStoryPts: 80},
	}
	engineers := []Engineer{
		{ID: "e1", Name: "Alice", CapacityName: "Senior", SPPerWeek: 25, Competencies: []string{"FE", "API"}},
		{ID: "e2", Name: "Bob", CapacityName: "Mid", SPPerWeek: 20, Competencies: []string{"API", "Data"}},
	}
	assignments := []Assignment{
		{InitiativeID: "iniA", EngineerID: "e1", StartWeek: "2025-W02", DurationW: 4},
		{InitiativeID: "iniB", EngineerID: "e1", StartWeek: "2025-W06", DurationW: 2},
		{InitiativeID: "iniB", EngineerID: "e2", StartWeek: "2025-W03", DurationW: 3},
	}

	weeks := WeeksBetween("2025-W02", "2025-W10")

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
