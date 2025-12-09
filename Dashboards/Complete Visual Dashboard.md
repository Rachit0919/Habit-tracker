
---
cssclasses: visual-dashboard
---

<div class="dashboard-container">

<!-- Header -->
<div class="dashboard-header">
  <h1>📊 Habit Tracker</h1>
  <button onclick="alert('Export feature - integrate with your CSV export!')">Export</button>
</div>

<!-- Main Grid -->
<div class="dashboard-grid">

<!-- LEFT COLUMN: Activities -->
<div class="dashboard-card activity-card">
  <h2>⏱️ Time Tracking <span class="time-total" id="total-time">0 m</span></h2>
  <div id="activity-list"></div>
  <div class="divider"></div>
  <h3>📋 Checklist <span class="count-badge" id="checklist-count">0</span></h3>
  <div id="checklist-items"></div>
</div>

<!-- MIDDLE COLUMN: Streak & Calendar -->
<div class="dashboard-card streak-card">
  <h2>🔥 Streak <span class="streak-value" id="streak-value">0</span></h2>
  <div class="streak-tabs">
    <span class="tab active">Day</span>
    <span class="tab">Week</span>
    <span class="tab">Month</span>
    <span class="tab">Year</span>
  </div>
  <div id="va-calendar-svg"></div>
  <div class="streak-section">
    <div class="streak-label">Current streak <span id="current-streak-val">Total</span></div>
    <div id="va-spark-current-svg"></div>
  </div>
  <div class="streak-section">
    <div class="streak-label">Highest streak <span id="highest-streak-val">0</span></div>
    <div id="va-spark-highest-svg"></div>
  </div>
  <div class="co-checklist">
    <div class="streak-label">Co checklist <span id="co-count">0</span></div>
    <div id="co-checklist-items"></div>
  </div>
</div>

<!-- RIGHT COLUMN: Charts -->
<div class="dashboard-card charts-card">
  <h2>📊 Average time</h2>
  <div id="bar-chart"></div>
</div>

<div class="dashboard-card pie-card">
  <div id="va-pie-svg"></div>
  <div id="va-pie-legend"></div>
</div>

</div>

---

</div>



