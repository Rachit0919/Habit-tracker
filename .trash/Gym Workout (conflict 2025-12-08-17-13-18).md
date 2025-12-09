---
id: 20241206002
name: Gym Workout
type: time
category: fitness
created: 2024-12-06
active_timer: false
current_start: ""
total_today: 1
last_tracked_date: 2025-12-07
current_streak: 2
highest_streak: 2
goal_daily: 30
goal_weekly: 150
goal_monthly: 600
recurring_enabled: false
recurring_type: none
recurring_days: []
recurring_time: ""
---

# Gym Workout

📊 [[Dashboards/Today|← Back to Dashboard]]

## How to Use Timer:

**To Start Timer:**
1. Press `Ctrl+P` (or `Cmd+P` on Mac)
2. Type: `Templater: Open Insert Template Modal`
3. Select: `Start Timer`

**To Stop Timer:**
1. Press `Ctrl+P` (or `Cmd+P` on Mac)
2. Type: `Templater: Open Insert Template Modal`
3. Select: `Stop Timer`

---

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
// Calculate today's actual time from entries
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

// Progress bar
const filled = Math.min(Math.round(percent / 10), 10);
const empty = 10 - filled;
const bar = "█".repeat(filled) + "░".repeat(empty);

dv.paragraph(`**Today's Progress:** ${todayTotal} / ${goal} minutes (${percent}%)`);
dv.paragraph(`**Progress:** ${bar} ${percent}%`);

if (percent >= 100) {
    dv.paragraph("🎉 **Goal achieved!** Great work!");
} else if (percent >= 75) {
    dv.paragraph("💪 **Almost there!** Keep going!");
} else if (percent >= 50) {
    dv.paragraph("👍 **Halfway done!** You got this!");
} else {
    dv.paragraph("🚀 **Let's do this!** Start tracking!");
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

dv.paragraph(`**Weekly Goal:** ${goalWeekly} min | **Progress:** ${weekTotal} min (${percentWeek}%)`);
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

dv.paragraph(`**Monthly Goal:** ${goalMonthly} min | **Progress:** ${monthTotal} min (${percentMonth}%)`);
```

---

## Time Entries


✅ **17:04:22 → 17:05:39** | Duration: **1 min** | Date: 2025-12-08

⏱️ **Started:** 17:04:22

✅ **15:02:10 → 15:02:16** | Duration: **0 min** | Date: 2025-12-07

⏱️ **Started:** 15:02:10

✅ **14:47:46 → 14:47:51** | Duration: **0 min** | Date: 2025-12-07 | Note: Testing

⏱️ **Started:** 14:47:46

✅ **11:16:44 → 11:16:57** | Duration: **0 min** | Date: 2025-12-07

⏱️ **Started:** 11:16:44
✅ **00:05:02 → 00:09:53** | Duration: **5 min** | Date: 2025-12-06

✅ **00:03:35 → 00:03:50** | Duration: **0 min** | Date: 2025-12-06

<!-- Time entries will appear below -->

---

## Today's Summary
```dataviewjs
const today = new Date().toISOString().split('T')[0]; // e.g., 2025-12-07
const content = await dv.io.load(dv.current().file.path);
const lines = content.split('\n');

let todayTotal = 0;

// Parse all time entries and sum only today's
for (let line of lines) {
    if (line.includes('Duration:') && line.includes(`Date: ${today}`)) {
        const match = line.match(/Duration: \*\*(\d+) min\*\*/);
        if (match) {
            todayTotal += parseInt(match[1]);
        }
    }
}

const hours = (todayTotal / 60).toFixed(1);

dv.table(
    ["Total Time", "Hours"],
    [[`${todayTotal} min`, `${hours} hrs`]]
);
```

---

## Notes

Track your workout sessions here...