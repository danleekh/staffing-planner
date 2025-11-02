# Engineer-Initiative View - Design Document

## Overview

A view that shows each engineer's assignments across initiatives, with clear visual indicators of:
- Which portions of each initiative the engineer is allocated to
- Assignment timeline within the overall initiative timeline
- Allocation percentages and capacity information

## Problem Statement

The current approach tried to calculate partial allocations client-side by:
1. Passing initiative start/end dates separately
2. Calculating positions as percentages in the frontend
3. Rendering partial fills with CSS

**Issues with this approach:**
- Complex client-side calculations
- Tight coupling between data structure and rendering logic
- Difficult to debug when positions don't align
- Hard to handle edge cases (missing weeks, overlaps, etc.)

## Proposed Solution

**Server-side view model preparation**: The backend constructs a rich view model with all necessary rendering information pre-calculated, making the frontend a simple "data renderer."

---

## Data Model

### Backend View Model

```go
// EngineerScheduleView is the root view model
type EngineerScheduleView struct {
    Weeks            []WeekISO                    // Column headers (e.g., ["2025-W01", "2025-W02", ...])
    Engineers        []EngineerInfo               // For filtering
    EngineerRows     []EngineerRow                // One row per engineer
}

// EngineerInfo provides metadata for filtering
type EngineerInfo struct {
    ID           EngineerID
    Name         string
    CapacityName string  // "Senior", "Mid", "Junior"
    SPPerWeek    int
    Competencies []string
}

// EngineerRow represents one engineer's timeline
type EngineerRow struct {
    Engineer       EngineerInfo
    InitiativeBars []InitiativeBar  // All initiatives this engineer works on
}

// InitiativeBar represents one engineer's involvement in one initiative
type InitiativeBar struct {
    // Initiative metadata
    InitiativeID        InitiativeID
    InitiativeName      string
    InitiativeTotalSP   int
    
    // Timeline info (in weeks)
    InitiativeStartWeek WeekISO   // Initiative's planned start
    InitiativeEndWeek   WeekISO   // Initiative's planned end
    InitiativeDuration  int       // Total weeks of initiative
    
    // Engineer's assignment info
    AssignmentStartWeek WeekISO   // When engineer starts
    AssignmentEndWeek   WeekISO   // When engineer ends
    AssignmentDuration  int       // How many weeks engineer works
    AllocationPct       float64   // Capacity allocation (0.0-1.0)
    
    // Position info for rendering
    OffsetFromStart     int       // Weeks between initiative start and assignment start
    OffsetFromEnd       int       // Weeks between assignment end and initiative end
    
    // Derived values
    AllocatedSPPerWeek  float64   // Engineer's SP/week * AllocationPct
    TotalAllocatedSP    float64   // AllocatedSPPerWeek * AssignmentDuration
}
```

### Frontend View Model (TypeScript)

```typescript
type WeekISO = string;
type InitiativeID = string;
type EngineerID = string;

interface EngineerScheduleView {
  weeks: WeekISO[];
  engineers: EngineerInfo[];
  engineerRows: EngineerRow[];
}

interface EngineerInfo {
  id: EngineerID;
  name: string;
  capacityName: string;
  spPerWeek: number;
  competencies: string[];
}

interface EngineerRow {
  engineer: EngineerInfo;
  initiativeBars: InitiativeBar[];
}

interface InitiativeBar {
  // Initiative metadata
  initiativeId: InitiativeID;
  initiativeName: string;
  initiativeTotalSP: number;
  
  // Timeline (in weeks)
  initiativeStartWeek: WeekISO;
  initiativeEndWeek: WeekISO;
  initiativeDuration: number;
  
  // Assignment
  assignmentStartWeek: WeekISO;
  assignmentEndWeek: WeekISO;
  assignmentDuration: number;
  allocationPct: number;
  
  // Position
  offsetFromStart: number;
  offsetFromEnd: number;
  
  // Derived
  allocatedSPPerWeek: number;
  totalAllocatedSP: number;
}
```

---

## Example Data Flow

### Input: YAML Configuration

```yaml
initiatives:
  - id: iniC
    name: API Refactor
    planned_start: "2025-02-10"  # Week 7
    planned_end: "2025-04-04"    # Week 14
    total_story_pts: 160

engineers:
  - id: e2
    name: Bob Kumar
    sp_per_week: 20

assignments:
  - initiative_id: iniC
    engineer_id: e2
    start_week: "2025-W07"
    duration_weeks: 8
    allocation_pct: 1.0
```

### Output: InitiativeBar for Bob on API Refactor

