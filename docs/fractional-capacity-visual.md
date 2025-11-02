# Fractional Capacity Visual Guide

## Concept Overview

### Traditional (Before)
```
Engineer: Alice (25 SP/week)
Week 2:   [====== Initiative A ======] 100% = 25 SP
Week 3:   [====== Initiative A ======] 100% = 25 SP
Week 4:   [====== Initiative A ======] 100% = 25 SP
```

### With Fractional Capacity (After)
```
Engineer: Alice (25 SP/week)
Week 2:   [==== A ====][== B ==]  60% + 40% = 15 + 10 = 25 SP
Week 3:   [==== A ====][== B ==]  60% + 40% = 15 + 10 = 25 SP
Week 4:   [==== A ====][== B ==]  60% + 40% = 15 + 10 = 25 SP
```

## Display Examples

### Example 1: Simple Split (60/40)

**YAML:**
```yaml
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 4
  allocation_pct: 0.6

- initiative_id: iniB
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 4
  allocation_pct: 0.4
```

**Initiatives View Display:**

```
Initiative A (Weeks 2-5):
┌─────────────────────────────┐
│         60 SP               │  ← Rounded total
│       (15/wk)               │  ← Rounded per-week
└─────────────────────────────┘
Color bar at bottom

Hover tooltip:
┌──────────────────────────────────┐
│ Platform Migration               │
│ Total: 60 SP (15 SP/week × 4)   │
│                                  │
│ Alice Chen: 15 SP/week (60% of 25)│
└──────────────────────────────────┘


Initiative B (Weeks 2-5):
┌─────────────────────────────┐
│         40 SP               │  ← Rounded total
│       (10/wk)               │  ← Rounded per-week
└─────────────────────────────┘
Color bar at bottom

Hover tooltip:
┌──────────────────────────────────┐
│ Mobile App v2                    │
│ Total: 40 SP (10 SP/week × 4)   │
│                                  │
│ Alice Chen: 10 SP/week (40% of 25)│
└──────────────────────────────────┘
```

### Example 2: Part-Time (50%)

**YAML:**
```yaml
- initiative_id: iniC
  engineer_id: e2
  start_week: "2025-W05"
  duration_weeks: 6
  allocation_pct: 0.5
```

**Display:**

```
Initiative C (Weeks 5-10):
┌─────────────────────────────┐
│         60 SP               │  ← 20 * 0.5 * 6 = 60
│       (10/wk)               │  ← 20 * 0.5 = 10
└─────────────────────────────┘

Hover tooltip:
┌──────────────────────────────────┐
│ API Refactor                     │
│ Total: 60 SP (10 SP/week × 6)   │
│                                  │
│ Bob Kumar: 10 SP/week (50% of 20)│
└──────────────────────────────────┘
```

### Example 3: Multiple Engineers with Different Allocations

**YAML:**
```yaml
# Alice 60%
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 5
  allocation_pct: 0.6

# Bob 75%
- initiative_id: iniA
  engineer_id: e2
  start_week: "2025-W02"
  duration_weeks: 5
  allocation_pct: 0.75
```

**Display:**

```
Initiative A (Weeks 2-6):
┌─────────────────────────────┐
│         150 SP              │  ← (15 + 15) * 5 = 150
│       (30/wk)               │  ← 15 + 15 = 30
└─────────────────────────────┘

Hover tooltip:
┌──────────────────────────────────┐
│ Platform Migration               │
│ Total: 150 SP (30 SP/week × 5)  │
│                                  │
│ Alice Chen: 15 SP/week (60% of 25)│
│ Bob Kumar: 15 SP/week (75% of 20) │
└──────────────────────────────────┘
```

## Calculation Flow

### Internal Calculation (Fractional)
```
Week 2-5 for Initiative A:
  Alice: 25 SP/week * 0.6 * 4 weeks = 60.0 SP
  Total: 60.0 SP
```

### Display Rounding
```
Displayed values:
  Total: Math.round(60.0) = 60 SP
  Per Week: Math.round(15.0) = 15 SP/wk
```

