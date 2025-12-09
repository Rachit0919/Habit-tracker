# 🏆 Achievements & Milestones

*Celebrate your progress!*

---

## 🎯 Current Achievements
```dataviewjs
const activities = dv.pages('"Activities"');
const achievements = [];

for (let activity of activities) {
    const name = activity.name || activity.file.name;
    const emoji = activity.emoji || "⭐";
    const current = activity.current_streak || 0;
    const highest = activity.highest_streak || 0;
    
    // Achievement: First week
    if (current >= 7) {
        achievements.push({
            icon: "🔥",
            title: "Week Warrior",
            desc: `${name}: 7-day streak!`,
            level: "bronze"
        });
    }
    
    // Achievement: Two weeks
    if (current >= 14) {
        achievements.push({
            icon: "💪",
            title: "Fortnight Fighter",
            desc: `${name}: 14-day streak!`,
            level: "silver"
        });
    }
    
    // Achievement: Month
    if (current >= 30) {
        achievements.push({
            icon: "🌟",
            title: "Monthly Master",
            desc: `${name}: 30-day streak!`,
            level: "gold"
        });
    }
    
    // Achievement: Consistent
    if (highest >= 10) {
        achievements.push({
            icon: "⭐",
            title: "Consistency King",
            desc: `${name}: Best streak ${highest} days`,
            level: "platinum"
        });
    }
}

if (achievements.length === 0) {
    dv.paragraph("🚀 **Start tracking to unlock achievements!**");
} else {
    for (let ach of achievements) {
        const levelColors = {
            bronze: "🟤",
            silver: "⚪",
            gold: "🟡",
            platinum: "💎"
        };
        
        dv.paragraph(`### ${ach.icon} ${ach.title} ${levelColors[ach.level]}`);
        dv.paragraph(`*${ach.desc}*`);
        dv.paragraph("---");
    }
}
```

---

## 📊 Total Statistics
```dataviewjs
const activities = dv.pages('"Activities"');

let totalTime = 0;
let totalSessions = 0;
let longestStreak = 0;
let activeActivities = 0;

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    
    let hasTracking = false;
    
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const match = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
            if (match) {
                totalTime += parseInt(match[1]);
                totalSessions++;
                hasTracking = true;
            }
        }
        if (line.includes('✅ Done') || line.includes('❌ Missed')) {
            totalSessions++;
            hasTracking = true;
        }
    }
    
    if (hasTracking) activeActivities++;
    
    const highest = activity.highest_streak || 0;
    if (highest > longestStreak) longestStreak = highest;
}

const hours = (totalTime / 60).toFixed(1);

dv.header(3, "Your Journey So Far");

const stats = [
    ["⏱️ Total Time Tracked", `${totalTime} minutes (${hours} hours)`],
    ["📝 Total Sessions", `${totalSessions} sessions`],
    ["🔥 Longest Streak", `${longestStreak} days`],
    ["🎯 Active Activities", `${activeActivities} activities`]
];

dv.table(["Stat", "Value"], stats);
```

---

## 🎖️ Badges Earned
```dataviewjs
const activities = dv.pages('"Activities"');
const badges = [];

let totalTime = 0;
let totalDays = new Set();

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
            if (dateMatch && durationMatch) {
                totalTime += parseInt(durationMatch[1]);
                totalDays.add(dateMatch[1]);
            }
        }
        if ((line.includes('✅ Done') || line.includes('❌ Missed')) && line.includes('Date:')) {
            const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
            if (dateMatch) totalDays.add(dateMatch[1]);
        }
    }
}

// Badge: First hour
if (totalTime >= 60) badges.push("⏰ First Hour");

// Badge: 10 hours
if (totalTime >= 600) badges.push("🕐 10 Hours Club");

// Badge: 50 hours
if (totalTime >= 3000) badges.push("⏳ 50 Hours Master");

// Badge: 7 active days
if (totalDays.size >= 7) badges.push("📅 Week Tracker");

// Badge: 30 active days
if (totalDays.size >= 30) badges.push("📆 Monthly Tracker");

// Badge: 100 days
if (totalDays.size >= 100) badges.push("💯 Century Club");

if (badges.length > 0) {
    dv.header(3, "Badges Collected");
    dv.paragraph(badges.join(" | "));
} else {
    dv.paragraph("*Keep tracking to earn badges!*");
}
```

---

## 🎯 Next Milestones
```dataviewjs
const activities = dv.pages('"Activities"');

let totalTime = 0;
let maxStreak = 0;
let totalDays = new Set();

for (let activity of activities) {
    const content = await dv.io.load(activity.file.path);
    const lines = content.split('\n');
    
    for (let line of lines) {
        if (line.includes('Duration:') && line.includes('Date:')) {
            const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
            const durationMatch = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
            if (dateMatch && durationMatch) {
                totalTime += parseInt(durationMatch[1]);
                totalDays.add(dateMatch[1]);
            }
        }
    }
    
    const streak = activity.current_streak || 0;
    if (streak > maxStreak) maxStreak = streak;
}

const milestones = [];

// Time milestones
const nextTimeGoals = [60, 300, 600, 1200, 3000, 6000];
for (let goal of nextTimeGoals) {
    if (totalTime < goal) {
        const remaining = goal - totalTime;
        const hours = (goal / 60).toFixed(0);
        milestones.push(`⏱️ **${hours} Hours** - ${remaining} minutes to go!`);
        break;
    }
}

// Streak milestones
const nextStreakGoals = [7, 14, 30, 60, 100];
for (let goal of nextStreakGoals) {
    if (maxStreak < goal) {
        const remaining = goal - maxStreak;
        milestones.push(`🔥 **${goal}-Day Streak** - ${remaining} days to go!`);
        break;
    }
}

// Days tracked milestones
const nextDayGoals = [7, 30, 60, 100, 365];
for (let goal of nextDayGoals) {
    if (totalDays.size < goal) {
        const remaining = goal - totalDays.size;
        milestones.push(`📅 **${goal} Days Tracked** - ${remaining} more days!`);
        break;
    }
}

dv.header(3, "Upcoming Milestones");
for (let milestone of milestones) {
    dv.paragraph(milestone);
}
```

---

## 🔗 Navigation

- [[Dashboards/Today|📊 Today]]
- [[Dashboards/Live Charts|📈 Live Charts]]
- [[Dashboards/Weekly Summary|📅 Weekly]]