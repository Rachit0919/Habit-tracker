---
id: 20251208001254
name: "Piano Practice"
type: "time"
category: "general"
created: "2025-12-08"
active_timer: false
current_start: ""
total_today: 0
last_tracked_date: "2025-12-08"
current_streak: 2
highest_streak: 2
goal_daily: 60
goal_weekly: 300
goal_monthly: 1200
recurring_enabled: 0
recurring_type: "none"
recurring_days: "[]"
recurring_time: ""
---




# Piano Practice

📊 [[Dashboards/Today|← Back to Dashboard]]

## 🎯 Quick Actions
```meta-bind-button
label: ▶️ Start Timer
hidden: false
class: ""
tooltip: ""
id: ""
style: primary
actions:
  - type: command
    command: templater-obsidian:insert-Templates/Start Timer.md
```
```meta-bind-button
label: ⏹️ Stop Timer
hidden: false
class: ""
tooltip: ""
id: ""
style: destructive
actions:
  - type: command
    command: templater-obsidian:insert-Templates/Stop Timer.md
```

**Or use keyboard shortcuts:**
- **Start Timer:** `Ctrl+P` → Type "start timer" → Enter
- **Stop Timer:** `Ctrl+P` → Type "stop timer" → Enter

## 🔥 Streaks




**Current Streak:** `= this.current_streak` days  
**Highest Streak:** `= this.highest_streak` days  
**Last Tracked:** `= this.last_tracked_date`

---

## 🎯 Goals & Progress

**Daily Goal:** `= this.goal_daily` minutes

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

const goal = dv.current().goal_daily || 60;
const percent = Math.round((todayTotal / goal) * 100);
const filled = Math.min(Math.round(percent / 10), 10);
const empty = 10 - filled;
const bar = "█".repeat(filled) + "░".repeat(empty);

dv.paragraph(`Today's Progress: ${todayTotal} / ${goal} minutes (${percent}%)`);
dv.paragraph(`Progress: ${bar} ${percent}%`);

if (percent >= 100) {
    dv.paragraph("🎉 Goal achieved! Great work!");
} else if (percent >= 75) {
    dv.paragraph("💪 Almost there! Keep going!");
} else if (percent >= 50) {
    dv.paragraph("👍 Halfway done! You got this!");
} else {
    dv.paragraph("🚀 Let's do this! Start tracking!");
}
```

---

**Weekly Progress:**
```dataviewjs
const today = new Date();
const sevenDaysAgo = new Date(today);
sevenDaysAgo.setDate(today.getDate() - 7);
const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];
const content = await dv.io.load(dv.current().file.path);
const lines = content.split('\n');
let weekTotal = 0;
for (let line of lines) {
    if (line.includes('Duration:') && line.includes('Date:')) {
        const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
        const durationMatch = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
        if (dateMatch && durationMatch && dateMatch[1] >= sevenDaysAgoStr) {
            weekTotal += parseInt(durationMatch[1]);
        }
    }
}
const goalWeekly = dv.current().goal_weekly || 300;
const percentWeek = Math.round((weekTotal / goalWeekly) * 100);
dv.paragraph(`Weekly Goal: ${goalWeekly} min | Progress: ${weekTotal} min (${percentWeek}%)`);
```

---

**Monthly Progress:**
```dataviewjs
const today = new Date();
const thirtyDaysAgo = new Date(today);
thirtyDaysAgo.setDate(today.getDate() - 30);
const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];
const content = await dv.io.load(dv.current().file.path);
const lines = content.split('\n');
let monthTotal = 0;
for (let line of lines) {
    if (line.includes('Duration:') && line.includes('Date:')) {
        const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
        const durationMatch = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
        if (dateMatch && durationMatch && dateMatch[1] >= thirtyDaysAgoStr) {
            monthTotal += parseInt(durationMatch[1]);
        }
    }
}
const goalMonthly = dv.current().goal_monthly || 1200;
const percentMonth = Math.round((monthTotal / goalMonthly) * 100);
dv.paragraph(`Monthly Goal: ${goalMonthly} min | Progress: ${monthTotal} min (${percentMonth}%)`);
```

---

## Time Entries


✅ **23:14:57 → 23:15:13** | Duration: **0 min** | Date: 2025-12-08

⏱️ **Started:** 23:14:57

✅ **23:12:19 → 23:12:25** | Duration: **0 min** | Date: 2025-12-08

⏱️ **Started:** 23:12:19

✅ **23:08:07 → 23:11:24** | Duration: **3 min** | Date: 2025-12-08

⏱️ **Started:** 23:08:07

✅ **00:13:50 → 00:15:19** | Duration: **1 min** | Date: 2025-12-07 | Note: testing

⏱️ **Started:** 00:13:50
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