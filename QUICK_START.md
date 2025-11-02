# Quick Start - Engineer Initiative View

## 🚀 App is Running!

**URL**: http://localhost:34115

---

## How to Access the New View

1. Open the app (should already be running)
2. You'll see **3 tabs** at the top:
   - Engineers Schedule
   - Initiatives Timeline
   - **Engineer Initiatives** ← Click this one!

---

## What You'll See

### Engineer Cards
Each engineer gets a card showing:
- **Name** and **capacity** (e.g., "Senior · 25 SP/wk")
- **Initiative bars** for each assignment

### Initiative Bars

Each bar shows which portion of the initiative the engineer works on:

**Full Coverage** (works entire initiative):
```
┌─────────────────────────────────────┐
│ ████████████████████████████████ │  API Refactor
└─────────────────────────────────────┘
Solid fill = works all weeks
```

**Partial Coverage** (works part of initiative):
```
┌─────────────────────────────────────┐
│ ████████████████████░░░░░░░░░░░░░░│  Mobile App (30%)
└─────────────────────────────────────┘
Filled = working weeks
Unfilled (gray) = not working
```

**Stacked** (multiple initiatives same time):
```
┌─────────────────────────────────────┐
│ ████████████████████████████████ │  Platform (50%)
└─────────────────────────────────────┘
┌─────────────────────────────────────┐
│ ████████████████████████████████ │  API (50%)
└─────────────────────────────────────┘
Stacked vertically
```

---

## Interactive Features

### 👥 Filter Engineers
- Click **"Engineers (X of Y selected)"** dropdown
- Check/uncheck engineers to show/hide
- Use **"Select All"** or **"Clear All"** buttons

### 📊 Hover for Details
Hover over any bar to see:
- **Initiative timeline** (full start → end)
- **Assignment timeline** (engineer's portion)
- **Capacity** (SP/week, total SP, allocation %)
- **Position** (offset from start/end)

---

## Reading the Visualization

### Bar Components

**Border (2px solid)**
- Shows full initiative timeline
- Color matches initiative

**Filled Portion**
- Shows weeks engineer works
- Same color as border
- **Soft inner edges** (4px rounded)

**Unfilled Portion**
- Light gray background
- Shows weeks engineer doesn't work

**Text Overlay**
- Initiative name (left)
- Timeline info (middle): "8 of 12 weeks"
- Allocation % (right, if < 100%): "50%"
- Total SP (right): "160 SP"

---

## Example Engineers to Check

### Bob Kumar
Look for:
- **API Refactor** - Fully filled (works all 8 weeks)
- **User Onboarding** - 91% filled (works 10 of 11 weeks)
- **ML Recommendations** - 67% filled (works 8 of 12 weeks)

### Alice Chen
Look for:
- **Platform Migration** + **API Refactor** - Both stacked at 50%
- **Mobile App v2** - Last 33% filled (works end portion)
- **Analytics Dashboard** - Partial middle portion

---

## Understanding Offsets

**Offset from Start**: Weeks before engineer joins
```
┌─────────────────────────────────────┐
│ ░░░░░░░░████████████████████████ │
└─────────────────────────────────────┘
  ↑       ↑
  Gap     Engineer starts here
```

**Offset from End**: Weeks after engineer leaves
```
┌─────────────────────────────────────┐
│ ████████████████████████░░░░░░░░░░│
└─────────────────────────────────────┘
                        ↑           ↑
                        Engineer    Initiative
                        ends        continues
```

**No Offset** (Full Coverage):
```
┌─────────────────────────────────────┐
│ ████████████████████████████████ │
└─────────────────────────────────────┘
Engineer works entire initiative
```

---

## Tips

### 💡 Visual Interpretation

**Solid fill** = Engineer works that entire initiative  
**Partial fill from start** = Engineer starts at beginning, leaves early  
**Partial fill at end** = Someone else starts, engineer finishes  
**Partial fill in middle** = Engineer joins late, leaves early  

### 💡 Reading Tooltips

Tooltip shows:
```
Initiative: 2025-W07 → 2025-W14 (8 weeks)
Assignment: 2025-W07 → 2025-W14 (8 weeks)
↓
Full coverage (0 offset from both ends)
```

```
Initiative: 2025-W04 → 2025-W15 (12 weeks)
Assignment: 2025-W12 → 2025-W15 (4 weeks)
↓
End portion (8 weeks offset from start)
```

### 💡 Filtering Strategy

**To compare engineers on same initiative:**
1. Select only those engineers
2. Scroll to see their bars
3. Compare filled portions

**To see one engineer's full schedule:**
1. Clear all
2. Select just that engineer
3. View all their initiatives

---

## Comparing to Other Views

### Engineers Schedule (Tab 1)
- **Grid view** with weeks as columns
- Cells show which initiative(s) per week
- Good for: Weekly allocation overview

### Initiatives Timeline (Tab 2)
- **Initiative-centric** rows
- Shows which engineers on each initiative
- Good for: Initiative staffing overview

### Engineer Initiatives (Tab 3) ← NEW!
- **Engineer-centric** cards
- Shows portions of initiatives
- **Good for: Understanding engineer's partial allocations**

---

## Data Source

All data comes from: `data/staffing-plan.yaml`

The backend pre-calculates:
- Initiative full timeline (from planned_start/planned_end)
- Assignment timeline (from start_week/duration_weeks)
- Offsets (weeks between them)
- Capacity values (SP/week * allocation * duration)

The frontend just renders this pre-calculated data!

---

## Troubleshooting

**Q: I don't see any bars**  
A: Check engineer filter - make sure some engineers are selected

**Q: Bar looks wrong**  
A: Hover for tooltip to see exact timeline calculations

**Q: Can't find an engineer**  
A: Open engineer filter dropdown and check if they're selected

**Q: Want to see everyone**  
A: Click "Select All" in engineer filter

**Q: App not loading**  
A: Check if app is running at http://localhost:34115

---

## Keyboard Shortcuts

(Not implemented yet, but could add:)
- `1` - Engineers Schedule tab
- `2` - Initiatives Timeline tab
- `3` - Engineer Initiatives tab
- `F` - Toggle filter dropdown
- `A` - Select all engineers
- `C` - Clear all engineers

---

## Next Actions

✅ **Explore the view** - Click around, hover on bars  
✅ **Try filtering** - Show/hide different engineers  
✅ **Compare allocations** - See who works which portions  
✅ **Check edge cases** - Find partial allocations  

**Have fun exploring the visualization! 🎨**
