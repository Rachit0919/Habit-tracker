<%*
const activityName = await tp.system.prompt("Activity name (e.g., Piano Practice):");
if (!activityName) {
    new Notice("❌ Activity name required!");
    return;
}

const categoryInput = await tp.system.prompt("Category (learning/fitness/wellness/general/hobbies/work/household/reading/writing/entertainment):", "general");
const category = categoryInput || "general";

const dailyGoalInput = await tp.system.prompt("Daily goal in minutes (default: 60):", "60");
const dailyGoal = dailyGoalInput || "60";

const weeklyGoalInput = await tp.system.prompt("Weekly goal in minutes (default: 300):", "300");
const weeklyGoal = weeklyGoalInput || "300";

const monthlyGoalInput = await tp.system.prompt("Monthly goal in minutes (default: 1200):", "1200");
const monthlyGoal = monthlyGoalInput || "1200";

// Ask about recurring schedule
const recurringInput = await tp.system.prompt("Enable recurring schedule? (yes/no, default: no):", "no");
const recurringEnabled = (recurringInput && recurringInput.toLowerCase() === "yes") ? "true" : "false";

let recurringType = "none";
let recurringDays = "[]";
let recurringTime = '""';

if (recurringEnabled === "true") {
    const typeInput = await tp.system.prompt("Recurring type (daily/weekly/monthly):", "daily");
    recurringType = typeInput || "daily";
    
    if (recurringType === "daily") {
        const daysInput = await tp.system.prompt("Which days? (1-7 for Mon-Sun, e.g., '1,2,3,4,5' for weekdays):", "1,2,3,4,5");
        recurringDays = "[" + daysInput + "]";
    } else if (recurringType === "weekly") {
        const daysInput = await tp.system.prompt("Which days? (1-7 for Mon-Sun, e.g., '1,3,5' for Mon/Wed/Fri):", "1,3,5");
        recurringDays = "[" + daysInput + "]";
    } else if (recurringType === "monthly") {
        const daysInput = await tp.system.prompt("Which dates? (1-31, e.g., '1,15' for 1st and 15th):", "1");
        recurringDays = "[" + daysInput + "]";
    }
    
    const timeInput = await tp.system.prompt("Suggested time (HH:MM, e.g., 09:00):", "09:00");
    recurringTime = '"' + (timeInput || "09:00") + '"';
}

const id = tp.date.now("YYYYMMDDHHmmss");
const created = tp.date.now("YYYY-MM-DD");

// Build content without template literals - using concatenation instead
const frontmatter = "---\n" +
"id: " + id + "\n" +
"name: " + activityName + "\n" +
"type: time\n" +
"category: " + category + "\n" +
"created: " + created + "\n" +
"active_timer: false\n" +
"current_start: \"\"\n" +
"total_today: 0\n" +
"last_tracked_date: \"\"\n" +
"current_streak: 0\n" +
"highest_streak: 0\n" +
"goal_daily: " + dailyGoal + "\n" +
"goal_weekly: " + weeklyGoal + "\n" +
"goal_monthly: " + monthlyGoal + "\n" +
"recurring_enabled: " + recurringEnabled + "\n" +
"recurring_type: " + recurringType + "\n" +
"recurring_days: " + recurringDays + "\n" +
"recurring_time: " + recurringTime + "\n" +
"---\n\n";

const header = "# " + activityName + "\n\n" +
"📊 [[Dashboards/Today|← Back to Dashboard]]\n\n";

const quickActions = "## 🎯 Quick Actions\n\n" +
"**To Start Timer:**\n" +
"1. Press Ctrl+P (or Cmd+P on Mac)\n" +
"2. Type: Templater: Open Insert Template Modal\n" +
"3. Select: Start Timer\n\n" +
"**To Stop Timer:**\n" +
"1. Press Ctrl+P (or Cmd+P on Mac)\n" +
"2. Type: Templater: Open Insert Template Modal\n" +
"3. Select: Stop Timer\n\n" +
"---\n\n";

const streaks = "## 🔥 Streaks\n\n" +
"**Current Streak:** `= this.current_streak` days  \n" +
"**Highest Streak:** `= this.highest_streak` days  \n" +
"**Last Tracked:** `= this.last_tracked_date`\n\n" +
"---\n\n";

const goalsHeader = "## 🎯 Goals & Progress\n\n" +
"**Daily Goal:** `= this.goal_daily` minutes\n\n";

const dailyProgressQuery = "```dataviewjs\n" +
"const today = new Date().toISOString().split('T')[0];\n" +
"const content = await dv.io.load(dv.current().file.path);\n" +
"const lines = content.split('\\n');\n\n" +
"let todayTotal = 0;\n\n" +
"for (let line of lines) {\n" +
"    if (line.includes('Duration:') && line.includes('Date:')) {\n" +
"        const dateMatch = line.match(/Date:\\s*(\\d{4}-\\d{2}-\\d{2})/);\n" +
"        const durationMatch = line.match(/Duration:\\s*\\*{0,2}(\\d+)\\s*min/);\n" +
"        if (dateMatch && durationMatch && dateMatch[1] === today) {\n" +
"            todayTotal += parseInt(durationMatch[1]);\n" +
"        }\n" +
"    }\n" +
"}\n\n" +
"const goal = dv.current().goal_daily || 60;\n" +
"const percent = Math.round((todayTotal / goal) * 100);\n" +
"const filled = Math.min(Math.round(percent / 10), 10);\n" +
"const empty = 10 - filled;\n" +
"const bar = \"█\".repeat(filled) + \"░\".repeat(empty);\n\n" +
"dv.paragraph(`Today's Progress: ${todayTotal} / ${goal} minutes (${percent}%)`);\n" +
"dv.paragraph(`Progress: ${bar} ${percent}%`);\n\n" +
"if (percent >= 100) {\n" +
"    dv.paragraph(\"🎉 Goal achieved! Great work!\");\n" +
"} else if (percent >= 75) {\n" +
"    dv.paragraph(\"💪 Almost there! Keep going!\");\n" +
"} else if (percent >= 50) {\n" +
"    dv.paragraph(\"👍 Halfway done! You got this!\");\n" +
"} else {\n" +
"    dv.paragraph(\"🚀 Let's do this! Start tracking!\");\n" +
"}\n" +
"```\n\n---\n\n";