```json
{
  "initiativeId": "iniC",
  "initiativeName": "API Refactor",
  "initiativeTotalSP": 160,
  
  "initiativeStartWeek": "2025-W07",
  "initiativeEndWeek": "2025-W14",
  "initiativeDuration": 8,
  
  "assignmentStartWeek": "2025-W07",
  "assignmentEndWeek": "2025-W14",
  "assignmentDuration": 8,
  "allocationPct": 1.0,
  
  "offsetFromStart": 0,
  "offsetFromEnd": 0,
  
  "allocatedSPPerWeek": 20,
  "totalAllocatedSP": 160
}
```

**Interpretation:**
- Initiative runs for 8 weeks (W07-W14)
- Bob works all 8 weeks at 100% capacity
- Offset of 0 from both ends = full coverage
- Visual: **Fully filled bar**

### Another Example: Alice on Mobile App v2

```yaml
initiatives:
  - id: iniB
    name: Mobile App v2
    planned_start: "2025-01-20"  # Week 4
    planned_end: "2025-04-11"    # Week 15
    total_story_pts: 240

assignments:
  - initiative_id: iniB
    engineer_id: e1
    start_week: "2025-W12"
    duration_weeks: 4
    allocation_pct: 0.3
```

**Calculated InitiativeBar:**

```json
{
  "initiativeId": "iniB",
  "initiativeName": "Mobile App v2",
  "initiativeTotalSP": 240,
  
  "initiativeStartWeek": "2025-W04",
  "initiativeEndWeek": "2025-W15",
  "initiativeDuration": 12,
  
  "assignmentStartWeek": "2025-W12",
  "assignmentEndWeek": "2025-W15",
  "assignmentDuration": 4,
  "allocationPct": 0.3,
  
  "offsetFromStart": 8,   // W12 - W04 = 8 weeks
  "offsetFromEnd": 0,     // W15 - W15 = 0 weeks
  
  "allocatedSPPerWeek": 7.5,  // 25 * 0.3
  "totalAllocatedSP": 30      // 7.5 * 4
}
```

**Interpretation:**
- Initiative runs for 12 weeks (W04-W15)
- Alice works last 4 weeks at 30% capacity
- Offset of 8 from start, 0 from end = end portion only
- Visual: **Bar filled only in last 33%**

---

## Rendering Strategy

### Layout Structure

Each engineer row contains a stack of initiative bars:

```
┌─────────────────────────────────────────────────────────────┐
│ Bob Kumar                                                    │
├─────────────────────────────────────────────────────────────┤
│ ┌───────────────────────────────────────────────┐           │
│ │ ░░░░░░░░████████████████████████░░░░░░░░░░░░░│ API Refac │
│ └───────────────────────────────────────────────┘           │
│ ┌───────────────────────────────────────────────┐           │
│ │ ████████████████████████████████████████████ │ Security  │
│ └───────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────┘
```

### Visual Encoding

