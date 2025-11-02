# Engineer Initiative View - Unit Test Plan

## Overview

This document outlines comprehensive unit tests for the `GetEngineerScheduleView()` backend function and the `InitiativeBar` calculation logic.

---

## Test Structure

### Test File: `backend/app_test.go`

```go
package backend

import (
    "testing"
    "github.com/stretchr/testify/assert"
)

// Helper function to create test data
func createTestApp(initiatives map[InitiativeID]Initiative, 
                   engineers []Engineer, 
                   assignments []Assignment) *App {
    app := &App{
        initiatives: initiatives,
        engineers:   engineers,
        assignments: assignments,
        weeks:       WeeksBetween("2025-W01", "2025-W52"),
    }
    return app
}
```

---

## Test Categories

### 1. Basic Calculation Tests

#### Test 1.1: Full Coverage Assignment
**Scenario**: Engineer works on entire initiative duration

```go
func TestInitiativeBar_FullCoverage(t *testing.T) {
    // Given
    initiative := Initiative{
        ID:           "iniA",
        Name:         "API Refactor",
        PlannedStart: "2025-02-10",  // W07
        PlannedEnd:   "2025-04-04",  // W14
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
    assert.NoError(t, err)
    assert.Len(t, view.EngineerRows, 1)
    
    row := view.EngineerRows[0]
    assert.Equal(t, "Bob Kumar", row.Engineer.Name)
    assert.Len(t, row.InitiativeBars, 1)
    
    bar := row.InitiativeBars[0]
    assert.Equal(t, "iniA", bar.InitiativeID)
    assert.Equal(t, "API Refactor", bar.InitiativeName)
    assert.Equal(t, "2025-W07", bar.InitiativeStartWeek)
    assert.Equal(t, "2025-W14", bar.InitiativeEndWeek)
    assert.Equal(t, 8, bar.InitiativeDuration)
    assert.Equal(t, "2025-W07", bar.AssignmentStartWeek)
    assert.Equal(t, "2025-W14", bar.AssignmentEndWeek)
    assert.Equal(t, 8, bar.AssignmentDuration)
    assert.Equal(t, 1.0, bar.AllocationPct)
    assert.Equal(t, 0, bar.OffsetFromStart)
    assert.Equal(t, 0, bar.OffsetFromEnd)
    assert.Equal(t, 20.0, bar.AllocatedSPPerWeek)
    assert.Equal(t, 160.0, bar.TotalAllocatedSP)
}
```

**Expected Output:**
```
OffsetFromStart: 0
OffsetFromEnd: 0
Visual: Fully filled bar
```

---

#### Test 1.2: Partial Coverage - End Portion
**Scenario**: Engineer works only on the last portion of an initiative

```go
func TestInitiativeBar_PartialCoverage_EndPortion(t *testing.T) {
    // Given
    initiative := Initiative{
        ID:           "iniB",
        Name:         "Mobile App v2",
        PlannedStart: "2025-01-20",  // W04
        PlannedEnd:   "2025-04-11",  // W15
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
    assert.NoError(t, err)
    bar := view.EngineerRows[0].InitiativeBars[0]
    
    assert.Equal(t, "2025-W04", bar.InitiativeStartWeek)
    assert.Equal(t, "2025-W15", bar.InitiativeEndWeek)
    assert.Equal(t, 12, bar.InitiativeDuration)
    assert.Equal(t, "2025-W12", bar.AssignmentStartWeek)
    assert.Equal(t, "2025-W15", bar.AssignmentEndWeek)
    assert.Equal(t, 4, bar.AssignmentDuration)
    assert.Equal(t, 8, bar.OffsetFromStart)  // W12 - W04 = 8 weeks
    assert.Equal(t, 0, bar.OffsetFromEnd)    // W15 - W15 = 0 weeks
    assert.Equal(t, 7.5, bar.AllocatedSPPerWeek)  // 25 * 0.3
    assert.Equal(t, 30.0, bar.TotalAllocatedSP)   // 7.5 * 4
}
```

**Expected Output:**
```
OffsetFromStart: 8 weeks
OffsetFromEnd: 0 weeks
Visual: Last 33% filled (4 of 12 weeks)
```

---

#### Test 1.3: Partial Coverage - Middle Portion
**Scenario**: Engineer works on middle portion with gaps on both sides

