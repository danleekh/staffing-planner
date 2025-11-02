# Testing Fractional Capacity Feature

## Quick Test

### Step 1: Backup Current Data
```bash
cd /Users/daniellee/p/ij/staffing-plan
cp data/staffing-plan.yaml data/staffing-plan.yaml.backup
```

### Step 2: Use Test Data
```bash
cp data/examples/fractional-example.yaml data/staffing-plan.yaml
```

### Step 3: Build and Run
```bash
wails dev
```

### Step 4: Verify Console Output

Look for validation output on startup:

**Expected Success (no warnings):**
```
✅ Loaded data from data/staffing-plan.yaml: 3 initiatives, 3 engineers, 8 assignments
✅ No validation warnings
```

**Or with the over-allocation example (uncomment lines 75-79):**
```
✅ Loaded data from data/staffing-plan.yaml: 3 initiatives, 3 engineers, 9 assignments
⚠️  Found 1 validation warning(s):
  1. ⚠️ [over_allocation] Bob Kumar is over-allocated in week 2025-W07: 120%
```

### Step 5: Visual Verification

Check the Initiatives View:

1. **Platform Migration (iniA):**
   - Weeks 2-9: Should show "120 SP (15/wk)" 
   - Alice at 60% allocation (15 SP/week instead of 25)
   - Hover: "Alice Chen: 15 SP/week (60% of 25)"

2. **Mobile App v2 (iniB):**
   - Weeks 2-9: Should show "200 SP (25/wk)"
   - Alice at 40% (10 SP/week) + Carol at 100% (25 SP/week) = 35 SP/week total
   - Weeks 10-13: Should show "100 SP (25/wk)"
   - Just Alice at 100% (25 SP/week)

3. **API Refactor (iniC):**
   - Weeks 7-12: Should show "60 SP (10/wk)"
   - Bob at 50% allocation (10 SP/week instead of 20)
   - Hover: "Bob Kumar: 10 SP/week (50% of 20)"

### Step 6: Test Over-Allocation Warning

Edit `data/staffing-plan.yaml` and uncomment lines 75-79:
```yaml
  # Example 6: Over-allocation (will trigger warning)
  - initiative_id: iniA
    engineer_id: e2
    start_week: "2025-W07"
    duration_weeks: 3
    allocation_pct: 0.7    # Bob now at 120% (50% + 70%)
```

Restart app and verify warning appears.

### Step 7: Restore Original Data
```bash
mv data/staffing-plan.yaml.backup data/staffing-plan.yaml
```

## Manual Test Scenarios

### Test 1: Simple Fractional Allocation
```yaml
# 50% allocation
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 4
  allocation_pct: 0.5
```

**Expected:**
- Display: "50 SP (12/wk)" or "50 SP (13/wk)" (25 * 0.5 = 12.5, rounds to 12 or 13)
- Tooltip: "Alice Chen: 12 SP/week (50% of 25)"

### Test 2: Split Allocation (70/30)
```yaml
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 5
  allocation_pct: 0.7

- initiative_id: iniB
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 5
  allocation_pct: 0.3
```

**Expected:**
- iniA: "88 SP (18/wk)" (25 * 0.7 = 17.5 → rounds to 18)
- iniB: "38 SP (8/wk)" (25 * 0.3 = 7.5 → rounds to 8)
- Tooltips show allocation percentages

### Test 3: Over-Allocation (110%)
```yaml
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 3
  allocation_pct: 0.6

- initiative_id: iniB
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 3
  allocation_pct: 0.5
```

**Expected:**
- Console warning: "Alice Chen is over-allocated in week 2025-W02: 110%"
- Display still shows values (warning only, doesn't block)

### Test 4: Backward Compatibility (Omit allocation_pct)
```yaml
- initiative_id: iniA
  engineer_id: e1
  start_week: "2025-W02"
  duration_weeks: 4
  # no allocation_pct - should default to 1.0
```

**Expected:**
- Display: "100 SP (25/wk)"
- Tooltip: "Alice Chen: 25 SP/week" (no percentage shown for 100%)

## Edge Cases to Test

### Edge 1: Zero Allocation
```yaml
allocation_pct: 0.0
```
**Expected:** Validation passes, displays "0 SP"

### Edge 2: Very Small Allocation
```yaml
allocation_pct: 0.05  # 5%
```
**Expected:** Displays "1 SP/wk" (25 * 0.05 = 1.25 → rounds to 1)

### Edge 3: Invalid Range
```yaml
allocation_pct: 1.5  # >100%
```
**Expected:** Error on startup with validation message

### Edge 4: Negative Value
```yaml
allocation_pct: -0.5
```
**Expected:** Error on startup with validation message

## Verification Checklist

- [ ] Console shows successful data load
- [ ] Validation warnings appear for over-allocation
- [ ] Cell displays show rounded SP values
- [ ] Tooltips show allocation percentages correctly
- [ ] Multiple allocations to same engineer aggregate properly
- [ ] Initiative capacity totals account for fractional allocations
- [ ] Backward compatibility: omitting allocation_pct works as 100%
- [ ] Invalid values trigger validation errors

## Success Criteria

✅ All calculations use fractional values internally
✅ Display shows rounded values
✅ Tooltips show allocation breakdown
✅ Over-allocation triggers warnings (not errors)
✅ Backward compatible with existing data
✅ No TypeScript errors
✅ No Go compilation errors

## If Issues Found

1. Check console for error messages
2. Verify YAML syntax is correct
3. Check that `allocation_pct` is between 0.0 and 1.0
4. Ensure engineer and initiative IDs are valid
5. Verify week format is correct (YYYY-Www)

## Rollback

If you need to revert the feature:
```bash
git log --oneline
git revert <commit-hash>
```

Or restore from backup:
```bash
cp data/staffing-plan.yaml.backup data/staffing-plan.yaml
```