#### 1. **Bar Container** (Full Initiative Timeline)
- **Width**: Calculated from `initiativeDuration`
- **Position**: Aligned to `initiativeStartWeek` in the timeline
- **Border**: 2px solid in initiative color
- **Background**: Light gray (#f8f9fa)
- **Corners**: 6px border-radius

#### 2. **Filled Portion** (Engineer's Assignment)
- **Width**: Calculated from `assignmentDuration`
- **Position**: Offset by `offsetFromStart`
- **Background**: Initiative's main color
- **Corners**: 4px border-radius (soft inner edges)
- **Shadow**: Subtle inset shadow for depth

#### 3. **Text Overlay**
- Initiative name on the left
- Allocation % on the right (if < 100%)
- Readable on both filled and unfilled areas

### Rendering Formula

```typescript
// Bar container spans the full initiative
const barStartCol = getWeekColumn(bar.initiativeStartWeek);
const barWidthInCols = bar.initiativeDuration;

// Filled portion
const fillStartOffset = bar.offsetFromStart;
const fillWidth = bar.assignmentDuration;
const fillStartPct = (fillStartOffset / bar.initiativeDuration) * 100;
const fillWidthPct = (fillWidth / bar.initiativeDuration) * 100;
```

**CSS Structure:**

```tsx
<div style={{
  gridColumn: `${barStartCol} / span ${barWidthInCols}`,
  position: 'relative',
  border: `2px solid ${initiativeColor}`,
  borderRadius: '6px',
  background: '#f8f9fa',
  minHeight: '36px',
}}>
  {/* Filled portion */}
  <div style={{
    position: 'absolute',
    left: `${fillStartPct}%`,
    width: `${fillWidthPct}%`,
    top: 0,
    bottom: 0,
    background: initiativeColor,
    borderRadius: '4px',
  }} />
  
  {/* Text overlay */}
  <span>{bar.initiativeName}</span>
  <span>{bar.allocationPct < 1.0 ? `${bar.allocationPct * 100}%` : ''}</span>
</div>
```

---

## Visual Examples

### Example 1: Full Coverage (Bob on API Refactor)

```
Initiative: W07────────────────────W14
Assignment: W07────────────────────W14
Offset:     0                      0

┌──────────────────────────────────────┐
│ ████████████████████████████████████ │  API Refactor
└──────────────────────────────────────┘
```

### Example 2: End Portion (Alice on Mobile App v2)

```
Initiative: W04────────────────────────────────W15
Assignment:                    W12──────────────W15
Offset:     8                                   0

┌──────────────────────────────────────────────┐
│ ░░░░░░░░░░░░░░░░░░░░░████████████████████████│  Mobile App (30%)
└──────────────────────────────────────────────┘
```

### Example 3: Middle Portion

```
Initiative: W10──────────────────────────────────W25
Assignment:           W15──────────W20
Offset:     5                           5

┌──────────────────────────────────────────────┐
│ ░░░░░░░░░░░████████████████░░░░░░░░░░░░░░░░░│  Analytics (40%)
└──────────────────────────────────────────────┘
```

### Example 4: Stacked Initiatives (Alice W02-W11)

```
┌──────────────────────────────────────┐
│ ████████████████████████████████████ │  Platform (50%)
└──────────────────────────────────────┘
┌──────────────────────────────────────┐
│ ████████████████████████████████████ │  API Refactor (50%)
└──────────────────────────────────────┘
```

---

## Implementation Plan

### Phase 1: Backend Model (Go)

1. **Create new view model types** in `backend/app.go`
2. **Implement `GetEngineerScheduleView()` function**
   - Iterate through engineers
   - For each engineer, find all their assignments
   - For each assignment, calculate timeline info and offsets
   - Build `InitiativeBar` structs with all metadata
3. **Helper functions**
   - `dateToWeek(dateStr string) WeekISO`
   - `weekDiff(start, end WeekISO) int`
   - `calculateOffsets(iniStart, iniEnd, assignStart, assignEnd WeekISO) (offsetStart, offsetEnd int)`

### Phase 2: Frontend Component (TypeScript/React)

1. **Create new view component** `EngineerInitiativeView.tsx`
2. **Fetch data** via new Wails binding
3. **Render using CSS Grid**
   - Weeks as column headers
   - Engineers as row headers
   - Initiative bars positioned in grid
4. **Filtering**
   - Multi-select filter for engineers
   - Show/hide based on selection

### Phase 3: Styling

1. **Color scheme** - Use existing `initiativeColors`
2. **Responsive layout** - Horizontal scroll for many weeks
3. **Tooltips** - Show detailed info on hover
4. **Interactions** - Click to open initiative details

---

## Benefits of This Approach

### ✅ **Simplicity**
- All calculations done once in the backend
- Frontend just renders what it's told
- No complex position math in React

### ✅ **Debuggability**
- Easy to log the full `InitiativeBar` structure
- Can verify calculations independently
- Clear separation of concerns

### ✅ **Performance**
- Pre-calculated values cached
- No recalculation on re-renders
- Efficient data structure

### ✅ **Extensibility**
- Easy to add new fields (e.g., hard deadlines, dependencies)
- Can reuse for other views (Gantt charts, timelines)
- Clear contract between backend and frontend

### ✅ **Testability**
- Can unit test offset calculations
- Can test view model generation with mock data
- Can snapshot test rendering

---

## Open Questions

1. **How to handle overlapping initiatives?**
   - Stack them vertically within the row
   - Use consistent gap spacing (e.g., 4px)

2. **What if an initiative spans more weeks than visible?**
   - Horizontal scroll
   - Maybe show truncated indicators

3. **How to show hard deadlines?**
   - Could add a vertical line or marker at deadline week
   - Could color-code bars (red border if approaching deadline)

4. **Filter behavior: AND vs OR?**
   - Start with OR (show row if any selected engineer)
   - Could add toggle for AND/OR logic

5. **Mobile responsiveness?**
   - Horizontal scroll only
   - Or switch to different layout (list view?)

---

## Next Steps

1. **Review this design** - Get feedback before implementation
2. **Create sample data** - Generate expected output for 2-3 engineers
3. **Implement backend** - Build view model generation
4. **Implement frontend** - Create rendering component
5. **Test with real data** - Verify with full staffing plan
6. **Iterate on styling** - Polish visual appearance

---

## Success Criteria

- [ ] Engineers can see which portion of each initiative they're allocated to
- [ ] Visual distinction between filled (assigned) and unfilled (not assigned) portions
- [ ] Soft inner edges on filled portions (4px border-radius)
- [ ] Stacked initiatives render cleanly without overlaps
- [ ] Filtering works smoothly
- [ ] Performance is acceptable (< 100ms render time)
- [ ] Code is maintainable and well-documented
