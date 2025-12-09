---
id: 20251209133604
name: "Evening walk"
type: checkbox
category: general
created: 2025-12-09
active_timer: false
current_start: ""
total_today: 0
last_tracked_date: "2025-12-09"
current_streak: 1
highest_streak: 1
goal_daily: 60
goal_weekly: 300
goal_monthly: 1200
recurring_enabled: false
recurring_type: none
recurring_days: []
recurring_time: ""
emoji: "⭐"
---

# Evening walk

📊 [[Dashboards/Today|← Back to Dashboard]]

## 🎯 Quick Actions

**To Start Timer:**
1. Press Ctrl+P (or Cmd+P on Mac)
2. Type: Templater: Open Insert Template Modal
3. Select: Start Timer

**To Stop Timer:**
1. Press Ctrl+P (or Cmd+P on Mac)
2. Type: Templater: Open Insert Template Modal
3. Select: Stop Timer

---

## 🔥 Streaks

**Current Streak:** `= this.current_streak` days  
**Highest Streak:** `= this.highest_streak` days  
**Last Tracked:** `= this.last_tracked_date`

---

## 🎯 Goals & Progress

**Daily Goal:** `= this.goal_daily` minutes

## Time Entries


⬜ **Cleared** | Date: 2025-12-09

✅ **Done** | Date: 2025-12-09
<!-- Time entries will appear below -->

---

## Today's Summary

```dataviewjs
const today = new Date().toISOString().split('T')[0];
const content = await dv.io.load(dv.current().file.path);
const lines = content.split('\n');
let todayTotal = 0;
for (let line of lines) {
    if (line.includes('Duration:') && line.includes('Date:')) {
        const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
        const durationMatch = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
        if (dateMatch && durationMatch && dateMatch[1] === today) {
            todayTotal += parseInt(durationMatch[1]);
        }
    }
}
const hours = (todayTotal / 60).toFixed(1);
dv.table(['Total Time', 'Hours'], [[`${todayTotal} min`, `${hours} hrs`]]);
```

---

## Notes

Add any notes about this activity here...