```go
func TestInitiativeBar_PartialCoverage_MiddlePortion(t *testing.T) {
    // Given
    initiative := Initiative{
        ID:           "iniC",
        Name:         "Analytics Dashboard",
        PlannedStart: "2025-03-10",  // W11
        PlannedEnd:   "2025-06-20",  // W25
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
    assert.NoError(t, err)
    bar := view.EngineerRows[0].InitiativeBars[0]
    
    assert.Equal(t, 15, bar.InitiativeDuration)   // W11 to W25
    assert.Equal(t, 5, bar.AssignmentDuration)    // W16 to W20
    assert.Equal(t, 5, bar.OffsetFromStart)       // W16 - W11 = 5 weeks
    assert.Equal(t, 5, bar.OffsetFromEnd)         // W25 - W20 = 5 weeks
    assert.Equal(t, 10.0, bar.AllocatedSPPerWeek) // 25 * 0.4
    assert.Equal(t, 50.0, bar.TotalAllocatedSP)   // 10 * 5
}
```

**Expected Output:**
```
OffsetFromStart: 5 weeks
OffsetFromEnd: 5 weeks
Visual: Middle 33% filled (5 of 15 weeks)
```

---

### 2. Multiple Assignments Tests

#### Test 2.1: Multiple Initiatives Per Engineer
**Scenario**: One engineer works on multiple initiatives

```go
func TestEngineerRow_MultipleInitiatives(t *testing.T) {
    // Given
    initiatives := map[InitiativeID]Initiative{
        "iniA": {
            ID:           "iniA",
            Name:         "Platform Migration",
            PlannedStart: "2025-01-06",
            PlannedEnd:   "2025-03-14",
            TotalStoryPts: 180,
        },
        "iniB": {
            ID:           "iniB",
            Name:         "API Refactor",
            PlannedStart: "2025-02-10",
            PlannedEnd:   "2025-04-04",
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
    assert.NoError(t, err)
    assert.Len(t, view.EngineerRows, 1)
    
    row := view.EngineerRows[0]
    assert.Len(t, row.InitiativeBars, 2)
    
    // Verify both bars are present
    barNames := []string{
        row.InitiativeBars[0].InitiativeName,
        row.InitiativeBars[1].InitiativeName,
    }
    assert.Contains(t, barNames, "Platform Migration")
    assert.Contains(t, barNames, "API Refactor")
    
    // Verify allocations
    for _, bar := range row.InitiativeBars {
        assert.Equal(t, 0.5, bar.AllocationPct)
        assert.Equal(t, 12.5, bar.AllocatedSPPerWeek) // 25 * 0.5
    }
}
```

---

#### Test 2.2: Multiple Engineers on Same Initiative
**Scenario**: Different engineers working on different portions of same initiative

```go
func TestInitiative_MultipleEngineers(t *testing.T) {
    // Given
    initiative := Initiative{
        ID:           "iniA",
        Name:         "API Refactor",
        PlannedStart: "2025-02-10",
        PlannedEnd:   "2025-05-02",
        TotalStoryPts: 240,
    }
    
    engineers := []Engineer{
        {ID: "e1", Name: "Bob Kumar", SPPerWeek: 20},
        {ID: "e2", Name: "Alice Chen", SPPerWeek: 25},
    }
    
    assignments := []Assignment{
        {
            InitiativeID:  "iniA",
            EngineerID:    "e1",
            StartWeek:     "2025-W07",
            DurationW:     4,
            AllocationPct: 1.0,
        },
        {
            InitiativeID:  "iniA",
            EngineerID:    "e2",
            StartWeek:     "2025-W11",
            DurationW:     6,
            AllocationPct: 1.0,
        },
    }
    
    app := createTestApp(
        map[InitiativeID]Initiative{"iniA": initiative},
        engineers,
        assignments,
    )
    
    // When
    view, err := app.GetEngineerScheduleView()
    
    // Then
    assert.NoError(t, err)
    assert.Len(t, view.EngineerRows, 2)
    
    // Bob's bar
    bobBar := findBarForEngineer(view, "e1", "iniA")
    assert.NotNil(t, bobBar)
    assert.Equal(t, "2025-W07", bobBar.AssignmentStartWeek)
    assert.Equal(t, 4, bobBar.AssignmentDuration)
    assert.Equal(t, 0, bobBar.OffsetFromStart)  // Starts at initiative start
    
    // Alice's bar
    aliceBar := findBarForEngineer(view, "e2", "iniA")
    assert.NotNil(t, aliceBar)
    assert.Equal(t, "2025-W11", aliceBar.AssignmentStartWeek)
    assert.Equal(t, 6, aliceBar.AssignmentDuration)
    assert.Equal(t, 4, aliceBar.OffsetFromStart)  // Starts 4 weeks after initiative
}

// Helper function
func findBarForEngineer(view *EngineerScheduleView, engineerID EngineerID, initiativeID InitiativeID) *InitiativeBar {
    for _, row := range view.EngineerRows {
        if row.Engineer.ID == engineerID {
            for _, bar := range row.InitiativeBars {
                if bar.InitiativeID == initiativeID {
                    return &bar
                }
            }
        }
    }
    return nil
}
```

