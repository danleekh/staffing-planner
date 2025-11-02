# Tooltip UI Fix

## Issue
The tooltip overlay was being hidden by the sticky header when hovering over cells in the top rows of the table.

## Solution

Updated the tooltip positioning in `frontend/src/App.css` to:

### 1. Smart Positioning
- **Default**: Tooltip appears **above** the bar with 8px spacing
- **Top rows**: For first 2 rows, tooltip appears **below** to avoid header collision
- **Centered**: Tooltip is horizontally centered on the bar

### 2. Visual Improvements
- Added arrow indicator pointing to the bar (triangle)
- Arrow flips direction based on tooltip position
- Increased max-width to 300px for better readability
- Added drop shadow for better visibility

### 3. Z-Index Hierarchy
```
z-index: 100000 - Tooltip (absolutely highest)
z-index: 10001  - Frozen header intersection (row/col header corner)
z-index: 10000  - Frozen column cells (row headers)
z-index: 9999   - Hovered bar (elevates above other bars)
z-index: 100    - Sticky table headers (week columns)
z-index: 1      - Non-hovered bars
```

## Changes Made

### CSS Updates
```css
/* Tooltip centered above/below bar */
.tooltip {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    bottom: calc(100% + 8px);
    z-index: 10000;
    max-width: 300px;
    /* ... other styles */
}

/* Flip position for top rows */
tbody tr:nth-child(-n+2) .bar .tooltip {
    bottom: auto;
    top: calc(100% + 8px);
}

/* Arrow indicators */
.tooltip::after {
    content: '';
    position: absolute;
    border: 6px solid transparent;
    border-top-color: #111; /* Points down */
}

/* Flip arrow for bottom tooltips */
tbody tr:nth-child(-n+2) .bar .tooltip::after {
    border-top-color: transparent;
    border-bottom-color: #111; /* Points up */
}
```

### Z-Index Configuration (Critical Fix)

**Sticky Headers:**
- Increased sticky header z-index from 2 → 100
- Increased frozen header intersection from 3 → 10001
- Ensures headers stay visible when scrolling

**Frozen Column (Row Headers):**
```css
.frozen {
    z-index: 10000; /* Above hovered bars */
}

thead .frozen {
    z-index: 10001; /* Header intersection highest */
}
```
- Frozen column stays visible above all bars
- Prevents row labels from being hidden

**Bar & Tooltip:**
```css
.bar {
    z-index: 1; /* Base level for all bars */
}

.bar:hover {
    z-index: 9999; /* Elevate hovered bar above non-hovered bars */
}

.tooltip {
    z-index: 100000; /* Above everything including frozen columns */
}
```
- Hovered bar rises above adjacent bars
- Tooltip appears above all elements including frozen columns
- Prevents tooltips from being hidden by neighboring bars or headers

## Testing

1. **Hover over cells in top 2 rows**: Tooltip should appear **below**
2. **Hover over cells in other rows**: Tooltip should appear **above**
3. **Hover over adjacent bars**: Tooltip should appear above neighboring bars
4. **Check frozen column**: Row headers (left column) should stay visible above hovered bars
5. **Scroll table horizontally**: Frozen column stays pinned, bars scroll under it
6. **Scroll table vertically**: Headers stay fixed, tooltips still work
7. **Check arrow direction**: Points toward the bar correctly
8. **Verify tooltip visibility**: Appears above everything (bars, headers, frozen columns)

## Visual Example

```
Top Rows (1-2):
┌─────────────────┐
│  [Bar Content]  │
└─────────────────┘
         ▼
   ┌───────────┐
   │  Tooltip  │
   └───────────┘

Other Rows (3+):
   ┌───────────┐
   │  Tooltip  │
   └───────────┘
         ▲
┌─────────────────┐
│  [Bar Content]  │
└─────────────────┘
```

## Benefits

✅ No more tooltip cutoff by sticky headers
✅ Tooltips appear above adjacent initiative bars
✅ **Row headers (frozen column) stay visible above all bars**
✅ Smart positioning based on row location (top vs. other rows)
✅ Better visual hierarchy with directional arrows
✅ Improved readability with larger max-width (300px)
✅ Proper z-index hierarchy: Tooltip > Frozen Column > Hovered Bar > Headers > Bars
✅ Smooth hover transitions with proper stacking
✅ Table remains fully functional with scrolling and sticky elements

## Files Modified

- `frontend/src/App.css` - Tooltip positioning and z-index updates

## Status

✅ **Fixed** - Tooltips now position intelligently to avoid header collision
