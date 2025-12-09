<%*
const file = app.workspace.getActiveFile();
if (!file) {
    new Notice("❌ No active file!");
    return;
}

let content = await app.vault.read(file);
const cache = app.metadataCache.getFileCache(file);
const fm = cache?.frontmatter;

if (!fm) {
    new Notice("❌ No frontmatter found!");
    return;
}

if (fm.type !== "checkbox") {
    new Notice("⚠️ This is not a checkbox activity!");
    return;
}

const today = new Date().toISOString().split('T')[0];

// Ask what status to set
const status = await tp.system.suggester(
    ["✅ Done", "❌ Missed", "⏭️ Skipped", "🗑️ Remove Today's Entry"],
    ["done", "missed", "skipped", "remove"],
    false,
    "Update today's status:"
);

if (!status) {
    new Notice("❌ Cancelled");
    return;
}

// Remove today's existing entry if any
const lines = content.split('\n');
const historyIdx = lines.findIndex(l => l.includes('## 📅 Tracking History'));

if (historyIdx !== -1) {
    // Find and remove today's entry
    for (let i = historyIdx; i < lines.length; i++) {
        if (lines[i].includes(`Date: ${today}`)) {
            lines.splice(i, 1);
            break;
        }
    }
    content = lines.join('\n');
}

if (status === "remove") {
    // Just remove the entry and reset last_tracked_date
    const lastTracked = fm.last_tracked_date || "";
    if (lastTracked === today) {
        content = content.replace(
            `last_tracked_date: "${today}"`,
            `last_tracked_date: ""`
        );
    }
    
    await app.vault.modify(file, content);
    new Notice("🗑️ Today's entry removed!");
    return;
}

// Calculate streak based on new status
const lastTracked = fm.last_tracked_date || "";
let currentStreak = fm.current_streak || 0;
let highestStreak = fm.highest_streak || 0;

if (status === "done") {
    // Recalculate streak for "done"
    if (lastTracked === "") {
        currentStreak = 1;
    } else if (lastTracked !== today) {
        const lastDate = new Date(lastTracked);
        const todayDate = new Date(today);
        const diffTime = todayDate - lastDate;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) {
            currentStreak++;
        } else {
            currentStreak = 1;
        }
    }
    
    if (currentStreak > highestStreak) {
        highestStreak = currentStreak;
    }
} else if (status === "missed") {
    // Reset streak
    currentStreak = 0;
}
// For "skipped", keep current streak

// Update frontmatter
content = content.replace(
    `last_tracked_date: "${lastTracked}"`,
    `last_tracked_date: "${today}"`
);

content = content.replace(
    `current_streak: ${fm.current_streak || 0}`,
    `current_streak: ${currentStreak}`
);

content = content.replace(
    `highest_streak: ${fm.highest_streak || 0}`,
    `highest_streak: ${highestStreak}`
);

// Add new entry
let entryText = "";
let emoji = "";
if (status === "done") {
    entryText = `✅ **Done** | Date: ${today}`;
    emoji = "✅";
} else if (status === "missed") {
    entryText = `❌ **Missed** | Date: ${today}`;
    emoji = "❌";
} else if (status === "skipped") {
    entryText = `⏭️ **Skipped** | Date: ${today}`;
    emoji = "⏭️";
}

const updatedLines = content.split('\n');
const newHistoryIdx = updatedLines.findIndex(l => l.includes('## 📅 Tracking History'));

if (newHistoryIdx !== -1) {
    updatedLines.splice(newHistoryIdx + 2, 0, '', entryText);
    content = updatedLines.join('\n');
}

await app.vault.modify(file, content);
new Notice(`${emoji} Status updated! Streak: ${currentStreak} 🔥`);
%>