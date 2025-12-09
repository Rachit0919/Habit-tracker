# 📊 Progress Charts

*Visual insights into your habits*

---

## 📈 Time Tracking Trends (Last 7 Days)
```dataviewjs
// Gather data for last 7 days
const days = [];
const totals = {};
const categories = {};

// Generate last 7 days
for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    days.push(dateStr);
    totals[dateStr] = 0;
}

// Get all time activities
const activities = dv.pages('"Activities"').where(p => p.type === "time");

// Parse time entries from all activities
for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    const category = activity.category || "general";
    
    if (!categories[category]) {
        categories[category] = {};
        days.forEach(d => categories[category][d] = 0);
    }
    
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
            
            if (dateMatch && durationMatch) {
                const date = dateMatch[1];
                const duration = parseInt(durationMatch[1]);
                
                if (totals[date] !== undefined) {
                    totals[date] += duration;
                    if (categories[category][date] !== undefined) {
                        categories[category][date] += duration;
                    }
                }
            }
        }
    }
}

// Create chart data
const chartData = days.map(d => totals[d]);
const labels = days.map(d => {
    const date = new Date(d);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
});

// Create simple text-based chart
dv.header(3, "Daily Total Minutes");
dv.paragraph("```");
for (let i = 0; i < labels.length; i++) {
    const barLength = Math.floor(chartData[i] / 10);
    const bar = "█".repeat(barLength);
    dv.paragraph(`${labels[i]}: ${bar} ${chartData[i]} min`);
}
dv.paragraph("```");
```

---

## 🎯 Category Distribution (This Week)
```dataviewjs
// Calculate category totals for this week
const today = new Date();
const sevenDaysAgo = new Date(today);
sevenDaysAgo.setDate(today.getDate() - 7);
const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

const activities = dv.pages('"Activities"').where(p => p.type === "time");
const categoryTotals = {};

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    const cat = activity.category || "uncategorized";
    
    if (!categoryTotals[cat]) {
        categoryTotals[cat] = 0;
    }
    
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
            
            if (dateMatch && durationMatch && dateMatch[1] >= sevenDaysAgoStr) {
                categoryTotals[cat] += parseInt(durationMatch[1]);
            }
        }
    }
}

// Calculate total
const total = Object.values(categoryTotals).reduce((sum, val) => sum + val, 0);

// Create visual breakdown
dv.header(3, "Time by Category");
dv.paragraph("```");
for (let [cat, time] of Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])) {
    if (time > 0) {
        const percent = Math.round((time / total) * 100);
        const barLength = Math.floor(percent / 2);
        const bar = "█".repeat(barLength);
        dv.paragraph(`${cat}: ${bar} ${time} min (${percent}%)`);
    }
}
dv.paragraph("```");
```

---

## 🔥 Streak Visualization
```dataviewjs
const activities = dv.pages('"Activities"');
const rows = [];

for (let activity of activities) {
    const name = activity.name || activity.file.name;
    const current = activity.current_streak || 0;
    const highest = activity.highest_streak || 0;
    
    if (current > 0 || highest > 0) {
        const currentBar = "🔥".repeat(Math.min(current, 10));
        const highestBar = "⭐".repeat(Math.min(highest, 10));
        
        rows.push([
            name,
            `${currentBar} ${current} days`,
            `${highestBar} ${highest} days`
        ]);
    }
}

if (rows.length > 0) {
    dv.table(["Activity", "Current Streak", "Best Streak"], rows);
} else {
    dv.paragraph("*Start tracking to build streaks!*");
}
```

---

## 📅 Consistency Score
```dataviewjs
// Calculate how many days out of last 7 you tracked anything
const today = new Date();
const sevenDaysAgo = new Date(today);
sevenDaysAgo.setDate(today.getDate() - 7);
const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

const activeDays = new Set();
const activities = dv.pages('"Activities"');

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    
    for (let line of lines) {
        if ((line.includes('Duration:') || line.includes('Done')) && line.includes('Date:')) {
            const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
            if (dateMatch && dateMatch[1] >= sevenDaysAgoStr) {
                activeDays.add(dateMatch[1]);
            }
        }
    }
}

const daysActive = activeDays.size;
const consistency = Math.round((daysActive / 7) * 100);

// Visual consistency bar
const barLength = Math.floor(consistency / 5);
const bar = "█".repeat(barLength) + "░".repeat(20 - barLength);

dv.header(2, `Consistency: ${consistency}%`);
dv.paragraph(`${bar}`);
dv.paragraph(`**${daysActive} out of 7 days active**`);

if (consistency >= 85) {
    dv.paragraph("🌟 **AMAZING!** You're crushing it!");
} else if (consistency >= 70) {
    dv.paragraph("💪 **Great work!** Keep it up!");
} else if (consistency >= 50) {
    dv.paragraph("👍 **Good progress!** Let's aim higher!");
} else {
    dv.paragraph("🚀 **Let's boost that consistency!**");
}
```

---

## 🔗 Quick Links

- [[Dashboards/Today|📊 Today's Dashboard]]
- [[Dashboards/Weekly Summary|📅 Weekly Summary]]
- [[Dashboards/Monthly Summary|📆 Monthly Summary]]

---