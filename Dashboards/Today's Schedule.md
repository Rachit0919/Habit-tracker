# 📅 Today's Scheduled Activities

*Date: `= date(now)`*

---

## 🎯 Activities Scheduled for Today
```dataviewjs
// Get current day of week (1=Monday, 7=Sunday)
const today = new Date();
const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay(); // Convert Sunday from 0 to 7
const dateOfMonth = today.getDate();

// Get all activities with recurring schedules
const activities = dv.pages('"Activities"')
    .where(p => p.recurring_enabled === true);

const scheduled = [];
const completed = [];
const pending = [];

for (let activity of activities) {
    const recurringDays = activity.recurring_days || [];
    const recurringType = activity.recurring_type || "none";
    const recurringTime = activity.recurring_time || "";
    const lastTracked = activity.last_tracked_date || "";
    const todayStr = today.toISOString().split('T')[0];
    
    let isScheduledToday = false;
    
    // Check if scheduled for today
    if (recurringType === "daily" && recurringDays.includes(dayOfWeek)) {
        isScheduledToday = true;
    } else if (recurringType === "weekly" && recurringDays.includes(dayOfWeek)) {
        isScheduledToday = true;
    } else if (recurringType === "monthly" && recurringDays.includes(dateOfMonth)) {
        isScheduledToday = true;
    }
    
    if (isScheduledToday) {
        const isDone = lastTracked === todayStr;
        const status = isDone ? "✅ Done" : "⏳ Pending";
        const emoji = isDone ? "✅" : "⏳";
        
        scheduled.push([
            activity.file.link,
            activity.category || "general",
            recurringTime,
            status,
            emoji
        ]);
        
        if (isDone) {
            completed.push(activity);
        } else {
            pending.push(activity);
        }
    }
}

if (scheduled.length === 0) {
    dv.paragraph("*No activities scheduled for today.*");
} else {
    dv.table(
        ["Activity", "Category", "Time", "Status", ""],
        scheduled
    );
    
    dv.header(3, `Progress: ${completed.length}/${scheduled.length} completed`);
    
    const percent = scheduled.length > 0 ? Math.round((completed.length / scheduled.length) * 100) : 0;
    const filled = Math.min(Math.round(percent / 10), 10);
    const empty = 10 - filled;
    const bar = "█".repeat(filled) + "░".repeat(empty);
    
    dv.paragraph(`**${bar}** ${percent}%`);
}
```

---

## 🔔 Pending Activities
```dataviewjs
const today = new Date();
const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay();
const dateOfMonth = today.getDate();
const todayStr = today.toISOString().split('T')[0];

const activities = dv.pages('"Activities"')
    .where(p => p.recurring_enabled === true);

const pending = [];

for (let activity of activities) {
    const recurringDays = activity.recurring_days || [];
    const recurringType = activity.recurring_type || "none";
    const recurringTime = activity.recurring_time || "";
    const lastTracked = activity.last_tracked_date || "";
    
    let isScheduledToday = false;
    
    if (recurringType === "daily" && recurringDays.includes(dayOfWeek)) {
        isScheduledToday = true;
    } else if (recurringType === "weekly" && recurringDays.includes(dayOfWeek)) {
        isScheduledToday = true;
    } else if (recurringType === "monthly" && recurringDays.includes(dateOfMonth)) {
        isScheduledToday = true;
    }
    
    if (isScheduledToday && lastTracked !== todayStr) {
        pending.push([
            activity.file.link,
            activity.category || "general",
            recurringTime,
            activity.type === "time" ? "Track time" : "Mark as done"
        ]);
    }
}

if (pending.length === 0) {
    dv.paragraph("🎉 **All scheduled activities completed for today!**");
} else {
    dv.paragraph(`**You have ${pending.length} pending activities:**`);
    dv.table(
        ["Activity", "Category", "Time", "Action"],
        pending
    );
}
```

---

## 🚀 Quick Links

- [[Dashboards/Today|📊 Today's Dashboard]]
- [[Dashboards/Weekly Summary|📅 Weekly Summary]]
- [[Activities/|📂 All Activities]]

---

## 💡 Tips

- Activities show as "Done" if you tracked them today
- Checkbox activities: Mark as Done/Missed/Skipped
- Time activities: Start/Stop timer