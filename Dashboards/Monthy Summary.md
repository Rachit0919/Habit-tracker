# 📆 Monthly Summary

*Last 30 Days* | Updated: `= date(now)`

---

## 📊 Activity Totals (Last 30 Days)
```dataviewjs
// Get date 30 days ago
const today = new Date();
const thirtyDaysAgo = new Date(today);
thirtyDaysAgo.setDate(today.getDate() - 30);
const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

const activities = dv.pages('"Activities"').where(p => p.type === "time");
const rows = [];

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    
    let monthTotal = 0;
    let daysTracked = new Set();
    
    // Parse all entries from last 30 days
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date: (\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration: \*\*(\d+) min\*\*/);
            
            if (dateMatch && durationMatch) {
                const entryDate = dateMatch[1];
                const duration = parseInt(durationMatch[1]);
                
                // Check if entry is within last 30 days
                if (entryDate >= thirtyDaysAgoStr) {
                    monthTotal += duration;
                    daysTracked.add(entryDate);
                }
            }
        }
    }
    
    const file = dv.page(activity.file.path);
    rows.push([
        file.file.link,
        file.category || "general",
        `${monthTotal} min`,
        `${(monthTotal / 60).toFixed(1)} hrs`,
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

## 📈 Monthly Total
```dataviewjs
const today = new Date();
const thirtyDaysAgo = new Date(today);
thirtyDaysAgo.setDate(today.getDate() - 30);
const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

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
            
            if (dateMatch && durationMatch && dateMatch[1] >= thirtyDaysAgoStr) {
                totalMinutes += parseInt(durationMatch[1]);
                totalDays.add(dateMatch[1]);
            }
        }
    }
}

const hours = (totalMinutes / 60).toFixed(1);
const avgPerDay = totalDays.size > 0 ? (totalMinutes / totalDays.size).toFixed(0) : 0;

dv.header(2, `🎯 Total: ${totalMinutes} minutes (${hours} hours)`);
dv.paragraph(`📊 Active Days: ${totalDays.size} out of 30`);
dv.paragraph(`⭐ Average: ${avgPerDay} min/day`);
```

---

## 📊 Category Breakdown (Last 30 Days)
```dataviewjs
const today = new Date();
const thirtyDaysAgo = new Date(today);
thirtyDaysAgo.setDate(today.getDate() - 30);
const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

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
            
            if (dateMatch && durationMatch && dateMatch[1] >= thirtyDaysAgoStr) {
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
    dv.paragraph("*No activity in the last 30 days.*");
} else {
    dv.table(["Category", "Time", "Hours", "% of Total"], rows);
}
```

---

## 🔥 Top Performers This Month
```dataview
TABLE WITHOUT ID
  file.link as "Activity",
  current_streak + " days 🔥" as "Current Streak",
  highest_streak + " days 🏆" as "Best Ever"
FROM "Activities"
WHERE type = "time"
SORT current_streak DESC
LIMIT 5
```

---

## 📈 Monthly Insights
```dataviewjs
const today = new Date();
const thirtyDaysAgo = new Date(today);
thirtyDaysAgo.setDate(today.getDate() - 30);
const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

const activities = dv.pages('"Activities"').where(p => p.type === "time");
let totalMinutes = 0;
let activeDays = new Set();

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date: (\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration: \*\*(\d+) min\*\*/);
            
            if (dateMatch && durationMatch && dateMatch[1] >= thirtyDaysAgoStr) {
                totalMinutes += parseInt(durationMatch[1]);
                activeDays.add(dateMatch[1]);
            }
        }
    }
}

const hours = (totalMinutes / 60).toFixed(1);
const consistency = ((activeDays.size / 30) * 100).toFixed(0);

dv.paragraph(`**🎯 Total Time Tracked:** ${hours} hours over ${activeDays.size} days`);
dv.paragraph(`**📊 Consistency Score:** ${consistency}% (${activeDays.size}/30 days active)`);

if (activeDays.size >= 20) {
    dv.paragraph(`**🌟 Amazing! You've been active ${activeDays.size} days this month!**`);
} else if (activeDays.size >= 10) {
    dv.paragraph(`**💪 Good work! Keep building that consistency!**`);
} else {
    dv.paragraph(`**🚀 Let's aim for more active days next month!**`);
}
```

---

## 🚀 Quick Links

- [[Dashboards/Today|📊 Today's Dashboard]]
- [[Dashboards/Weekly Summary|📅 Weekly Summary]]
- [[Activities/|📂 All Activities]]

---

## 💡 Progress Notes

This shows your complete activity over the last 30 days. Use this to track long-term trends and set monthly goals!