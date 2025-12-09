---
cssclasses: visual-dashboard
---

<div class="dashboard-header">
  <h1>📊 Habit tracker</h1>
  <button onclick="alert('Export feature!')">Export</button>
</div>

<div class="dashboard-grid">

<!-- LEFT COLUMN: Time Tracking -->
<div class="dashboard-card time-tracking-card">

## ⏱️ Time Tracking <span class="time-total">215 m</span>
```dataview
TABLE WITHOUT ID
  ("🔵 " + file.link) as Activity,
  (total_today + " min") as Tracked
FROM "Activities"
WHERE type = "time"
SORT total_today DESC
LIMIT 5
```

---

### 📋 Checklist <span class="count-badge">2</span>
```dataview
TABLE WITHOUT ID
  file.link as Item,
  highest_streak as Highest
FROM "Activities"
WHERE type = "checkbox"
LIMIT 5
```

</div>

<!-- MIDDLE COLUMN: Streak Calendar -->
<div class="dashboard-card streak-card">

## 🔥 Streak <span class="streak-number">4</span>

**Day** | Week | Month | Year
```dataviewjs
// Generate calendar for current month
const today = new Date();
const year = today.getFullYear();
const month = today.getMonth();
const firstDay = new Date(year, month, 1);
const daysInMonth = new Date(year, month + 1, 0).getDate();
const startDay = firstDay.getDay();

// Get tracked dates
const trackedDates = new Set();
const activities = dv.pages('"Activities"');

for (let activity of activities) {
    const lastTracked = activity.last_tracked_date;
    if (lastTracked) {
        const date = new Date(lastTracked);
        if (date.getMonth() === month && date.getFullYear() === year) {
            trackedDates.add(date.getDate());
        }
    }
}

// Build calendar HTML
let calendarHTML = '<div class="calendar-grid">';
calendarHTML += '<div class="calendar-header">S</div><div class="calendar-header">M</div><div class="calendar-header">T</div><div class="calendar-header">W</div><div class="calendar-header">T</div><div class="calendar-header">F</div><div class="calendar-header">S</div>';

// Empty cells before first day
for (let i = 0; i < startDay; i++) {
    calendarHTML += '<div class="calendar-day empty"></div>';
}

// Days of month
for (let day = 1; day <= daysInMonth; day++) {
    const isToday = day === today.getDate();
    const isTracked = trackedDates.has(day);
    const classes = ['calendar-day'];
    if (isToday) classes.push('today');
    if (isTracked) classes.push('tracked');
    
    calendarHTML += `<div class="${classes.join(' ')}">${day}</div>`;
}

calendarHTML += '</div>';
dv.paragraph(calendarHTML);
```

---

### Current Streak
**Total**

### Highest Streak
**2**

</div>

<!-- RIGHT COLUMN: Charts -->
<div class="dashboard-card charts-card">

## 📊 Average time
```dataviewjs
// Bar chart data
const data = [
    { label: 'Day', value: 40 },
    { label: 'Week', value: 100 },
    { label: 'Month', value: 60 }
];

let chartHTML = '<div class="bar-chart">';
for (let item of data) {
    chartHTML += `
        <div class="bar-container">
            <div class="bar" style="height: ${item.value}%"></div>
            <div class="bar-label">${item.label}</div>
        </div>
    `;
}
chartHTML += '</div>';
dv.paragraph(chartHTML);
```

</div>

<div class="dashboard-card pie-card">

## 🥧 Category Distribution
```dataviewjs
// Calculate category percentages
const today = new Date();
const sevenDaysAgo = new Date(today);
sevenDaysAgo.setDate(today.getDate() - 7);
const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

const activities = dv.pages('"Activities"').where(p => p.type === "time");
const categoryData = {};

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    const cat = activity.category || "other";
    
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

const total = Object.values(categoryData).reduce((sum, val) => sum + val, 0);

// Create legend
let legendHTML = '<div class="pie-legend">';

const colors = {
    general: '#8b5cf6',
    fitness: '#3b82f6',
    learning: '#10b981',
    wellness: '#f59e0b',
    other: '#ef4444'
};

for (let [cat, time] of Object.entries(categoryData).sort((a, b) => b[1] - a[1])) {
    if (time > 0) {
        const percent = Math.round((time / total) * 100);
        const color = colors[cat] || '#666';
        legendHTML += `
            <div class="legend-item">
                <div class="legend-dot" style="background: ${color}"></div>
                <span class="legend-label">${cat}</span>
                <span class="legend-value">${percent}%</span>
            </div>
        `;
    }
}

legendHTML += '</div>';
dv.paragraph(legendHTML);
```

</div>

</div>