### With Fractional Results
```
Week 2-4 for Initiative B (3 weeks):
  Alice: 25 SP/week * 0.3 * 3 weeks = 22.5 SP
  Bob:   20 SP/week * 0.5 * 3 weeks = 30.0 SP
  Total: 52.5 SP internally
  
Displayed:
  Total: Math.round(52.5) = 53 SP
  Per Week: Math.round(17.5) = 18 SP/wk
```

## Validation Warnings

### Over-Allocation Example

**YAML:**
```yaml
# Alice at 60%
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 3
  allocation_pct: 0.6

# Alice at 50% (same weeks)
- initiative_id: iniB
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 3
  allocation_pct: 0.5
```

**Console Output:**
```
✅ Loaded data from data/staffing-plan.yaml: ...
⚠️  Found 1 validation warning(s):
  1. ⚠️ [over_allocation] Alice Chen is over-allocated in week 2025-W02: 110%
  2. ⚠️ [over_allocation] Alice Chen is over-allocated in week 2025-W03: 110%
  3. ⚠️ [over_allocation] Alice Chen is over-allocated in week 2025-W04: 110%
```

**Note:** App still runs - warnings don't block operation.

## Timeline Visualization

```
Week:     W01  W02  W03  W04  W05  W06  W07  W08

Alice:    [ ]  [==========60%==========][===100%===]
          FREE │  Initiative A (60%)    │  Init B   │
               └───────────────┬────────┘
                               └─ Init B (40%) overlap

Bob:      [ ]  [ ]  [ ]  [ ]  [=====50%=====]  [ ]
          FREE                 │  Initiative C  │
                               └─ Part-time work
```

## Capacity Tracking

### Initiative Header Display

```
┌────────────────────────────────────┐
│ Platform Migration                 │
│ 120 / 180 SP (67%) ⚠️             │  ← Under-allocated
│ 🔴 Deadline: 2025-03-21           │
└────────────────────────────────────┘

Calculation:
  Allocated: Alice (15 SP/wk × 8 weeks) = 120 SP
  Required: 180 SP
  Percentage: 120/180 = 67%
  Status: ⚠️ (under-allocated)
```

## Best Practices

### ✅ Good Patterns

1. **Clear Splits:**
   ```yaml
   allocation_pct: 0.6  # 60%
   allocation_pct: 0.4  # 40%
   # Total = 100%
   ```

2. **Part-Time Work:**
   ```yaml
   allocation_pct: 0.5  # Half-time
   # Other 50% free for other work
   ```

3. **Gradual Ramp-Up:**
   ```yaml
   # Week 1-2: 25%
   - start_week: "2025-W01"
     duration_weeks: 2
     allocation_pct: 0.25
   
   # Week 3-5: 50%
   - start_week: "2025-W03"
     duration_weeks: 3
     allocation_pct: 0.5
   
   # Week 6+: 100%
   - start_week: "2025-W06"
     duration_weeks: 8
     allocation_pct: 1.0
   ```

### ⚠️ Watch Out For

1. **Over-Allocation:**
   ```yaml
   # Totals to 110% - triggers warning
   allocation_pct: 0.6
   allocation_pct: 0.5
   ```

2. **Tiny Allocations:**
   ```yaml
   allocation_pct: 0.05  # 5% might round to 1 SP/week
   # May not be worth tracking at this granularity
   ```

3. **Complex Patterns:**
   ```yaml
   # Too many splits may be hard to manage
   allocation_pct: 0.2
   allocation_pct: 0.3
   allocation_pct: 0.25
   allocation_pct: 0.25
   ```

## Summary

- **Internal**: Uses precise fractional values (15.5, 22.75, etc.)
- **Display**: Shows rounded integers for clarity
- **Tooltips**: Reveal allocation percentages and breakdowns
- **Validation**: Warns on over-allocation, doesn't block
- **Backward Compatible**: Omit field = 100% allocation
