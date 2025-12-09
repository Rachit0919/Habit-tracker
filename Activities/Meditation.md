---
id: 20241206004
name: Meditation
type: time
category: wellness
created: 2024-12-06
active_timer: false
current_start: ""
total_today: 0
last_tracked_date: "2025-12-09"
current_streak: 1
highest_streak: 1
goal_daily: 15
goal_weekly: 90
goal_monthly: 360
recurring_enabled: false
recurring_type: none
recurring_days: []
recurring_time: ""
emoji: 🧘
color: purple
---

# Meditation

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

## Quick Actions
```button
name ▶️ Start Timer
type command
action QuickAdd: Start Timer
```
^button-start
```button
name ⏹️ Stop Timer
type command
action QuickAdd: Stop Timer
```
^button-stop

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


✅ **15:29:56 → 15:30:03** | Duration: **0 min** | Date: 2025-12-09

⏱️ **Started:** 15:29:56

✅ **15:29:45 → 15:29:46** | Duration: **0 min** | Date: 2025-12-09

⏱️ **Started:** 15:29:45

✅ **15:29:36 → 15:29:39** | Duration: **0 min** | Date: 2025-12-09

⏱️ **Started:** 15:29:36

✅ **12:49:18 → 12:49:20** | Duration: **0 min** | Date: 2025-12-09

⏱️ **Started:** 12:49:18

✅ **17:03:40 → 17:07:20** | Duration: **4 min** | Date: 2025-12-07

⏱️ **Started:** 17:03:40

✅ **11:28:45 → 11:29:12** | Duration: **0 min** | Date: 2025-12-07

⏱️ **Started:** 11:28:45

✅ **11:19:17 → 11:19:37** | Duration: **0 min** | Date: 2025-12-07

⏱️ **Started:** 11:19:17
✅ **00:05:24 → 00:06:59** | Duration: **2 min** | Date: 2025-12-06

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

Track your meditation practice here...
```

---

## 🎉 ALL 4 FILES FIXED!

Now let's test everything:

---

## Test Time! 🧪

### Step 1: Test the Timer

1. Open **Study Session.md**
2. Press **Ctrl+P** → `Templater: Open Insert Template Modal` → **Start Timer**
3. **Do you see:** "▶️ Timer started!" notification?
4. Wait **1 minute**
5. Press **Ctrl+P** → `Templater: Open Insert Template Modal` → **Stop Timer**
6. **Do you see:** "⏹️ Timer stopped! Duration: 1 minutes" notification?

### Step 2: Check the Entry

Look at the Time Entries section - you should see a NEW entry:
```
✅ **HH:MM:SS → HH:MM:SS** | Duration: **1 min** | Date: 2025-12-07