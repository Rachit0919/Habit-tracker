---
id: "<% tp.date.now("YYYYMMDDHHmmss") %>"
name: "<% tp.file.title %>"
type: "checkbox"
category: "health"
created: "<% tp.date.now("YYYY-MM-DD") %>"
current_streak: 0
highest_streak: 0
last_tracked_date: ""
goal_weekly: 7
goal_monthly: 30
total_today: 0
---

# <% tp.file.title %>

📊 [[Dashboards/Today|← Back to Dashboard]]

## 🎯 Quick Actions

**To mark as done:** Press `Ctrl+P` → Templater → "Mark as Done"
**To mark as missed:** Press `Ctrl+P` → Templater → "Mark as Missed"
**To mark as skipped:** Press `Ctrl+P` → Templater → "Mark as Skipped"

---

## 🔥 Streaks

**Current Streak:** `= this.current_streak` days  
**Highest Streak:** `= this.highest_streak` days  
**Last Tracked:** `= this.last_tracked_date`

---

## 📅 Tracking History

<!-- Entries will appear below -->

---

## 🎯 Goals & Progress

**Weekly Goal:** `= this.goal_weekly` days  
**Monthly Goal:** `= this.goal_monthly` days
```dataviewjs
// Weekly progress
const today = new Date();
const sevenDaysAgo = new Date(today);
sevenDaysAgo.setDate(today.getDate() - 7);
const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

const content = await dv.io.load(dv.current().file.path);
const lines = content.split('\n');

let weekDone = 0;

for (let line of lines) {
    if (line.includes('✅ Done') && line.includes('Date:')) {
        const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
        if (dateMatch && dateMatch[1] >= sevenDaysAgoStr) {
            weekDone++;
        }
    }
}

const goalWeekly = dv.current().goal_weekly || 7;
const percentWeek = Math.round((weekDone / goalWeekly) * 100);

dv.paragraph(`**This Week:** ${weekDone} / ${goalWeekly} days (${percentWeek}%)`);
```
```dataviewjs
// Monthly progress
const today = new Date();
const thirtyDaysAgo = new Date(today);
thirtyDaysAgo.setDate(today.getDate() - 30);
const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

const content = await dv.io.load(dv.current().file.path);
const lines = content.split('\n');

let monthDone = 0;

for (let line of lines) {
    if (line.includes('✅ Done') && line.includes('Date:')) {
        const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
        if (dateMatch && dateMatch[1] >= thirtyDaysAgoStr) {
            monthDone++;
        }
    }
}

const goalMonthly = dv.current().goal_monthly || 30;
const percentMonth = Math.round((monthDone / goalMonthly) * 100);

dv.paragraph(`**This Month:** ${monthDone} / ${goalMonthly} days (${percentMonth}%)`);
```

---

## 💡 Notes

Track your daily habits here!