```dataviewjs
// DataviewJS Dashboard — Checklist menu + immediate UI updates (drop-in replacement)
// Paste this block (replace your old one) and open in Preview.

(async () => {
  const startPerf = performance.now();
  const container = dv.container;
  container.innerHTML = ""; // clear placeholder

  // -----------------------
  // Helpers & config
  // -----------------------
  const TODAY = new Date().toISOString().slice(0,10);
  const weekStart = new Date(); weekStart.setDate(new Date().getDate() - 6);
  const weekISO = weekStart.toISOString().slice(0,10);
  const monthStart = new Date(); monthStart.setDate(new Date().getDate() - 29);
  const monthISO = monthStart.toISOString().slice(0,10);

  const entryRegex = /Duration:\s*\*{0,2}(\d+)\s*min\*{0,2}[\s\S]*?Date:\s*(\d{4}-\d{2}-\d{2})/ig;

  function applyCommonCardStyles(el) {
    el.style.background = "linear-gradient(180deg, rgba(12,12,16,0.95), rgba(8,8,12,0.95))";
    el.style.borderRadius = "12px";
    el.style.padding = "12px";
    el.style.color = "#cbd5e1";
    el.style.boxShadow = "0 8px 24px rgba(0,0,0,0.45)";
  }

  // -----------------------
  // Exposed actions + UI update helper
  // -----------------------
  // updateCheckboxUI immediately reflects the chosen state in the checklist row
  // state: "done" | "missed" | "skipped" | "none"
  function updateCheckboxUI(path, state) {
    try {
      // find the checkbox element by data-path attribute
      const el = document.querySelector(`[data-ck-path="${CSS.escape(path)}"]`);
      if (!el) return;
      // reset styling
      el.style.transition = "background .15s ease, color .15s ease";
      if (state === "done") {
        el.style.background = "#34d399"; // green
        el.textContent = "✅";
        el.title = "Marked done — click to change";
      } else if (state === "missed") {
        el.style.background = "#ef4444"; // red
        el.textContent = "❌";
        el.title = "Marked missed — click to change";
      } else if (state === "skipped") {
        el.style.background = "#f59e0b"; // amber
        el.textContent = "⏭️";
        el.title = "Marked skipped — click to change";
      } else { // none / clear
        el.style.background = "rgba(255,255,255,0.02)";
        el.textContent = "";
        el.title = "Not marked — click to mark";
      }
    } catch (e) {
      console.error("updateCheckboxUI error", e);
    }
  }

  // Provide window.dashboardActions (safe to call from inline handlers)
  window.dashboardActions = {
    openActivity: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        const leaf = app.workspace.getLeaf();
        await leaf.openFile(file);
      } catch (e) { console.error(e); try{ new Notice("Failed to open"); }catch(_){} }
    },

    // startTimer & stopTimer kept simple (unchanged behaviour). UI updates not needed here.
    startTimer: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        const content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        const fm = cache?.frontmatter;
        if (!fm) { new Notice("No frontmatter"); return; }
        if (fm.active_timer === true) { new Notice("Timer already running"); return; }

        const now = new Date();
        const timestamp = now.toISOString();
        const timeStr = now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});

        let updated = content.replace(/active_timer:\s*false/i, "active_timer: true");
        if (/current_start:\s*".*?"/i.test(updated)) {
          updated = updated.replace(/current_start:\s*".*?"/i, `current_start: "${timestamp}"`);
        } else {
          updated = updated.replace(/^---\n([\s\S]*?)\n---/i, (m) => m + `\ncurrent_start: "${timestamp}"`);
        }

        const lines = updated.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*Time Entries/i));
        const entry = `⏱️ **Started:** ${timeStr}`;
        if (idx !== -1) {
          lines.splice(idx + 2, 0, "", entry);
          updated = lines.join("\n");
        } else {
          updated += `\n\n## Time Entries\n\n${entry}\n`;
        }

        await app.vault.modify(file, updated);
        try { new Notice("Timer started"); } catch(_) {}
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){console.error(e);} }, 600);
      } catch (e) { console.error(e); try{ new Notice("Failed"); }catch(_){} }
    },

    stopTimer: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        const content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        const fm = cache?.frontmatter;
        if (!fm || fm.active_timer !== true) { new Notice("No timer running"); return; }

        const startTime = fm.current_start ? new Date(fm.current_start) : null;
        if (!startTime) { new Notice("No start time"); return; }
        const end = new Date();
        const duration = Math.round((end - startTime)/60000);
        const startStr = startTime.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
        const endStr = end.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
        const today = new Date().toISOString().slice(0,10);

        // streak calculation (same as before)
        let currentStreak = fm.current_streak || 0;
        let highestStreak = fm.highest_streak || 0;
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === "") currentStreak = 1;
        else {
          const diff = Math.floor((new Date(today) - new Date(lastTracked))/(1000*60*60*24));
          if (diff === 0) { /*same day*/ }
          else if (diff === 1) currentStreak++;
          else currentStreak = 1;
        }
        if (currentStreak > highestStreak) highestStreak = currentStreak;

        let updated = content.replace(/active_timer:\s*true/i, "active_timer: false");
        updated = updated.replace(/current_start:\s*".*?"/i, 'current_start: ""');
        const oldTotal = Number(fm.total_today || 0);
        updated = updated.replace(/total_today:\s*\d+/i, `total_today: ${oldTotal + duration}`);
        updated = updated.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        updated = updated.replace(/current_streak:\s*\d+/i, `current_streak: ${currentStreak}`);
        updated = updated.replace(/highest_streak:\s*\d+/i, `highest_streak: ${highestStreak}`);

        const entry = `✅ **${startStr} → ${endStr}** | Duration: **${duration} min** | Date: ${today}`;
        const lines = updated.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*Time Entries/i) || l.match(/^##\s*📅 Tracking History/i));
        if (idx !== -1) { lines.splice(idx + 2, 0, "", entry); updated = lines.join("\n"); }
        else { updated += `\n\n## Time Entries\n\n${entry}\n`; }

        await app.vault.modify(file, updated);
        try { new Notice(`Stopped ${duration} m · Streak ${currentStreak}`); } catch(_) {}
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){console.error(e);} }, 600);
      } catch (e) { console.error(e); try{ new Notice("Stop failed"); }catch(_){} }
    },

    // markDone/markMissed/markSkipped now also immediately update UI
    markDone: async (path) => {
      try {
        updateCheckboxUI(path, "done"); // instant UI feedback

        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        const fm = cache?.frontmatter || {};

        const today = new Date().toISOString().slice(0,10);
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === today) { new Notice("Already tracked today"); return; }

        let currentStreak = fm.current_streak || 0;
        let highestStreak = fm.highest_streak || 0;
        if (lastTracked === "") currentStreak = 1;
        else {
          const diff = Math.floor((new Date(today) - new Date(lastTracked))/(1000*60*60*24));
          if (diff === 1) currentStreak++;
          else currentStreak = 1;
        }
        if (currentStreak > highestStreak) highestStreak = currentStreak;

        content = content.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        content = content.replace(/current_streak:\s*\d+/i, `current_streak: ${currentStreak}`);
        content = content.replace(/highest_streak:\s*\d+/i, `highest_streak: ${highestStreak}`);

        const entry = `✅ **Done** | Date: ${today}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx + 2, 0, "", entry); content = lines.join("\n"); }
        else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }

        await app.vault.modify(file, content);
        try { new Notice(`Marked done · Streak ${currentStreak}`); } catch(_) {}
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){console.error(e);} }, 600);

      } catch (e) {
        console.error("markDone error", e);
        try { new Notice("Action failed"); } catch(_) {}
      }
    },

    markMissed: async (path) => {
      try {
        updateCheckboxUI(path, "missed");

        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        const fm = cache?.frontmatter || {};

        const today = new Date().toISOString().slice(0,10);
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === today) { new Notice("Already tracked today"); return; }

        content = content.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        content = content.replace(/current_streak:\s*\d+/i, `current_streak: 0`);

        const entry = `❌ **Missed** | Date: ${today}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx + 2, 0, "", entry); content = lines.join("\n"); }
        else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }

        await app.vault.modify(file, content);
        try { new Notice("Marked missed — streak reset"); } catch(_) {}
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){console.error(e);} }, 600);
      } catch (e) { console.error("markMissed error", e); try { new Notice("Action failed"); } catch(_) {} }
    },

    markSkipped: async (path) => {
      try {
        updateCheckboxUI(path, "skipped");

        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        const fm = cache?.frontmatter || {};

        const today = new Date().toISOString().slice(0,10);
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === today) { new Notice("Already tracked today"); return; }

        content = content.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        const entry = `⏭️ **Skipped** | Date: ${today}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx + 2, 0, "", entry); content = lines.join("\n"); }
        else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }

        await app.vault.modify(file, content);
        try { new Notice("Marked skipped"); } catch(_) {}
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){console.error(e);} }, 600);
      } catch (e) { console.error("markSkipped error", e); try { new Notice("Action failed"); } catch(_) {} }
    },

    // showChecklistMenu — shows inline menu and calls handlers; updates UI immediately via updateCheckboxUI
    showChecklistMenu: (event, path, name) => {
      try {
        const prev = document.querySelector(".va-checklist-menu-inline");
        if (prev) prev.remove();

        const menu = document.createElement("div");
        menu.className = "va-checklist-menu-inline";
        // inline CSS
        menu.style.position = "fixed"; menu.style.zIndex = 999999;
        menu.style.minWidth = "180px";
        menu.style.background = "linear-gradient(180deg,#0b0b0d,#0f1113)";
        menu.style.border = "1px solid rgba(255,255,255,0.04)";
        menu.style.boxShadow = "0 12px 40px rgba(0,0,0,0.6)";
        menu.style.borderRadius = "10px";
        menu.style.padding = "8px";
        menu.style.color = "#e6eef8";
        menu.style.fontFamily = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, Arial";
        menu.style.fontSize = "13px";

        const title = document.createElement("div");
        title.textContent = name;
        title.style.fontWeight = "700";
        title.style.padding = "6px 8px";
        title.style.marginBottom = "6px";
        menu.appendChild(title);

        const makeBtn = (label, emoji, handler) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.style.width = "100%";
          btn.style.textAlign = "left";
          btn.style.padding = "8px";
          btn.style.border = "none";
          btn.style.background = "transparent";
          btn.style.color = "#cbd5e1";
          btn.style.cursor = "pointer";
          btn.style.borderRadius = "8px";
          btn.onmouseenter = () => { btn.style.background = "rgba(255,255,255,0.02)"; };
          btn.onmouseleave = () => { btn.style.background = "transparent"; };
          btn.textContent = `${emoji}  ${label}`;
          btn.onclick = async (ev) => {
            ev.stopPropagation();
            try {
              // Update UI instantly
              if (handler === "done") updateCheckboxUI(path, "done");
              else if (handler === "missed") updateCheckboxUI(path, "missed");
              else if (handler === "skipped") updateCheckboxUI(path, "skipped");
              else if (handler === "clear") updateCheckboxUI(path, "none");

              // Call backend handlers (persist to file)
              if (handler === "done") await window.dashboardActions.markDone(path);
              else if (handler === "missed") await window.dashboardActions.markMissed(path);
              else if (handler === "skipped") await window.dashboardActions.markSkipped(path);
              else if (handler === "open") await window.dashboardActions.openActivity(path);
              else if (handler === "clear") { /* nothing else */ }
            } catch (e) {
              console.error("menu handler error", e);
              try { new Notice("Action failed"); } catch(_) {}
            } finally {
              const el = document.querySelector(".va-checklist-menu-inline");
              if (el) el.remove();
            }
          };
          return btn;
        };

        menu.appendChild(makeBtn("Mark Done", "✅", "done"));
        menu.appendChild(makeBtn("Mark Missed", "❌", "missed"));
        menu.appendChild(makeBtn("Mark Skipped", "⏭️", "skipped"));
        menu.appendChild(makeBtn("Open Activity", "📝", "open"));
        menu.appendChild(makeBtn("Clear mark", "⬜", "clear"));

        // position
        let x = (event && event.clientX) ? event.clientX + 6 : window.innerWidth/2 - 90;
        let y = (event && event.clientY) ? event.clientY + 6 : window.innerHeight/2 - 40;
        const pad = 12;
        document.body.appendChild(menu);
        const rect = menu.getBoundingClientRect();
        if (x + rect.width > window.innerWidth - pad) x = window.innerWidth - rect.width - pad;
        if (y + rect.height > window.innerHeight - pad) y = window.innerHeight - rect.height - pad;
        menu.style.left = Math.max(pad, x) + "px";
        menu.style.top = Math.max(pad, y) + "px";

        // dismiss on outside click
        const onDocClick = (ev) => {
          if (!menu.contains(ev.target)) {
            menu.remove();
            document.removeEventListener("click", onDocClick);
          }
        };
        setTimeout(()=>document.addEventListener("click", onDocClick), 50);

      } catch (err) { console.error("showChecklistMenu error", err); }
    },

    exportData: () => {
      try {
        new Notice("Exporting...");
        if (app && app.commands && app.commands.executeCommandById) {
          app.commands.executeCommandById('templater-obsidian:insert-Templates/Export Data to CSV.md');
        }
      } catch(e){ console.error(e); }
    }
  };

  // -----------------------
  // Load pages + raw (for visuals)
  // -----------------------
  const pages = dv.pages('"Activities"').where(p => p.type !== undefined).values;
  const rawCache = {};
  await Promise.all(pages.map(async p => {
    try { rawCache[p.file.path] = await dv.io.load(p.file.path); } catch(e){ rawCache[p.file.path] = ""; }
  }));

  // -----------------------
  // Parse activities
  // -----------------------
  const activities = pages.map(p => {
    const raw = rawCache[p.file.path] || "";
    let totalToday = 0, totalWeek = 0, totalMonth = 0;
    for (const m of raw.matchAll(entryRegex)) {
      const dur = Number(m[1]); const date = m[2];
      if (date >= TODAY) totalToday += dur;
      if (date >= weekISO) totalWeek += dur;
      if (date >= monthISO) totalMonth += dur;
    }
    return {
      name: p.name || p.file.name,
      link: p.file.link,
      path: p.file.path,
      category: p.category || "General",
      emoji: p.emoji || "⭐",
      type: p.type,
      raw,
      totalToday,
      totalWeek,
      totalMonth,
      current_streak: p.current_streak || 0,
      highest_streak: p.highest_streak || 0,
      last_tracked_date: p.last_tracked_date || ""
    };
  });

  const timeActs = activities.filter(a => a.type === "time");
  const checkActs = activities.filter(a => a.type === "checkbox");

  // -----------------------
  // Build UI (DOM) — similar layout as before
  // -----------------------
  const frag = document.createDocumentFragment();

  // header
  const header = document.createElement("div");
  header.style.display = "flex"; header.style.justifyContent = "space-between"; header.style.alignItems = "center"; header.style.marginBottom = "12px";
  const h1 = document.createElement("h1"); h1.textContent = "📊 Habit Tracker"; h1.style.margin = "0";
  const expBtn = document.createElement("button"); expBtn.textContent = "📥 Export"; expBtn.style.cursor = "pointer"; expBtn.onclick = ()=>{ try{ window.dashboardActions.exportData(); }catch(e){console.error(e);} };
  header.appendChild(h1); header.appendChild(expBtn);
  frag.appendChild(header);

  // grid
  const grid = document.createElement("div");
  grid.style.display = "grid"; grid.style.gridTemplateColumns = "380px 460px 360px"; grid.style.gap = "18px";

  // LEFT card - Activities + Checklist
  const leftCard = document.createElement("div"); applyCommonCardStyles(leftCard);
  const totalMinutes = timeActs.reduce((s,a)=>s + a.totalToday, 0);
  const leftHeader = document.createElement("div"); leftHeader.style.display = "flex"; leftHeader.style.justifyContent = "space-between"; leftHeader.style.alignItems = "center";
  const leftTitle = document.createElement("div"); leftTitle.textContent = "⏱️ Time Tracking"; leftTitle.style.fontWeight = "700";
  const leftSub = document.createElement("div"); leftSub.textContent = `${totalMinutes} m`; leftSub.style.color = "#94a3b8";
  leftHeader.appendChild(leftTitle); leftHeader.appendChild(leftSub); leftCard.appendChild(leftHeader);

  // activity list
  const actList = document.createElement("div"); actList.style.marginTop = "10px"; actList.style.display = "flex"; actList.style.flexDirection = "column"; actList.style.gap = "8px";
  const colors = ['#8b5cf6','#3b82f6','#10b981','#f59e0b','#06b6d4','#ef4444'];
  timeActs.sort((a,b)=> b.totalWeek - a.totalWeek);
  for (let i=0;i<timeActs.length;i++){
    const a = timeActs[i];
    const row = document.createElement("div"); row.style.display = "flex"; row.style.justifyContent = "space-between"; row.style.alignItems = "center"; row.style.padding = "8px"; row.style.borderRadius = "8px"; row.style.background = "rgba(255,255,255,0.01)";
    const left = document.createElement("div"); left.style.display = "flex"; left.style.alignItems = "center"; left.style.gap = "10px";
    const dot = document.createElement("span"); dot.style.width = "12px"; dot.style.height = "12px"; dot.style.borderRadius = "50%"; dot.style.display = "inline-block"; dot.style.background = colors[i%colors.length];
    const meta = document.createElement("div"); const name = document.createElement("a"); name.href = a.link; name.textContent = `${a.emoji} ${a.name}`; name.style.color = "#e6eef8"; name.style.textDecoration = "none";
    const cat = document.createElement("div"); cat.textContent = a.category; cat.style.fontSize = "12px"; cat.style.color = "#94a3b8"; meta.appendChild(name); meta.appendChild(cat);
    left.appendChild(dot); left.appendChild(meta);
    const right = document.createElement("div"); right.style.display = "flex"; right.style.alignItems = "center"; right.style.gap = "8px";
    const timeText = document.createElement("div"); const hrs = Math.floor(a.totalWeek/60); const mins = a.totalWeek % 60; timeText.textContent = a.totalWeek ? `${hrs}h ${mins}m` : "—"; timeText.style.fontWeight = "700"; timeText.style.color = "#cbd5e1";
    const sBtn = document.createElement("button"); sBtn.textContent = "▶"; sBtn.onclick = (e)=>{ e.stopPropagation(); try{ window.dashboardActions.startTimer(a.path); }catch(e){console.error(e);} };
    const tBtn = document.createElement("button"); tBtn.textContent = "⏹"; tBtn.onclick = (e)=>{ e.stopPropagation(); try{ window.dashboardActions.stopTimer(a.path); }catch(e){console.error(e);} };
    right.appendChild(timeText); right.appendChild(sBtn); right.appendChild(tBtn);
    row.appendChild(left); row.appendChild(right); actList.appendChild(row);
  }
  leftCard.appendChild(actList);

  // divider + checklist title
  const divider = document.createElement("div"); divider.style.height = "1px"; divider.style.background = "rgba(255,255,255,0.03)"; divider.style.margin = "12px 0"; leftCard.appendChild(divider);
  const checklistTitle = document.createElement("div"); checklistTitle.textContent = "📋 Checklist"; checklistTitle.style.fontWeight = "700"; leftCard.appendChild(checklistTitle);

  // checklist list — each checkbox element gets data-ck-path attribute so updateCheckboxUI can find it
  const checklistList = document.createElement("div"); checklistList.style.display = "flex"; checklistList.style.flexDirection = "column"; checklistList.style.gap = "8px"; checklistList.style.marginTop = "8px";
  for (const a of checkActs) {
    const item = document.createElement("div"); item.style.display = "flex"; item.style.justifyContent = "space-between"; item.style.alignItems = "center";
    const leftI = document.createElement("div"); leftI.style.display = "flex"; leftI.style.alignItems = "center"; leftI.style.gap = "8px";
    const checkBox = document.createElement("span"); checkBox.style.width = "18px"; checkBox.style.height = "18px"; checkBox.style.borderRadius = "6px"; checkBox.style.display = "inline-flex"; checkBox.style.alignItems = "center"; checkBox.style.justifyContent = "center"; checkBox.style.fontSize = "12px"; checkBox.style.cursor = "pointer";
    checkBox.dataset.ckPath = a.path; // for lookup
    // set initial visual state
    if (a.last_tracked_date === TODAY) { checkBox.style.background = "#34d399"; checkBox.textContent = "✅"; checkBox.title = "Marked done (today) — click to change"; }
    else { checkBox.style.background = "rgba(255,255,255,0.02)"; checkBox.textContent = ""; checkBox.title = "Not marked — click to mark"; }
    // clicking the checkbox opens the inline menu
    checkBox.onclick = (ev) => { ev.stopPropagation(); try { window.dashboardActions.showChecklistMenu(ev, a.path, a.name); } catch(e){console.error(e);} };
    const nameEl = document.createElement("div"); nameEl.textContent = a.name; nameEl.style.cursor = "pointer"; nameEl.onclick = ()=>{ try{ window.dashboardActions.openActivity(a.path); }catch(e){console.error(e);} };
    leftI.appendChild(checkBox); leftI.appendChild(nameEl);

    const rightI = document.createElement("div"); rightI.style.display = "flex"; rightI.style.gap = "6px";
    const bDone = document.createElement("button"); bDone.textContent = "✅"; bDone.onclick = ()=>{ try{ updateCheckboxUI(a.path,"done"); window.dashboardActions.markDone(a.path);}catch(e){console.error(e);} };
    const bMiss = document.createElement("button"); bMiss.textContent = "❌"; bMiss.onclick = ()=>{ try{ updateCheckboxUI(a.path,"missed"); window.dashboardActions.markMissed(a.path);}catch(e){console.error(e);} };
    const bSkip = document.createElement("button"); bSkip.textContent = "⏭️"; bSkip.onclick = ()=>{ try{ updateCheckboxUI(a.path,"skipped"); window.dashboardActions.markSkipped(a.path);}catch(e){console.error(e);} };
    rightI.appendChild(bDone); rightI.appendChild(bMiss); rightI.appendChild(bSkip);

    item.appendChild(leftI); item.appendChild(rightI);
    checklistList.appendChild(item);
  }
  leftCard.appendChild(checklistList);

  grid.appendChild(leftCard);

  // MIDDLE card (calendar) - optimized canvas
  const midCard = document.createElement("div"); applyCommonCardStyles(midCard);
  const midTitle = document.createElement("div"); midTitle.textContent = "🔥 Streak"; midTitle.style.fontWeight = "700"; midCard.appendChild(midTitle);

  const days = []; const heat = new Map();
  for (let i=29;i>=0;i--){ const d = new Date(); d.setDate(new Date().getDate()-i); const iso = d.toISOString().slice(0,10); days.push(iso); heat.set(iso,0); }
  for (const a of activities) { for (const m of a.raw.matchAll(entryRegex)) { const d = m[2]; if (heat.has(d)) heat.set(d, heat.get(d)+1); } }

  const cols = 7; const cell = 28; const gap = 4;
  const rows = Math.ceil(days.length/cols);
  const W = cols*(cell+gap); const H = rows*(cell+gap)+20;
  const calCanvas = document.createElement("canvas"); calCanvas.width = W; calCanvas.height = H; calCanvas.style.width = W + "px"; calCanvas.style.height = H + "px";
  midCard.appendChild(calCanvas);
  const ctx = calCanvas.getContext("2d");
  ctx.font = "11px Inter"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ADB2B8";
  const weekdays = ['S','M','T','W','T','F','S']; for (let i=0;i<7;i++){ ctx.fillText(weekdays[i], i*(cell+gap)+cell/2, 10); }
  for (let i=0;i<days.length;i++){
    const r = Math.floor(i/cols), c = i%cols; const x = c*(cell+gap), y = r*(cell+gap)+20; const iso = days[i]; const count = heat.get(iso) || 0;
    let fill; if (count === 0) fill = "rgba(255,255,255,0.04)"; else if (count <= 1) fill = "#34d399"; else if (count <= 3) fill = "#fef08a"; else if (count <= 6) fill = "#fb923c"; else fill = "#ef4444";
    ctx.fillStyle = fill; const rRad = 6; ctx.beginPath(); ctx.moveTo(x+rRad,y); ctx.arcTo(x+cell,y,x+cell,y+rRad,rRad); ctx.arcTo(x+cell,y+cell,x+cell-rRad,y+cell,rRad); ctx.arcTo(x,y+cell,x,y+cell-rRad,rRad); ctx.arcTo(x,y,x+rRad,y,rRad); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(new Date(iso).getDate(), x+cell/2, y+cell/2);
  }
  grid.appendChild(midCard);

  // RIGHT card (pie)
  const rightCard = document.createElement("div"); applyCommonCardStyles(rightCard);
  const rightTitle = document.createElement("div"); rightTitle.textContent = "📊 Weekly Distribution"; rightTitle.style.fontWeight = "700"; rightCard.appendChild(rightTitle);
  const pieSlot = document.createElement("div"); rightCard.appendChild(pieSlot);
  const legendSlot = document.createElement("div"); legendSlot.style.marginTop = "8px"; rightCard.appendChild(legendSlot);

  const byCat = {}; for (const a of timeActs) byCat[a.category] = (byCat[a.category]||0) + a.totalWeek;
  const pieLabels = Object.keys(byCat); const pieValues = pieLabels.map(l=>byCat[l]||0); const pieTotal = pieValues.reduce((s,v)=>s+v,0) || 1;
  const pSize = 200; const pR = pSize/2 - 6; const pCanvas = document.createElement("canvas"); pCanvas.width = pSize; pCanvas.height = pSize; pCanvas.style.width = pSize + "px"; pCanvas.style.height = pSize + "px"; pieSlot.appendChild(pCanvas);
  const pCtx = pCanvas.getContext("2d"); let start = -Math.PI/2; const colPalette = ['#8b5cf6','#3b82f6','#10b981','#f59e0b','#06b6d4','#ef4444'];
  for (let i=0;i<pieValues.length;i++){ const angle = (pieValues[i]/pieTotal) * Math.PI * 2; pCtx.beginPath(); pCtx.moveTo(pSize/2, pSize/2); pCtx.fillStyle = colPalette[i%colPalette.length]; pCtx.arc(pSize/2, pSize/2, pR, start, start+angle); pCtx.closePath(); pCtx.fill(); start += angle; }
  for (let i=0;i<pieLabels.length;i++){ const row = document.createElement("div"); row.style.display = "flex"; row.style.justifyContent = "space-between"; row.style.alignItems = "center"; row.style.gap = "8px"; const leftL = document.createElement("div"); leftL.style.display = "flex"; leftL.style.alignItems = "center"; const dot = document.createElement("span"); dot.style.width = "12px"; dot.style.height = "12px"; dot.style.background = colPalette[i%colPalette.length]; dot.style.borderRadius = "6px"; dot.style.display = "inline-block"; dot.style.marginRight = "8px"; const lab = document.createElement("span"); lab.textContent = pieLabels[i]; leftL.appendChild(dot); leftL.appendChild(lab); const value = document.createElement("div"); value.textContent = Math.round((pieValues[i]/pieTotal)*100) + "%"; row.appendChild(leftL); row.appendChild(value); legendSlot.appendChild(row); }

  grid.appendChild(rightCard);
  frag.appendChild(grid);

  container.appendChild(frag);

  console.log("Dashboard loaded in", Math.round(performance.now() - startPerf), "ms");
})();
```


