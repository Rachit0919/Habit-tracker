(function() {
    window.habitTracker = {};
    
    window.habitTracker.startTimer = async function() {
        var file = app.workspace.getActiveFile();
        if (!file) {
            new Notice("No active file!");
            return;
        }
        
        var content = await app.vault.read(file);
        var cache = app.metadataCache.getFileCache(file);
        var fm = cache.frontmatter;
        
        if (!fm) {
            new Notice("No frontmatter found!");
            return;
        }
        
        if (fm.active_timer === true) {
            new Notice("Timer is already running!");
            return;
        }
        
        var now = new Date();
        var timestamp = now.toISOString();
        var hours = now.getHours();
        var minutes = now.getMinutes();
        var seconds = now.getSeconds();
        var timeStr = (hours < 10 ? "0" + hours : hours) + ":" + (minutes < 10 ? "0" + minutes : minutes) + ":" + (seconds < 10 ? "0" + seconds : seconds);
        
        content = content.replace("active_timer: false", "active_timer: true");
        content = content.replace('current_start: ""', 'current_start: "' + timestamp + '"');
        
        var entryText = "⏱️ **Started:** " + timeStr;
        var lines = content.split("\n");
        var timeEntriesIdx = -1;
        
        for (var i = 0; i < lines.length; i++) {
            if (lines[i].indexOf("## Time Entries") !== -1) {
                timeEntriesIdx = i;
                break;
            }
        }
        
        if (timeEntriesIdx === -1) {
            new Notice("Could not find Time Entries section!");
            return;
        }
        
        lines.splice(timeEntriesIdx + 2, 0, "", entryText);
        content = lines.join("\n");
        
        await app.vault.modify(file, content);
        new Notice("Timer started!");
    };
    
    window.habitTracker.stopTimer = async function() {
        var file = app.workspace.getActiveFile();
        if (!file) {
            new Notice("No active file!");
            return;
        }
        
        var content = await app.vault.read(file);
        var cache = app.metadataCache.getFileCache(file);
        var fm = cache.frontmatter;
        
        if (!fm) {
            new Notice("No frontmatter found!");
            return;
        }
        
        if (fm.active_timer !== true || !fm.current_start) {
            new Notice("No timer is running!");
            return;
        }
        
        var startTime = new Date(fm.current_start);
        var endTime = new Date();
        var durationMs = endTime - startTime;
        var durationMin = Math.round(durationMs / 60000);
        
        var startHours = startTime.getHours();
        var startMinutes = startTime.getMinutes();
        var startSeconds = startTime.getSeconds();
        var startStr = (startHours < 10 ? "0" + startHours : startHours) + ":" + (startMinutes < 10 ? "0" + startMinutes : startMinutes) + ":" + (startSeconds < 10 ? "0" + startSeconds : startSeconds);
        
        var endHours = endTime.getHours();
        var endMinutes = endTime.getMinutes();
        var endSeconds = endTime.getSeconds();
        var endStr = (endHours < 10 ? "0" + endHours : endHours) + ":" + (endMinutes < 10 ? "0" + endMinutes : endMinutes) + ":" + (endSeconds < 10 ? "0" + endSeconds : endSeconds);
        
        var today = endTime.toISOString().split("T")[0];
        
        var currentStreak = fm.current_streak || 0;
        var highestStreak = fm.highest_streak || 0;
        var lastTracked = fm.last_tracked_date || "";
        
        if (lastTracked === "") {
            currentStreak = 1;
        } else {
            var lastDate = new Date(lastTracked);
            var todayDate = new Date(today);
            var diffTime = todayDate - lastDate;
            var diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays === 0) {
            } else if (diffDays === 1) {
                currentStreak = currentStreak + 1;
            } else {
                currentStreak = 1;
            }
        }
        
        if (currentStreak > highestStreak) {
            highestStreak = currentStreak;
        }
        
        content = content.replace("active_timer: true", "active_timer: false");
        content = content.replace('current_start: "' + fm.current_start + '"', 'current_start: ""');
        
        var newTotal = (fm.total_today || 0) + durationMin;
        content = content.replace("total_today: " + fm.total_today, "total_today: " + newTotal);
        content = content.replace('last_tracked_date: "' + lastTracked + '"', 'last_tracked_date: "' + today + '"');
        content = content.replace("current_streak: " + (fm.current_streak || 0), "current_streak: " + currentStreak);
        content = content.replace("highest_streak: " + (fm.highest_streak || 0), "highest_streak: " + highestStreak);
        
        var entryText = "✅ **" + startStr + " → " + endStr + "** | Duration: **" + durationMin + " min** | Date: " + today;
        var lines = content.split("\n");
        var timeEntriesIdx = -1;
        
        for (var i = 0; i < lines.length; i++) {
            if (lines[i].indexOf("## Time Entries") !== -1) {
                timeEntriesIdx = i;
                break;
            }
        }
        
        if (timeEntriesIdx === -1) {
            new Notice("Could not find Time Entries section!");
            return;
        }
        
        lines.splice(timeEntriesIdx + 2, 0, "", entryText);
        content = lines.join("\n");
        
        await app.vault.modify(file, content);
        new Notice("Timer stopped! Duration: " + durationMin + " min");
    };
    
    new Notice("Habit Tracker loaded!");
})();