---

### 3. Edge Cases Tests

#### Test 3.1: Single Week Initiative
**Scenario**: Initiative lasts only 1 week

```go
func TestInitiativeBar_SingleWeek(t *testing.T) {
    // Given
    initiative := Initiative{
        ID:           "iniA",
        Name:         "Hotfix",
        PlannedStart: "2025-02-10",  // W07
        PlannedEnd:   "2025-02-16",  // W07 (same week)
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
    assert.NoError(t, err)
    bar := view.EngineerRows[0].InitiativeBars[0]
    
    assert.Equal(t, 1, bar.InitiativeDuration)
    assert.Equal(t, 1, bar.AssignmentDuration)
    assert.Equal(t, 0, bar.OffsetFromStart)
    assert.Equal(t, 0, bar.OffsetFromEnd)
    assert.Equal(t, 20.0, bar.TotalAllocatedSP)
}
```

---

#### Test 3.2: Zero Allocation (Default to 100%)
**Scenario**: Assignment has AllocationPct = 0, should default to 1.0

```go
func TestInitiativeBar_ZeroAllocationDefaultsToFull(t *testing.T) {
    // Given
    initiative := Initiative{
        ID:           "iniA",
        Name:         "API Refactor",
        PlannedStart: "2025-02-10",
        PlannedEnd:   "2025-04-04",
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
        AllocationPct: 0.0,  // Should default to 1.0
    }
    
    app := createTestApp(
        map[InitiativeID]Initiative{"iniA": initiative},
        []Engineer{engineer},
        []Assignment{assignment},
    )
    
    // When
    view, err := app.GetEngineerScheduleView()
    
    // Then
    assert.NoError(t, err)
    bar := view.EngineerRows[0].InitiativeBars[0]
    
    assert.Equal(t, 1.0, bar.AllocationPct)
    assert.Equal(t, 20.0, bar.AllocatedSPPerWeek)
    assert.Equal(t, 160.0, bar.TotalAllocatedSP)
}
```

---

#### Test 3.3: Assignment Beyond Initiative End
**Scenario**: Assignment extends past initiative's planned end

```go
func TestInitiativeBar_AssignmentBeyondInitiativeEnd(t *testing.T) {
    // Given
    initiative := Initiative{
        ID:           "iniA",
        Name:         "API Refactor",
        PlannedStart: "2025-02-10",  // W07
        PlannedEnd:   "2025-03-14",  // W11
        TotalStoryPts: 100,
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
        DurationW:     8,  // Extends to W14 (beyond W11)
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
    assert.NoError(t, err)
    bar := view.EngineerRows[0].InitiativeBars[0]
    
    assert.Equal(t, 5, bar.InitiativeDuration)   // W07 to W11
    assert.Equal(t, 8, bar.AssignmentDuration)   // W07 to W14
    assert.Equal(t, 0, bar.OffsetFromStart)
    assert.Equal(t, -3, bar.OffsetFromEnd)       // Negative! Goes 3 weeks beyond
    
    // Should still calculate correctly
    assert.Equal(t, 160.0, bar.TotalAllocatedSP)  // 20 * 8
}
```

---

#### Test 3.4: Engineer with No Assignments
**Scenario**: Engineer exists but has no assignments

```go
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
        []Assignment{},  // No assignments
    )
    
    // When
    view, err := app.GetEngineerScheduleView()
    
    // Then
    assert.NoError(t, err)
    assert.Len(t, view.EngineerRows, 1)
    
    row := view.EngineerRows[0]
    assert.Equal(t, "Bob Kumar", row.Engineer.Name)
    assert.Len(t, row.InitiativeBars, 0)  // No bars
}
```

---

### 4. Data Integrity Tests

#### Test 4.1: Week Range Coverage
**Scenario**: Verify weeks array covers the full year

```go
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
    assert.NoError(t, err)
    assert.Len(t, view.Weeks, 52)  // Full year
    assert.Equal(t, "2025-W01", view.Weeks[0])
    assert.Equal(t, "2025-W52", view.Weeks[51])
}
```

---

#### Test 4.2: Engineers List Matches Rows
**Scenario**: Verify engineers list matches row count

```go
func TestView_EngineersListMatchesRows(t *testing.T) {
    // Given
    engineers := []Engineer{
        {ID: "e1", Name: "Bob Kumar", SPPerWeek: 20},
        {ID: "e2", Name: "Alice Chen", SPPerWeek: 25},
        {ID: "e3", Name: "Carol Davis", SPPerWeek: 25},
    }
    
    app := createTestApp(
        map[InitiativeID]Initiative{},
        engineers,
        []Assignment{},
    )
    
    // When
    view, err := app.GetEngineerScheduleView()
    
    // Then
    assert.NoError(t, err)
    assert.Len(t, view.Engineers, 3)
    assert.Len(t, view.EngineerRows, 3)
    
    // Verify order matches
    for i, eng := range view.Engineers {
        assert.Equal(t, eng.ID, view.EngineerRows[i].Engineer.ID)
        assert.Equal(t, eng.Name, view.EngineerRows[i].Engineer.Name)
    }
}
```

