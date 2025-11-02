# Staffing Plan Data Format

This directory contains the staffing plan configuration in YAML format.

## File Structure

The `staffing-plan.yaml` file has three main sections:

### 1. Initiatives

Define your initiatives/projects with the following fields:

```yaml
initiatives:
  - id: iniA                        # Unique identifier
    name: Platform Migration        # Display name
    planned_start: "2025-01-06"     # Start date (YYYY-MM-DD)
    planned_end: "2025-03-14"       # End date (YYYY-MM-DD)
    hard_deadline: "2025-03-21"     # Optional: hard deadline (YYYY-MM-DD)
    total_story_pts: 180            # Total story points required
```

**Optional fields:**
- `hard_start`: ISO date for hard start constraint
- `hard_deadline`: ISO date for hard deadline

### 2. Engineers

Define your engineering team:

```yaml
engineers:
  - id: e1                          # Unique identifier
    name: Alice Chen                # Engineer name
    capacity_name: Senior           # Capacity tier (Senior/Mid/Junior)
    sp_per_week: 25                 # Story points per week capacity
    competencies: [FE, API]         # List of competencies
```

**Capacity tiers typically:**
- Senior: 25 SP/week
- Mid: 20 SP/week
- Junior: 15 SP/week

### 3. Assignments

Map engineers to initiatives:

```yaml
assignments:
  - initiative_id: iniA             # Initiative ID (must match initiatives)
    engineer_id: e1                 # Engineer ID (must match engineers)
    start_week: "2025-W02"          # ISO week format (YYYY-Www)
    duration_weeks: 10              # Number of weeks assigned
    allocation_pct: 1.0             # Optional: Allocation percentage (0.0-1.0, defaults to 1.0)
```

**Week format:** ISO 8601 week format `YYYY-Www` where:
- `YYYY` is the year
- `Www` is the week number (01-53)
- Example: `2025-W02` is the second week of 2025

**Allocation Percentage:**
- `allocation_pct` is optional and defaults to `1.0` (100%) if omitted
- Value must be between `0.0` and `1.0`
- Allows fractional time allocation (e.g., `0.5` = 50%, `0.25` = 25%)
- Multiple assignments to the same engineer in the same week enable split allocations

**Example: Split Allocation**
```yaml
# Engineer works 60% on Platform Migration, 40% on Mobile App
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 10
  allocation_pct: 0.6

- initiative_id: iniB
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 10
  allocation_pct: 0.4
```

### 4. Configuration

Global settings:

```yaml
config:
  start_week: "2025-W01"            # Start week for the plan
  end_week: "2025-W52"              # End week for the plan
```

## Example

See the `staffing-plan.yaml` file for a complete working example.

## How to Edit

1. **Add a new initiative**: Add an entry to the `initiatives` list
2. **Add a new engineer**: Add an entry to the `engineers` list
3. **Assign an engineer**: Add an entry to the `assignments` list with matching IDs
4. **Adjust timeline**: Modify the `config` section's `start_week` and `end_week`

## Validation

The application will:
- Load this file on startup
- Fall back to hardcoded data if the file is missing or invalid
- Log success or error messages to the console
- Validate assignment allocations and warn about issues:
  - **Over-allocation**: When an engineer is allocated >100% in any week (warning)
  - **Invalid percentage**: When `allocation_pct` is outside 0.0-1.0 range (error)

**Example warnings:**
```
⚠️  Found 1 validation warning(s):
  1. ⚠️ [over_allocation] Alice Chen is over-allocated in week 2025-W05: 120%
```

## Notes

- All IDs must be unique within their section
- Assignment IDs must reference valid initiative and engineer IDs
- Dates use ISO 8601 format
- Weeks use ISO 8601 week numbering
- The app automatically calculates capacity and validates allocations
