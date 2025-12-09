# 📊 Live Charts

*Real-time visualizations from your tracking data*

---

## 📈 Last 7 Days - Time Tracked
```dataviewjs
// Gather real data for last 7 days
const days = [];
const data = [];

for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    days.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
    
    // Calculate total for this day
    let dayTotal = 0;
    const activities = dv.pages('"Activities"').where(p => p.type === "time");
    
    for (let activity of activities) {
        const content = await dv.io.load(activity.file.path);
        const lines = content.split('\n');
        
        for (let line of lines) {
            if (line.includes('Duration:') && line.includes(`Date: ${dateStr}`)) {
                const match = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
                if (match) dayTotal += parseInt(match[1]);
            }
        }
    }
    data.push(dayTotal);
}

// Create chart code
const chartCode = `\`\`\`chart
type: line
labels: [${days.join(', ')}]
series:
  - title: Minutes Tracked
    data: [${data.join(', ')}]
tension: 0.3
width: 100%
labelColors: true
fill: true
beginAtZero: true
\`\`\``;

dv.paragraph(chartCode);
```

---

## 🥧 Category Distribution - This Week
```dataviewjs
// Calculate real category data
const today = new Date();
const sevenDaysAgo = new Date(today);
sevenDaysAgo.setDate(today.getDate() - 7);
const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

const categoryData = {};
const activities = dv.pages('"Activities"').where(p => p.type === "time");

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    const cat = activity.category || "Other";
    
    if (!categoryData[cat]) categoryData[cat] = 0;
    
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
            
            if (dateMatch && durationMatch && dateMatch[1] >= sevenDaysAgoStr) {
                categoryData[cat] += parseInt(durationMatch[1]);
            }
        }
    }
}

// Filter out zero categories
const labels = [];
const data = [];
for (let [cat, total] of Object.entries(categoryData)) {
    if (total > 0) {
        labels.push(cat);
        data.push(total);
    }
}

if (labels.length > 0) {
    const chartCode = `\`\`\`chart
type: pie
labels: [${labels.join(', ')}]
series:
  - title: Time Distribution
    data: [${data.join(', ')}]
width: 70%
labelColors: true
\`\`\``;
    
    dv.paragraph(chartCode);
} else {
    dv.paragraph("*No data yet - start tracking!*");
}
```

---

## 📊 Streak Progress Bars
```dataviewjs
const activities = dv.pages('"Activities"');
const rows = [];

for (let activity of activities) {
    const name = activity.name || activity.file.name;
    const current = activity.current_streak || 0;
    const highest = activity.highest_streak || 0;
    
    if (current > 0 || highest > 0) {
        // Current streak bar
        const currentPercent = highest > 0 ? Math.round((current / highest) * 100) : 100;
        const currentFilled = Math.floor(currentPercent / 5);
        const currentEmpty = 20 - currentFilled;
        const currentBar = "█".repeat(currentFilled) + "░".repeat(currentEmpty);
        
        rows.push([
            name,
            `${current} days`,
            `${currentBar}`,
            `${highest} days`
        ]);
    }
}

if (rows.length > 0) {
    dv.table(
        ["Activity", "Current", "Progress to Best", "Best Ever"],
        rows
    );
} else {
    dv.paragraph("*Start tracking to see streaks!*");
}
```

---

## 🎯 Weekly Activity Matrix
```dataviewjs
// Create a 7x4 grid showing this week's activities
const today = new Date();
const activities = dv.pages('"Activities"').where(p => p.type === "time");

dv.header(3, "This Week's Activity");
dv.paragraph("```");

// Header
dv.paragraph("         Mon  Tue  Wed  Thu  Fri  Sat  Sun");

for (let activity of activities.slice(0, 5)) {
    const name = (activity.name || activity.file.name).substring(0, 8).padEnd(8);
    let row = name + " ";
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        
        const content = await dv.io.load(activity.file.path);
        const hasEntry = content.includes(`Date: ${dateStr}`);
        
        row += hasEntry ? " ✓ " : " · " + " ";
    }
    dv.paragraph(row);
}

dv.paragraph("```");
dv.paragraph("✓ = Tracked | · = Not tracked");
```

---

## 🔗 Navigation

- [[Dashboards/Today|📊 Today]]
- [[Dashboards/Visual Analytics|🎨 Static Charts]]
- [[Dashboards/Weekly Summary|📅 Weekly]]