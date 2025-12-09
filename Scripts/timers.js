function startTimer(tp) {
    return async function() {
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
        
        if (fm.active_timer === true) {
            new Notice("⚠️ Timer is already running!");
            return;
        }
        
        const now = new Date();
        const timestamp = now.toISOString();
        const timeStr = now.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit', 
            hour12: false 
        });
        
        content = content.replace('active_timer: false', 'active_timer: true');
        content = content.replace('current_start: ""', `current_start: "${timestamp}"`);
        
        const entryText = `⏱️ **Started:** ${timeStr}`;
        const lines = content.split('\n');
        const timeEntriesIdx = lines.findIndex(l => l.includes('## Time Entries'));
        
        if (timeEntriesIdx === -1) {
            new Notice("❌ Could not find Time Entries section!");
            return;
        }
        
        lines.splice(timeEntriesIdx + 2, 0, '', entryText);
        content = lines.join('\n');
        
        await app.vault.modify(file, content);
        new Notice("▶️ Timer started!");
    };
}

function stopTimer(tp) {
    return async function() {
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
        
        if (fm.active_timer !== true || !fm.current_start) {
            new Notice("⚠️ No timer is running!");
            return;
        }
        
        const startTime = new Date(fm.current_start);
        const endTime = new Date();
        const durationMs = endTime - startTime;
        const durationMin = Math.round(durationMs / 60000);
        
        const startStr = startTime.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit', 
            hour12: false 
        });
        
        const endStr = endTime.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit', 
            hour12: false 
        });
        
        const today = new Date().toISOString().split('T')[0];
        
        let currentStreak = fm.current_streak || 0;
        let highestStreak = fm.highest_streak || 0;
        const lastTracked = fm.last_tracked_date || "";
        
        if (lastTracked === "") {
            currentStreak = 1;
        } else {
            const lastDate = new Date(lastTracked);
            const todayDate = new Date(today);
            const diffTime = todayDate - lastDate;
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays === 0) {
            } else if (diffDays === 1) {
                currentStreak++;
            } else {
                currentStreak = 1;
            }
        }
        
        if (currentStreak > highestStreak) {
            highestStreak = currentStreak;
        }
        
        content = content.replace('active_timer: true', 'active_timer: false');
        content = content.replace(`current_start: "${fm.current_start}"`, 'current_start: ""');
        
        const newTotal = (fm.total_today || 0) + durationMin;
        content = content.replace(`total_today: ${fm.total_today}`, `total_today: ${newTotal}`);
        content = content.replace(`last_tracked_date: "${lastTracked}"`, `last_tracked_date: "${today}"`);
        content = content.replace(`current_streak: ${fm.current_streak || 0}`, `current_streak: ${currentStreak}`);
        content = content.replace(`highest_streak: ${fm.highest_streak || 0}`, `highest_streak: ${highestStreak}`);
        
        const entryText = `✅ **${startStr} → ${endStr}** | Duration: **${durationMin} min** | Date: ${today}`;
        const lines = content.split('\n');
        const timeEntriesIdx = lines.findIndex(l => l.includes('## Time Entries'));
        
        if (timeEntriesIdx === -1) {
            new Notice("❌ Could not find Time Entries section!");
            return;
        }
        
        lines.splice(timeEntriesIdx + 2, 0, '', entryText);
        content = lines.join('\n');
        
        await app.vault.modify(file, content);
        new Notice(`⏹️ Timer stopped! Duration: ${durationMin} min | Streak: ${currentStreak} 🔥`);
    };
}

module.exports = { startTimer, stopTimer };