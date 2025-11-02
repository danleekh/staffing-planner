# Overview
Engineers can now be allocated on a fractional capacity.

## Problem Statement
Currently, engineers are assigned to initiatives on an all-or-nothing basis. When an engineer is assigned to an initiative for a given week, their entire capacity (SPPerWeek) is allocated. This doesn't reflect real-world scenarios where:
- An engineer splits time between multiple initiatives in the same week
- An engineer works part-time on a project (e.g., 20% capacity)
- An engineer has other duties (meetings, support, etc.) reducing available capacity

## Goals
- Allow engineers to be allocated at fractional percentages (e.g., 50%, 25%)
- Support multiple concurrent assignments in the same week
- Maintain backward compatibility with existing 100% allocations
- Update capacity calculations and visualizations accordingly

# Implementation Plan

## Phase 1: Data Model Changes

### 1.1 Backend Data Structures
**File**: `backend/app.go`

Add `AllocationPct` field to `Assignment`:
```go
type Assignment struct {
    InitiativeID  InitiativeID
    EngineerID    EngineerID
    StartWeek     WeekISO
    DurationW     int
    AllocationPct float64  // NEW: 0.0-1.0 (0.5 = 50%)
}
```

**Migration**: Default to `1.0` (100%) for existing assignments

### 1.2 YAML Structure
**File**: `data/staffing-plan.yaml`

Update assignment format:
```yaml
assignments:
  - initiative_id: iniA
    engineer_id: e1
    start_week: "2025-W02"
    duration_weeks: 10
    allocation_pct: 1.0     # NEW: Optional, defaults to 1.0

  - initiative_id: iniB
    engineer_id: e1         # Same engineer, same week
    start_week: "2025-W02"
    duration_weeks: 5
    allocation_pct: 0.5     # 50% allocation
```

### 1.3 YAML Loader
**File**: `backend/dataloader.go`

Update `YAMLAssignment`:
```go
type YAMLAssignment struct {
    InitiativeID  string   `yaml:"initiative_id"`
    EngineerID    string   `yaml:"engineer_id"`
    StartWeek     string   `yaml:"start_week"`
    DurationWeeks int      `yaml:"duration_weeks"`
    AllocationPct *float64 `yaml:"allocation_pct,omitempty"` // Optional
}
```

Default handling:
```go
allocationPct := 1.0
if ya.AllocationPct != nil {
    allocationPct = *ya.AllocationPct
}
```

## Phase 2: Business Logic Updates

### 2.1 Cell Building Logic
**File**: `backend/app.go`

Update `buildInitiativeRowCells()`:
- Track allocation percentage per engineer per week
- Handle overlapping assignments correctly
- Store allocation info in cell metadata

Update `buildRowCells()` (Engineers View):
- Allow multiple initiatives per week for an engineer
- Calculate fractional capacity per initiative
- Show capacity breakdown in tooltip

### 2.2 Capacity Calculations
**File**: `frontend/src/InitiativesView.tsx`

Update capacity calculation:
```typescript
// OLD: totalCapacity += engineer.SPPerWeek * cell.Span
// NEW:
const allocation = cell.Allocation ?? 1.0;
totalCapacity += engineer.SPPerWeek * allocation * cell.Span;
```

### 2.3 Cell Data Structure
**File**: `backend/app.go`

Enhance `InitiativeCell`:
```go
type InitiativeCell struct {
    Week          WeekISO
    Span          int
    HasEngineers  bool
    EngineerIDs   []EngineerID
    Allocations   map[EngineerID]float64  // NEW: allocation % per engineer
}
```

## Phase 3: Frontend Visualization

### 3.1 Display Format
**File**: `frontend/src/InitiativesView.tsx`

Update cell label to show fractional allocations:
```typescript
// For multi-week spans:
"180 SP (45/wk)"

// With fractional allocation:
"90 SP (22.5/wk)"  // 50% of 45 SP/wk
```

### 3.2 Tooltip Enhancement
Show allocation breakdown in tooltip:
```
Initiative: Platform Migration
Total: 90 SP (22.5 SP/week × 4 weeks)

Alice Chen: 12.5 SP/week (50% of 25)
David Park: 10 SP/week (67% of 15)
```

### 3.3 Engineers View
**File**: `frontend/src/EngineersView.tsx`

Handle overlapping initiatives:
- Stack multiple bars vertically in the same cell
- Show allocation percentage on each bar
- Color-code by initiative
- Tooltip shows total utilization % for the week

### 3.4 Utilization Indicator
Add visual indicator for over/under allocation:
- Green: 80-100% utilization
- Yellow: 50-79% or 101-120%
- Red: <50% or >120%

## Phase 4: Validation & Warnings

### 4.1 Assignment Validation
**File**: `backend/dataloader.go` or new `backend/validator.go`

Validate on load:
```go
func validateAssignments(assignments []Assignment, engineers []Engineer) []ValidationWarning {
    // Check for over-allocation (>100% in a week)
    // Check for allocation_pct out of range (0-1)
    // Warn on unusual patterns
}
```

### 4.2 UI Warnings
Display warnings in the UI:
- Over-allocated weeks (>100% for an engineer)
- Under-allocated initiatives (not meeting SP target)
- Timeline conflicts

## Phase 5: Testing & Documentation

### 5.1 Test Scenarios
- Single engineer, single initiative, 100% (baseline)
- Single engineer, multiple initiatives, fractional splits
- Multiple engineers, various allocations
- Over-allocation detection
- Capacity calculations accuracy

### 5.2 Documentation Updates
- Update `data/README.md` with allocation_pct field
- Add examples of fractional allocations
- Document validation rules
- Update `YAML_MIGRATION.md`

## Migration Strategy

### Backward Compatibility
1. **Optional field**: `allocation_pct` defaults to 1.0 if omitted
2. **Existing data**: All current assignments work without changes
3. **Graceful degradation**: UI works with or without allocation data

### Rollout
1. **Phase 1-2**: Backend changes only, defaults to 100%
2. **Phase 3**: Frontend visualization updates
3. **Phase 4**: Add validation and warnings
4. **Phase 5**: Full documentation and examples

## Example Usage

### Before (Current):
```yaml
# Alice works full-time on Platform Migration
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 10
```

### After (With Fractional):
```yaml
# Alice splits time 60/40 between two initiatives
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 10
  allocation_pct: 0.6    # 60% = 15 SP/week

- initiative_id: iniB
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 10
  allocation_pct: 0.4    # 40% = 10 SP/week
```

## Open Questions

1. **UI representation**: How to show overlapping allocations in Engineers View? Stack bars or split cells?
> Stacked Bars.
2. **Rounding**: How to handle fractional SP calculations (round/ceiling/floor)?
> Keep fractional for internal computation, display round. 
3. **Validation strictness**: Block or warn on over-allocation?
> Warn
4. **Minimum allocation**: Should there be a minimum allocation percentage (e.g., 10%)?

## Success Metrics

- ✅ Engineers can have multiple concurrent assignments
- ✅ Capacity calculations reflect fractional allocations
- ✅ Visualizations clearly show allocation percentages
- ✅ Over-allocation is detected and highlighted
- ✅ Backward compatible with existing 100% allocations
