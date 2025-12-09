# 📅 Weekly Summary

*Last 7 Days* | Updated: `= date(now)`

---

## 📊 Activity Totals (Last 7 Days)
```dataviewjs
// Get date 7 days ago
const today = new Date();
const sevenDaysAgo = new Date(today);
sevenDaysAgo.setDate(today.getDate() - 7);
const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

const activities = dv.pages('"Activities"').where(p => p.type === "time");
const rows = [];

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    
    let weekTotal = 0;
    let daysTracked = new Set();
    
    // Parse all entries from last 7 days
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date: (\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration: \*\*(\d+) min\*\*/);
            
            if (dateMatch && durationMatch) {
                const entryDate = dateMatch[1];
                const duration = parseInt(durationMatch[1]);
                
                // Check if entry is within last 7 days
                if (entryDate >= sevenDaysAgoStr) {
                    weekTotal += duration;
                    daysTracked.add(entryDate);
                }
            }
        }
    }
    
    const file = dv.page(activity.file.path);
    rows.push([
        file.file.link,
        file.category || "general",
        `${weekTotal} min`,
        `${(weekTotal / 60).toFixed(1)} hrs`,
        daysTracked.size + " days"
    ]);
}

// Sort by total time
rows.sort((a, b) => {
    const timeA = parseInt(a[2]);
    const timeB = parseInt(b[2]);
    return timeB - timeA;
});

dv.table(
    ["Activity", "Category", "Total Time", "Hours", "Days Active"],
    rows
);
```

---

## 📈 Weekly Total
```dataviewjs
const today = new Date();
const sevenDaysAgo = new Date(today);
sevenDaysAgo.setDate(today.getDate() - 7);
const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

const activities = dv.pages('"Activities"').where(p => p.type === "time");
let totalMinutes = 0;
let totalDays = new Set();

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date: (\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration: \*\*(\d+) min\*\*/);
            
            if (dateMatch && durationMatch && dateMatch[1] >= sevenDaysAgoStr) {
                totalMinutes += parseInt(durationMatch[1]);
                totalDays.add(dateMatch[1]);
            }
        }
    }
}

const hours = (totalMinutes / 60).toFixed(1);
const avgPerDay = totalDays.size > 0 ? (totalMinutes / totalDays.size).toFixed(0) : 0;

dv.header(2, `🎯 Total: ${totalMinutes} minutes (${hours} hours)`);
dv.paragraph(`📊 Active Days: ${totalDays.size} out of 7`);
dv.paragraph(`⭐ Average: ${avgPerDay} min/day`);
```

---

## 📊 Category Breakdown (Last 7 Days)
```dataviewjs
const today = new Date();
const sevenDaysAgo = new Date(today);
sevenDaysAgo.setDate(today.getDate() - 7);
const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

const activities = dv.pages('"Activities"').where(p => p.type === "time");
const byCategory = {};

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    const cat = activity.category || "uncategorized";
    
    if (!byCategory[cat]) {
        byCategory[cat] = 0;
    }
    
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date: (\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration: \*\*(\d+) min\*\*/);
            
            if (dateMatch && durationMatch && dateMatch[1] >= sevenDaysAgoStr) {
                byCategory[cat] += parseInt(durationMatch[1]);
            }
        }
    }
}

// Calculate total FIRST
const total = Object.values(byCategory).reduce((sum, val) => sum + val, 0);

// THEN create rows with percentages
const rows = Object.entries(byCategory)
    .filter(([cat, time]) => time > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, time]) => [
        cat,
        `${time} min`,
        `${(time/60).toFixed(1)} hrs`,
        total > 0 ? `${((time/total)*100).toFixed(0)}%` : "0%"
    ]);

if (rows.length === 0) {
    dv.paragraph("*No activity in the last 7 days.*");
} else {
    dv.table(["Category", "Time", "Hours", "% of Total"], rows);
}
```
## 🔥 Weekly Streak Leaders
```dataview
TABLE WITHOUT ID
  file.link as "Activity",
  current_streak + " days 🔥" as "Current Streak"
FROM "Activities"
WHERE type = "time" AND current_streak > 0
SORT current_streak DESC
LIMIT 5
```

---

## 🚀 Quick Links

- [[Dashboards/Today|📊 Today's Dashboard]]
- [[Dashboards/Monthly Summary|📆 Monthly Summary]]
- [[Activities/|📂 All Activities]]

---

## 💡 Insights

Track your progress! This week's data shows your last 7 days of activity.