---
id: 20241206001
name: "Study Session"
type: "time"
category: "general"
created: "2024-12-06"
active_timer: false
current_start: ""
total_today: 0
last_tracked_date: "2025-12-09"
current_streak: 3
highest_streak: 3
goal_daily: 60
goal_weekly: 300
goal_monthly: 1200
recurring_enabled: 1
recurring_type: "weekly"
recurring_days: "[1,2,3,4,5]"
recurring_time: "09:00"
emoji: "📚"
color: "blue"
---



# Study Session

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
```dataviewjs
const btn1 = dv.el("button", "▶️ Start");
btn1.onclick = tp.user.timers.startTimer(tp);
```
```dataviewjs
const btn2 = dv.el("button", "⏹️ Stop");
btn2.onclick = tp.user.timers.stopTimer(tp);
```

---
---
## **Key Changes in This Version:**

1. ✅ **Uses `addEventListener`** instead of `onclick` (more reliable)
2. ✅ **Try-catch blocks** to catch any errors
3. ✅ **No template literals** - Uses string concatenation to avoid backtick issues
4. ✅ **Console logging** - Errors will show in console for debugging
5. ✅ **Proper Dataview syntax** - Should work without errors

---

## **Test This Version:**

1. **Replace your Quick Actions section** with the code above
2. **Save the file**
3. **Keep Developer Console open** (`Ctrl+Shift+I`)
4. **Switch to Reading Mode**
5. **Click ▶️ Start Timer**

**What should happen:**
- Notification appears: "▶️ Timer started!"
- Start time appears in Time Entries
- If nothing happens, check console for errors

---

## **Tell Me:**

1. **Do the buttons appear?**
2. **When you click Start Timer, do you see a notification?**
3. **Are there any errors in the Developer Console?**
4. **Does a start time appear under Time Entries?**

If this still doesn't work, copy the **exact error** from the console and paste it here! 🔍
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


✅ **19:31:06 → 19:31:08** | Duration: **0 min** | Date: 2025-12-09

⏱️ **Started:** 19:31:06

✅ **11:51:40 → 11:51:43** | Duration: **0 min** | Date: 2025-12-09

⏱️ **Started:** 11:51:40

✅ **23:15:02 → 23:15:19** | Duration: **0 min** | Date: 2025-12-08

⏱️ **Started:** 23:15:02

✅ **00:41:01 → 00:43:43** | Duration: **3 min** | Date: 2025-12-07

⏱️ **Started:** 00:41:01

✅ **17:08:14 → 17:13:28** | Duration: **5 min** | Date: 2025-12-07

⏱️ **Started:** 17:08:14

✅ **15:07:53 → 15:08:09** | Duration: **0 min** | Date: 2025-12-07 | Note: test

⏱️ **Started:** 15:07:53

✅ **11:47:39 → 11:47:44** | Duration: **0 min** | Date: 2025-12-07

⏱️ **Started:** 11:47:39

✅ **11:36:04 → 11:36:13** | Duration: **0 min** | Date: 2025-12-07

⏱️ **Started:** 11:36:04

✅ **11:30:18 → 11:30:42** | Duration: **0 min** | Date: 2025-12-07

⏱️ **Started:** 11:30:18

✅ **11:13:36 → 11:13:52** | Duration: **0 min** | Date: 2025-12-07

⏱️ **Started:** 11:13:36
✅ **00:00:07 → 00:00:13** | Duration: **0 min** | Date: 2025-12-06

✅ **23:55:42 → 23:58:45** | Duration: **3 min** | Date: 2025-12-06

✅ **10:00:00 → 10:30:00** | Duration: **30 min** | Date: 2025-12-06

✅ **14:00:00 → 15:00:00** | Duration: **60 min** | Date: 2025-12-05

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

Add any notes about this activity here...