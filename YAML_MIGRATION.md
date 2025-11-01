# YAML Data Migration Guide

## Overview

The staffing plan application now reads data from a YAML configuration file instead of hardcoded data in the Go source code.

## Changes Made

### 1. New Files Created

- **`data/staffing-plan.yaml`**: Main data file containing initiatives, engineers, and assignments
- **`backend/dataloader.go`**: YAML parser and data loader
- **`data/README.md`**: Documentation for the YAML file structure

### 2. Modified Files

- **`backend/app.go`**: Updated to load data from YAML on startup with fallback to hardcoded data

## File Structure

```
staffing-plan/
├── data/
│   ├── staffing-plan.yaml    # Main data file
│   └── README.md             # Documentation
├── backend/
│   ├── app.go                # Updated to use YAML loader
│   └── dataloader.go         # NEW: YAML parser
└── go.mod                    # Already includes gopkg.in/yaml.v3
```

## YAML File Structure

```yaml
initiatives:
  - id: iniA
    name: Platform Migration
    planned_start: "2025-01-06"
    planned_end: "2025-03-14"
    hard_deadline: "2025-03-21"
    total_story_pts: 180

engineers:
  - id: e1
    name: Alice Chen
    capacity_name: Senior
    sp_per_week: 25
    competencies: [FE, API]

assignments:
  - initiative_id: iniA
    engineer_id: e1
    start_week: "2025-W02"
    duration_weeks: 10

config:
  start_week: "2025-W01"
  end_week: "2025-W52"
```

## How It Works

1. **On Startup**: The app attempts to load `data/staffing-plan.yaml`
2. **Success**: Logs a success message with the number of initiatives, engineers, and assignments loaded
3. **Failure**: Falls back to the hardcoded data (original behavior) and logs an error

## Making Changes

### To modify data:

1. Edit `data/staffing-plan.yaml`
2. Restart the application
3. Check the console for the success message

### To add a new engineer:

```yaml
engineers:
  - id: e7
    name: New Engineer
    capacity_name: Mid
    sp_per_week: 20
    competencies: [API, Testing]
```

### To create a new assignment:

```yaml
assignments:
  - initiative_id: iniF
    engineer_id: e7
    start_week: "2025-W20"
    duration_weeks: 6
```

## Benefits

- **Easier data management**: No need to recompile to change data
- **Version control**: Changes to staffing can be tracked in git
- **Human-readable**: YAML is easy to read and edit
- **Comments**: You can add comments in the YAML file
- **Fallback**: Original hardcoded data still available if file is missing

## Testing

The Go backend compiles successfully and is ready to use. The application will:
- Attempt to load the YAML file on startup
- Log the status to console
- Work exactly the same as before with either YAML or hardcoded data

## Next Steps

You can now edit the `data/staffing-plan.yaml` file to update your staffing plan without touching the Go code!
