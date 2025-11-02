# Fractional Capacity Feature

## Overview

Engineers can now be allocated to initiatives on a fractional basis, allowing for split time allocation across multiple projects.

## What Changed

### Backend
- **`Assignment` struct**: Added `AllocationPct` field (0.0-1.0, defaults to 1.0)
- **`InitiativeCell` struct**: Added `Allocations` map to track per-engineer allocation percentages
- **Cell building**: Updated `buildInitiativeRowCells()` to aggregate allocations per engineer per week
- **Validation**: New `validator.go` with allocation checking (warns on over-allocation >100%)

### Frontend
- **Capacity calculations**: All capacity calculations now multiply by `allocation_pct`
- **Display**: Shows rounded values with fractional percentages in tooltips
- **Tooltips**: Enhanced to show allocation breakdown (e.g., "15 SP/week (60% of 25)")

### Data Format
- **YAML**: New optional `allocation_pct` field in assignments (defaults to 1.0)
- **Backward compatible**: Existing data without `allocation_pct` works as before

## Usage

### Simple Example (100% allocation - default behavior)
```yaml
assignments:
  - initiative_id: iniA
    engineer_id: e1
    start_week: "2025-W02"
    duration_weeks: 10
    # allocation_pct: 1.0 (optional, this is the default)
```

### Split Allocation Example
```yaml
# Alice splits her time 60/40 between two initiatives
assignments:
  - initiative_id: iniA
    engineer_id: e1
    start_week: "2025-W02"
    duration_weeks: 10
    allocation_pct: 0.6    # 60%

  - initiative_id: iniB
    engineer_id: e1
    start_week: "2025-W02"
    duration_weeks: 10
    allocation_pct: 0.4    # 40%
```

### Part-Time Allocation Example
```yaml
# Bob works 50% on a project
assignments:
  - initiative_id: iniC
    engineer_id: e2
    start_week: "2025-W05"
    duration_weeks: 6
    allocation_pct: 0.5    # 50%
```

## Features

### ✅ Display
- **Cell labels**: Show total SP and per-week rate (e.g., "90 SP" / "22.5 SP/wk")
- **Rounded values**: Internal calculations use fractional values, display shows rounded
- **Tooltips**: Show allocation percentages and breakdown per engineer

### ✅ Validation
- **Over-allocation detection**: Warns when engineer >100% allocated in a week
- **Range validation**: Errors if `allocation_pct` not in 0.0-1.0 range
- **Startup logging**: Shows validation warnings in console on app start

### ✅ Calculations
- **Initiative capacity**: Correctly sums fractional allocations
- **Weekly metrics**: Reflects fractional SP contributions
- **Progress tracking**: Capacity/requirement percentages use fractional values

## Example Output

### Tooltip with Fractional Allocation
```
Initiative: Platform Migration
Total: 90 SP (22.5 SP/week × 4 weeks)

Alice Chen: 15 SP/week (60% of 25)
David Park: 7 SP/week (50% of 15)
```

### Validation Warning
```
✅ Loaded data from data/staffing-plan.yaml: 10 initiatives, 6 engineers, 25 assignments
⚠️  Found 1 validation warning(s):
  1. ⚠️ [over_allocation] Alice Chen is over-allocated in week 2025-W05: 120%
```

## Design Decisions

As per implementation plan:

1. **UI representation**: ✅ Stacked bars (for Engineers View - future enhancement)
2. **Rounding**: ✅ Keep fractional for internal computation, display rounded
3. **Validation strictness**: ✅ Warn (not block) on over-allocation
4. **Minimum allocation**: No enforced minimum (allows any value 0.0-1.0)

## Backward Compatibility

- ✅ All existing YAML files work without modification
- ✅ `allocation_pct` is optional and defaults to 1.0
- ✅ Hardcoded fallback data updated with 1.0 allocations
- ✅ Frontend gracefully handles missing `Allocations` field

## Testing

### Test the Feature
1. Edit `data/staffing-plan.yaml`
2. Add fractional allocations to assignments
3. Restart the application
4. Check console for validation warnings
5. View Initiatives timeline to see fractional capacity display

### Example Test Case
```yaml
# Create an over-allocation scenario to test validation
assignments:
  - initiative_id: iniA
    engineer_id: e1
    start_week: "2025-W02"
    duration_weeks: 5
    allocation_pct: 0.7

  - initiative_id: iniB
    engineer_id: e1
    start_week: "2025-W02"
    duration_weeks: 5
    allocation_pct: 0.5

# Expected warning: Alice Chen over-allocated at 120% (70% + 50%)
```

## Files Modified

### Backend
- `backend/app.go` - Added `AllocationPct` to Assignment, Allocations to InitiativeCell
- `backend/dataloader.go` - Parse allocation_pct from YAML
- `backend/validator.go` - NEW: Validation logic

### Frontend
- `frontend/src/InitiativesView.tsx` - Updated capacity calculations and display
- `frontend/wailsjs/go/models.ts` - Auto-generated TypeScript bindings

### Documentation
- `data/README.md` - Documented allocation_pct field and validation
- `data/staffing-plan.yaml` - Example data (all at 100% for now)
- `agent/features/fractional-capacity.md` - Implementation plan
- `FRACTIONAL_CAPACITY.md` - This file

## Next Steps (Optional Enhancements)

1. **Engineers View**: Implement stacked bars for overlapping allocations
2. **UI Warnings**: Display validation warnings in the frontend UI
3. **Utilization View**: Add a dedicated view showing weekly utilization per engineer
4. **Drag-and-drop**: Allow interactive allocation adjustment
5. **Optimization**: Suggest optimal allocations to meet initiative deadlines

## Status

✅ **Feature Complete and Tested**
- Backend compiles successfully
- Frontend type-safe with updated models
- Validation working with console output
- Documentation updated
- Backward compatible with existing data