---

### 5. Calculation Accuracy Tests

#### Test 5.1: Week Difference Calculation
**Scenario**: Test the helper function that calculates week differences

```go
func TestWeekDiff(t *testing.T) {
    tests := []struct{
        name     string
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
            assert.Equal(t, tt.expected, result)
        })
    }
}
```

---

#### Test 5.2: Date to Week Conversion
**Scenario**: Verify dates convert correctly to ISO weeks

```go
func TestDateToWeek(t *testing.T) {
    tests := []struct{
        name     string
        date     string
        expected WeekISO
    }{
        {"Start of year", "2025-01-06", "2025-W02"},
        {"Mid February", "2025-02-10", "2025-W07"},
        {"End March", "2025-03-31", "2025-W14"},
        {"Mid year", "2025-06-15", "2025-W24"},
        {"End of year", "2025-12-29", "2025-W53"},
    }
    
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            result := dateToWeek(tt.date)
            assert.Equal(t, tt.expected, result)
        })
    }
}
```

---

### 6. Integration Tests

#### Test 6.1: Full Staffing Plan
**Scenario**: Test with complete realistic data (from YAML)

```go
func TestGetEngineerScheduleView_FullStaffingPlan(t *testing.T) {
    // Given
    app := &App{dataFile: "testdata/staffing-plan-test.yaml"}
    initiatives, engineers, assignments, weeks, err := LoadDataFromYAML(app.dataFile)
    require.NoError(t, err)
    
    app.initiatives = initiatives
    app.engineers = engineers
    app.assignments = assignments
    app.weeks = weeks
    
    // When
    view, err := app.GetEngineerScheduleView()
    
    // Then
    assert.NoError(t, err)
    assert.NotNil(t, view)
    assert.Len(t, view.Weeks, 52)
    assert.Equal(t, len(engineers), len(view.EngineerRows))
    
    // Verify each engineer has initiative bars
    totalBars := 0
    for _, row := range view.EngineerRows {
        assert.NotNil(t, row.Engineer)
        totalBars += len(row.InitiativeBars)
    }
    
    assert.Equal(t, len(assignments), totalBars)  // One bar per assignment
}
```

---

## Test Execution Plan

### Phase 1: Unit Tests
1. Run basic calculation tests first
2. Verify offset calculations are correct
3. Test edge cases

### Phase 2: Integration Tests
4. Test with multiple engineers/initiatives
5. Test with full staffing plan data

### Phase 3: Performance Tests
6. Benchmark view generation with 100+ engineers
7. Measure memory usage

---

## Success Criteria

- [ ] All unit tests pass
- [ ] 100% code coverage for calculation functions
- [ ] Integration test with full YAML data passes
- [ ] View generation completes in < 50ms
- [ ] No memory leaks detected

---

## Test Data Files

### `testdata/staffing-plan-test.yaml`
A simplified version with known values for testing:

```yaml
initiatives:
  - id: test_ini_1
    name: Test Initiative 1
    planned_start: "2025-02-10"
    planned_end: "2025-04-04"
    total_story_pts: 160

engineers:
  - id: test_eng_1
    name: Test Engineer 1
    capacity_name: Senior
    sp_per_week: 20
    competencies: [API]

assignments:
  - initiative_id: test_ini_1
    engineer_id: test_eng_1
    start_week: "2025-W07"
    duration_weeks: 8
    allocation_pct: 1.0
```

---

## Running Tests

```bash
# Run all tests
go test ./backend/...

# Run with coverage
go test -cover ./backend/...

# Run with verbose output
go test -v ./backend/...

# Run specific test
go test -run TestInitiativeBar_FullCoverage ./backend/...

# Run benchmarks
go test -bench=. ./backend/...
```

---

## Expected Test Output

```
=== RUN   TestInitiativeBar_FullCoverage
--- PASS: TestInitiativeBar_FullCoverage (0.00s)
=== RUN   TestInitiativeBar_PartialCoverage_EndPortion
--- PASS: TestInitiativeBar_PartialCoverage_EndPortion (0.00s)
=== RUN   TestInitiativeBar_PartialCoverage_MiddlePortion
--- PASS: TestInitiativeBar_PartialCoverage_MiddlePortion (0.00s)
...
PASS
coverage: 95.2% of statements
ok      backend    0.125s
```