const weeklyProgressQuery = "**Weekly Progress:**\n```dataviewjs\n" +
"const today = new Date();\n" +
"const sevenDaysAgo = new Date(today);\n" +
"sevenDaysAgo.setDate(today.getDate() - 7);\n" +
"const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];\n" +
"const content = await dv.io.load(dv.current().file.path);\n" +
"const lines = content.split('\\n');\n" +
"let weekTotal = 0;\n" +
"for (let line of lines) {\n" +
"    if (line.includes('Duration:') && line.includes('Date:')) {\n" +
"        const dateMatch = line.match(/Date:\\s*(\\d{4}-\\d{2}-\\d{2})/);\n" +
"        const durationMatch = line.match(/Duration:\\s*\\*{0,2}(\\d+)\\s*min/);\n" +
"        if (dateMatch && durationMatch && dateMatch[1] >= sevenDaysAgoStr) {\n" +
"            weekTotal += parseInt(durationMatch[1]);\n" +
"        }\n" +
"    }\n" +
"}\n" +
"const goalWeekly = dv.current().goal_weekly || 300;\n" +
"const percentWeek = Math.round((weekTotal / goalWeekly) * 100);\n" +
"dv.paragraph(`Weekly Goal: ${goalWeekly} min | Progress: ${weekTotal} min (${percentWeek}%)`);\n" +
"```\n\n---\n\n";

const monthlyProgressQuery = "**Monthly Progress:**\n```dataviewjs\n" +
"const today = new Date();\n" +
"const thirtyDaysAgo = new Date(today);\n" +
"thirtyDaysAgo.setDate(today.getDate() - 30);\n" +
"const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];\n" +
"const content = await dv.io.load(dv.current().file.path);\n" +
"const lines = content.split('\\n');\n" +
"let monthTotal = 0;\n" +
"for (let line of lines) {\n" +
"    if (line.includes('Duration:') && line.includes('Date:')) {\n" +
"        const dateMatch = line.match(/Date:\\s*(\\d{4}-\\d{2}-\\d{2})/);\n" +
"        const durationMatch = line.match(/Duration:\\s*\\*{0,2}(\\d+)\\s*min/);\n" +
"        if (dateMatch && durationMatch && dateMatch[1] >= thirtyDaysAgoStr) {\n" +
"            monthTotal += parseInt(durationMatch[1]);\n" +
"        }\n" +
"    }\n" +
"}\n" +
"const goalMonthly = dv.current().goal_monthly || 1200;\n" +
"const percentMonth = Math.round((monthTotal / goalMonthly) * 100);\n" +
"dv.paragraph(`Monthly Goal: ${goalMonthly} min | Progress: ${monthTotal} min (${percentMonth}%)`);\n" +
"```\n\n---\n\n";

const timeEntries = "## Time Entries\n\n" +
"<!-- Time entries will appear below -->\n\n" +
"---\n\n";

const todaySummary = "## Today's Summary\n\n```dataviewjs\n" +
"const today = new Date().toISOString().split('T')[0];\n" +
"const content = await dv.io.load(dv.current().file.path);\n" +
"const lines = content.split('\\n');\n" +
"let todayTotal = 0;\n" +
"for (let line of lines) {\n" +
"    if (line.includes('Duration:') && line.includes('Date:')) {\n" +
"        const dateMatch = line.match(/Date:\\s*(\\d{4}-\\d{2}-\\d{2})/);\n" +
"        const durationMatch = line.match(/Duration:\\s*\\*{0,2}(\\d+)\\s*min/);\n" +
"        if (dateMatch && durationMatch && dateMatch[1] === today) {\n" +
"            todayTotal += parseInt(durationMatch[1]);\n" +
"        }\n" +
"    }\n" +
"}\n" +
"const hours = (todayTotal / 60).toFixed(1);\n" +
"dv.table(['Total Time', 'Hours'], [[`${todayTotal} min`, `${hours} hrs`]]);\n" +
"```\n\n---\n\n";

const notes = "## Notes\n\nAdd any notes about this activity here...";

const content = frontmatter + header + quickActions + streaks + goalsHeader + 
               dailyProgressQuery + weeklyProgressQuery + monthlyProgressQuery + 
               timeEntries + todaySummary + notes;

const filename = "Activities/" + activityName + ".md";
try {
    await app.vault.create(filename, content);
    new Notice("✅ Created: " + activityName);
    const file = app.vault.getAbstractFileByPath(filename);
    if (file) {
        await app.workspace.getLeaf().openFile(file);
    }
} catch (error) {
    new Notice("❌ Error: " + error.message);
}
%>