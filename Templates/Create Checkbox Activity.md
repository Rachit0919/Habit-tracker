<%*
const activityName = await tp.system.prompt("Activity name (e.g., Take Vitamins):");
if (!activityName) {
    new Notice("❌ Activity name required!");
    return;
}

const categoryInput = await tp.system.prompt("Category (health/routine/learning/fitness/wellness/general/work/hobbies):", "health");
const category = categoryInput || "health";

const weeklyGoalInput = await tp.system.prompt("Weekly goal in days (default: 7):", "7");
const weeklyGoal = weeklyGoalInput || "7";

const monthlyGoalInput = await tp.system.prompt("Monthly goal in days (default: 30):", "30");
const monthlyGoal = monthlyGoalInput || "30";

const id = tp.date.now("YYYYMMDDHHmmss");
const created = tp.date.now("YYYY-MM-DD");

const frontmatter = "---\n" +
"id: " + id + "\n" +
"name: " + activityName + "\n" +
"type: checkbox\n" +
"category: " + category + "\n" +
"created: " + created + "\n" +
"current_streak: 0\n" +
"highest_streak: 0\n" +
"last_tracked_date: \"\"\n" +
"goal_weekly: " + weeklyGoal + "\n" +
"goal_monthly: " + monthlyGoal + "\n" +
"---\n\n";

const header = "# " + activityName + "\n\n" +
"📊 [[Dashboards/Today|← Back to Dashboard]]\n\n";

const quickActions = "## 🎯 Quick Actions\n\n" +
"**To mark as done:** Press Ctrl+P → Templater → Mark as Done\n" +
"**To mark as missed:** Press Ctrl+P → Templater → Mark as Missed\n" +
"**To mark as skipped:** Press Ctrl+P → Templater → Mark as Skipped\n\n" +
"**To change/correct today's status:** Press Ctrl+P → Templater → Update Status\n\n" +
"---\n\n";

const streaks = "## 🔥 Streaks\n\n" +
"**Current Streak:** `= this.current_streak` days  \n" +
"**Highest Streak:** `= this.highest_streak` days  \n" +
"**Last Tracked:** `= this.last_tracked_date`\n\n" +
"---\n\n";

const goalsHeader = "## 🎯 Goals & Progress\n\n" +
"**Weekly Goal:** `= this.goal_weekly` days  \n" +
"**Monthly Goal:** `= this.goal_monthly` days\n\n";

const weeklyQuery = "```dataviewjs\n" +
"const today = new Date();\n" +
"const sevenDaysAgo = new Date(today);\n" +
"sevenDaysAgo.setDate(today.getDate() - 7);\n" +
"const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];\n" +
"const content = await dv.io.load(dv.current().file.path);\n" +
"const lines = content.split('\\n');\n" +
"let weekDone = 0;\n" +
"for (let line of lines) {\n" +
"    if (line.includes('✅ Done') && line.includes('Date:')) {\n" +
"        const dateMatch = line.match(/Date:\\s*(\\d{4}-\\d{2}-\\d{2})/);\n" +
"        if (dateMatch && dateMatch[1] >= sevenDaysAgoStr) {\n" +
"            weekDone++;\n" +
"        }\n" +
"    }\n" +
"}\n" +
"const goalWeekly = dv.current().goal_weekly || 7;\n" +
"const percentWeek = Math.round((weekDone / goalWeekly) * 100);\n" +
"dv.paragraph(`This Week: ${weekDone} / ${goalWeekly} days (${percentWeek}%)`);\n" +
"```\n\n";

const monthlyQuery = "```dataviewjs\n" +
"const today = new Date();\n" +
"const thirtyDaysAgo = new Date(today);\n" +
"thirtyDaysAgo.setDate(today.getDate() - 30);\n" +
"const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];\n" +
"const content = await dv.io.load(dv.current().file.path);\n" +
"const lines = content.split('\\n');\n" +
"let monthDone = 0;\n" +
"for (let line of lines) {\n" +
"    if (line.includes('✅ Done') && line.includes('Date:')) {\n" +
"        const dateMatch = line.match(/Date:\\s*(\\d{4}-\\d{2}-\\d{2})/);\n" +
"        if (dateMatch && dateMatch[1] >= thirtyDaysAgoStr) {\n" +
"            monthDone++;\n" +
"        }\n" +
"    }\n" +
"}\n" +
"const goalMonthly = dv.current().goal_monthly || 30;\n" +
"const percentMonth = Math.round((monthDone / goalMonthly) * 100);\n" +
"dv.paragraph(`This Month: ${monthDone} / ${goalMonthly} days (${percentMonth}%)`);\n" +
"```\n\n---\n\n";

const history = "## 📅 Tracking History\n\n<!-- Entries will appear below -->\n\n---\n\n";

const notes = "## 💡 Notes\n\nTrack your daily habit here!";

const content = frontmatter + header + quickActions + streaks + goalsHeader + weeklyQuery + monthlyQuery + history + notes;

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