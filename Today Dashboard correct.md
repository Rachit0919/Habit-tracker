```dataviewjs
// Today's Dashboard — updated: two-line streak sparklines + checklist menu only on click
(async () => {
  const startT = performance.now();
  const container = dv.container;
  container.innerHTML = "";

  // -----------------------
  // Config & helpers
  // -----------------------
  const TODAY_ISO = new Date().toISOString().slice(0,10);
  const entryRegex = /Duration:\s*\*{0,2}?(\d+)\*{0,2}?\s*min[\s\S]*?Date:\s*(\d{4}-\d{2}-\d{2})/ig;
  const COLORS = ['#7c3aed','#06b6d4','#34d399','#f97316','#f59e0b','#ef4444'];

  function mk(cssObj = {}) { const el = document.createElement('div'); for (const k in cssObj) el.style[k] = cssObj[k]; return el; }
  function applyCardStyles(el) {
    el.style.background = "linear-gradient(180deg, rgba(12,12,16,0.9), rgba(8,8,12,0.9))";
    el.style.borderRadius = "12px";
    el.style.padding = "14px";
    el.style.boxShadow = "0 8px 24px rgba(0,0,0,0.6)";
    el.style.border = "1px solid rgba(255,255,255,0.03)";
    el.style.color = "#cbd5e1";
    el.style.fontFamily = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial';
  }
  function idForPath(path) { return ('id_' + path.replace(/[^\w]/g, '_')).slice(0, 64); }
  function formatElapsed(ms) {
    if (!ms || ms < 0) ms = 0;
    const totalSec = Math.floor(ms / 1000);
    const s = totalSec % 60;
    const m = Math.floor((totalSec / 60) % 60);
    const h = Math.floor(totalSec / 3600);
    return h > 0 ? `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }

  // update checkbox UI (used after marking)
  function updateCheckboxUIByPath(path, state) {
    try {
      const el = document.querySelector(`[data-ck-path="${CSS.escape(path)}"]`);
      if (!el) return;
      el.style.transition = "all .12s ease";
      el.style.display = "inline-flex";
      el.style.alignItems = "center";
      el.style.justifyContent = "center";
      el.style.width = "18px";
      el.style.height = "18px";
      el.style.borderRadius = "6px";
      el.style.fontSize = "12px";
      el.style.cursor = "pointer";
      if (state === "done") { el.style.background = "#34d399"; el.textContent = "✅"; el.title = "Done — click to change"; }
      else if (state === "missed") { el.style.background = "#ef4444"; el.textContent = "❌"; el.title = "Missed — click to change"; }
      else if (state === "skipped") { el.style.background = "#f59e0b"; el.textContent = "⏭️"; el.title = "Skipped — click to change"; }
      else { el.style.background = "rgba(255,255,255,0.02)"; el.textContent = ""; el.title = "Not marked — click to mark"; }
    } catch (e) { console.error("updateCheckboxUIByPath error", e); }
  }

  // timer row helpers
  function setRunningUI(path, startedISO) {
    const clockEl = document.getElementById(idForPath(path) + '_clock');
    const liveEl = document.getElementById(idForPath(path) + '_live');
    if (!liveEl) return;
    try {
      const startMs = startedISO ? (new Date(startedISO)).getTime() : null;
      if (startMs) {
        clockEl && (clockEl.style.visibility = 'visible');
        const now = Date.now();
        liveEl.textContent = formatElapsed(now - startMs);
        liveEl.dataset.started = startedISO;
      } else {
        clockEl && (clockEl.style.visibility = 'hidden');
        liveEl.textContent = '';
        liveEl.dataset.started = '';
      }
    } catch (e) { console.error(e); }
  }
  function setControlsVisibility(path, isRunning) {
    const startBtn = document.getElementById(idForPath(path) + '_start');
    const stopBtn = document.getElementById(idForPath(path) + '_stop');
    if (startBtn) startBtn.style.display = isRunning ? 'none' : 'inline-block';
    if (stopBtn) stopBtn.style.display = isRunning ? 'inline-block' : 'none';
  }

  // live ticker
  let liveTicker = null;
  function startLiveTimerTicker() {
    if (liveTicker) clearInterval(liveTicker);
    liveTicker = setInterval(() => {
      const els = document.querySelectorAll('[data-live-start]');
      for (const el of els) {
        const ds = el.dataset.liveStart;
        if (!ds) { el.textContent = ''; continue; }
        const ms = Date.now() - new Date(ds).getTime();
        el.textContent = formatElapsed(ms);
      }
    }, 1000);
  }

  // -----------------------
  // Actions (start/stop/checklist)
  // -----------------------
  window.todayDashboardActions = {
    openActivity: async (path) => { try { const file = app.vault.getAbstractFileByPath(path); if (!file) { new Notice("Activity not found"); return; } const leaf = app.workspace.getLeaf(); await leaf.openFile(file); } catch(e){console.error(e);} },

    startTimer: async (path) => {
      try {
        const nowISO = (new Date()).toISOString();
        setRunningUI(path, nowISO);
        setControlsVisibility(path, true);

        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        if (/active_timer:\s*false/i.test(content)) content = content.replace(/active_timer:\s*false/i, "active_timer: true");
        else if (!/active_timer:/i.test(content)) content = content.replace(/^---\n([\s\S]*?)\n---/i, (m)=> m + `\nactive_timer: true`);
        if (/current_start:\s*".*?"/i.test(content)) content = content.replace(/current_start:\s*".*?"/i, `current_start: "${nowISO}"`);
        else content = content.replace(/^---\n([\s\S]*?)\n---/i, (m)=> m + `\ncurrent_start: "${nowISO}"`);
        const timeStr = (new Date()).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
        const entry = `⏱️ **Started:** ${timeStr}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## Time Entries\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        const liveEl = document.getElementById(idForPath(path) + '_live');
        if (liveEl) liveEl.dataset.liveStart = nowISO;
        startLiveTimerTicker();
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("▶️ Timer started");
      } catch (e) { console.error("startTimer err", e); new Notice("Start failed"); }
    },

    stopTimer: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        const content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        const fm = cache?.frontmatter;
        if (!fm || !fm.current_start) { new Notice("No running timer"); setRunningUI(path, null); setControlsVisibility(path, false); return; }
        const startTime = new Date(fm.current_start);
        const end = new Date();
        const durationMin = Math.round((end - startTime) / 60000);

        setRunningUI(path, null);
        setControlsVisibility(path, false);

        let updated = content;
        updated = updated.replace(/active_timer:\s*true/i, "active_timer: false");
        updated = updated.replace(/current_start:\s*".*?"/i, 'current_start: ""');
        const oldTotal = Number(fm?.total_today || 0);
        updated = updated.replace(/total_today:\s*\d+/i, `total_today: ${oldTotal + durationMin}`);
        const today = new Date().toISOString().slice(0,10);
        updated = updated.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        let currentStreak = fm?.current_streak || 0; let highestStreak = fm?.highest_streak || 0;
        const lastTracked = fm?.last_tracked_date || "";
        if (lastTracked === "") currentStreak = 1;
        else {
          const diffDays = Math.floor((new Date(today) - new Date(lastTracked))/(1000*60*60*24));
          if (diffDays === 0) {}
          else if (diffDays === 1) currentStreak++;
          else currentStreak = 1;
        }
        if (currentStreak > highestStreak) highestStreak = currentStreak;
        updated = updated.replace(/current_streak:\s*\d+/i, `current_streak: ${currentStreak}`);
        updated = updated.replace(/highest_streak:\s*\d+/i, `highest_streak: ${highestStreak}`);
        const startStr = startTime.toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
        const endStr = end.toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
        const entry = `✅ **${startStr} → ${endStr}** | Duration: **${durationMin} min** | Date: ${today}`;
        const lines = updated.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*Time Entries/i) || l.match(/^##\s*📅 Tracking History/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); updated = lines.join("\n"); } else { updated += `\n\n## Time Entries\n\n${entry}\n`; }

        await app.vault.modify(file, updated);

        const totalEl = document.getElementById(idForPath(path) + '_total');
        if (totalEl) {
          const newRaw = await dv.io.load(path);
          let newTotal = 0;
          for (const m of newRaw.matchAll(entryRegex)) {
            const min = Number(m[1]); const date = m[2];
            if (date === TODAY_ISO) newTotal += min;
          }
          totalEl.textContent = newTotal ? `${Math.floor(newTotal/60)}h ${newTotal%60}m` : '—';
        }

        const liveEl = document.getElementById(idForPath(path) + '_live');
        if (liveEl) { liveEl.dataset.liveStart = ''; liveEl.textContent = ''; }
        startLiveTimerTicker();
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice(`⏹️ Stopped — ${durationMin} min`);
      } catch (e) { console.error("stopTimer err", e); new Notice("Stop failed"); }
    },

    markDone: async (path) => {
      try {
        updateCheckboxUIByPath(path, "done");
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        const fm = cache?.frontmatter || {};
        const today = new Date().toISOString().slice(0,10);
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === today) { new Notice("Already tracked today"); return; }
        let currentStreak = fm.current_streak || 0; let highestStreak = fm.highest_streak || 0;
        if (lastTracked === "") currentStreak = 1; else { const diff = Math.floor((new Date(today) - new Date(lastTracked))/(1000*60*60*24)); if (diff === 1) currentStreak++; else currentStreak = 1; }
        if (currentStreak > highestStreak) highestStreak = currentStreak;
        content = content.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        content = content.replace(/current_streak:\s*\d+/i, `current_streak: ${currentStreak}`);
        content = content.replace(/highest_streak:\s*\d+/i, `highest_streak: ${highestStreak}`);
        const entry = `✅ **Done** | Date: ${today}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("Marked Done");
      } catch (e) { console.error(e); new Notice("Action failed"); }
    },

    markMissed: async (path) => {
      try {
        updateCheckboxUIByPath(path, "missed");
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        const fm = (app.metadataCache.getFileCache(file) || {}).frontmatter || {};
        const today = new Date().toISOString().slice(0,10);
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === today) { new Notice("Already tracked today"); return; }
        content = content.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        content = content.replace(/current_streak:\s*\d+/i, `current_streak: 0`);
        const entry = `❌ **Missed** | Date: ${today}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("Marked Missed");
      } catch (e) { console.error(e); new Notice("Action failed"); }
    },

    markSkipped: async (path) => {
      try {
        updateCheckboxUIByPath(path, "skipped");
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        const fm = (app.metadataCache.getFileCache(file) || {}).frontmatter || {};
        const today = new Date().toISOString().slice(0,10);
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === today) { new Notice("Already tracked today"); return; }
        content = content.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        const entry = `⏭️ **Skipped** | Date: ${today}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("Marked Skipped");
      } catch (e) { console.error(e); new Notice("Action failed"); }
    },

    clearMark: async (path) => {
      try {
        updateCheckboxUIByPath(path, "none");
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) return;
        let content = await app.vault.read(file);
        const entry = `⬜ **Cleared** | Date: ${new Date().toISOString().slice(0,10)}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("Cleared mark");
      } catch (e) { console.error(e); }
    },

    showChecklistMenu: (event, path, name) => {
      try {
        const prev = document.querySelector(".tdash-checklist-menu");
        if (prev) prev.remove();
        const menu = document.createElement("div");
        menu.className = "tdash-checklist-menu";
        menu.style.position = "fixed";
        menu.style.zIndex = 999999;
        menu.style.minWidth = "180px";
        menu.style.background = "linear-gradient(180deg,#0b0b0d,#0f1113)";
        menu.style.border = "1px solid rgba(255,255,255,0.04)";
        menu.style.boxShadow = "0 12px 40px rgba(0,0,0,0.6)";
        menu.style.borderRadius = "10px";
        menu.style.padding = "8px";
        menu.style.color = "#e6eef8";
        menu.style.fontFamily = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial';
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
              if (handler === "done") { updateCheckboxUIByPath(path, "done"); await window.todayDashboardActions.markDone(path); }
              else if (handler === "missed") { updateCheckboxUIByPath(path, "missed"); await window.todayDashboardActions.markMissed(path); }
              else if (handler === "skipped") { updateCheckboxUIByPath(path, "skipped"); await window.todayDashboardActions.markSkipped(path); }
              else if (handler === "open") await window.todayDashboardActions.openActivity(path);
              else if (handler === "clear") { updateCheckboxUIByPath(path, "none"); await window.todayDashboardActions.clearMark(path); }
            } catch (e) { console.error("menu handler err", e); try{ new Notice("Action failed"); }catch(_){} }
            finally { const el = document.querySelector(".tdash-checklist-menu"); if (el) el.remove(); }
          };
          return btn;
        };
        menu.appendChild(makeBtn("Mark Done", "✅", "done"));
        menu.appendChild(makeBtn("Mark Missed", "❌", "missed"));
        menu.appendChild(makeBtn("Mark Skipped", "⏭️", "skipped"));
        menu.appendChild(makeBtn("Open Activity", "📝", "open"));
        menu.appendChild(makeBtn("Clear mark", "⬜", "clear"));
        let x = (event && event.clientX) ? event.clientX + 8 : window.innerWidth/2 - 90;
        let y = (event && event.clientY) ? event.clientY + 8 : window.innerHeight/2 - 40;
        const pad = 12;
        document.body.appendChild(menu);
        const rect = menu.getBoundingClientRect();
        if (x + rect.width > window.innerWidth - pad) x = window.innerWidth - rect.width - pad;
        if (y + rect.height > window.innerHeight - pad) y = window.innerHeight - rect.height - pad;
        menu.style.left = Math.max(pad, x) + "px";
        menu.style.top = Math.max(pad, y) + "px";
        const onDocClick = (ev) => { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('click', onDocClick); } };
        setTimeout(()=>document.addEventListener('click', onDocClick), 50);
      } catch (e) { console.error("showChecklistMenu error", e); }
    },

    exportData: () => { try { new Notice("Exporting..."); if (app && app.commands && app.commands.executeCommandById) app.commands.executeCommandById('templater-obsidian:insert-Templates/Export Data to CSV.md'); } catch(e){console.error(e);} }
  };

  // -----------------------
  // Load pages + raw
  // -----------------------
  const pages = dv.pages('"Activities"').values;
  const rawCache = {};
  await Promise.all(pages.map(async p => { try { rawCache[p.file.path] = await dv.io.load(p.file.path); } catch(e){ rawCache[p.file.path] = ""; } }));

  // -----------------------
  // Build dataset (today only)
  // -----------------------
  const activities = pages.map(p => {
    const raw = rawCache[p.file.path] || "";
    let totalToday = 0;
    for (const m of raw.matchAll(entryRegex)) {
      const minutes = Number(m[1]); const date = m[2];
      if (date === TODAY_ISO) totalToday += minutes;
    }
    return {
      name: p.name || p.file.name,
      path: p.file.path,
      link: p.file.link,
      category: p.category || "General",
      type: p.type,
      emoji: p.emoji || "⭐",
      totalToday,
      active_timer: (p.active_timer === true),
      current_start: p.current_start || "",
      last_tracked_date: p.last_tracked_date || "",
      goal_daily: p.goal_daily || 60,
      current_streak: p.current_streak || 0,
      highest_streak: p.highest_streak || 0,
      raw
    };
  });

  const timeActivities = activities.filter(a => a.type === 'time');
  const checklistActivities = activities.filter(a => a.type === 'checkbox');
  const totalTodayMinutes = timeActivities.reduce((s,a) => s + (a.totalToday || 0), 0);

  // -----------------------
  // Build UI (3-column)
  // -----------------------
  const root = mk({ width: '100%', margin: '8px 0', color: '#cbd5e1' });
  const topbar = mk({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' });
  topbar.innerHTML = `<div style="font-size:20px;font-weight:700;color:#e6eef8">Today's Dashboard</div><div style="font-size:12px;color:#94a3b8">Last updated: ${new Date().toLocaleString()}</div>`;
  root.appendChild(topbar);

  const grid = mk({ display: 'grid', gridTemplateColumns: '380px 460px 360px', gap: '18px', alignItems: 'start' });

  // ========== LEFT column (live timers) ==========
  const leftCol = mk();
  const timeCard = mk(); applyCardStyles(timeCard);
  timeCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="font-size:14px;font-weight:700;color:#e6eef8">⏱️ Time Tracking (today)</div><div style="font-size:12px;color:#94a3b8">${totalTodayMinutes} m</div></div>`;
  const actList = mk({ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' });
  timeActivities.sort((a,b) => (b.totalToday || 0) - (a.totalToday || 0));
  for (let i = 0; i < timeActivities.length; i++) {
    const a = timeActivities[i];
    const row = document.createElement('div');
    row.style.display = 'flex'; row.style.justifyContent = 'space-between'; row.style.alignItems = 'center';
    row.style.padding = '8px'; row.style.borderRadius = '8px'; row.style.background = 'rgba(255,255,255,0.01)';

    const leftG = document.createElement('div');
    leftG.style.display = 'flex'; leftG.style.alignItems = 'center'; leftG.style.gap = '10px';
    const clockEl = document.createElement('div'); clockEl.id = idForPath(a.path) + '_clock'; clockEl.style.width = '18px'; clockEl.style.height = '18px'; clockEl.style.display = 'inline-flex'; clockEl.style.alignItems = 'center'; clockEl.style.justifyContent = 'center'; clockEl.style.borderRadius = '6px'; clockEl.style.fontSize = '12px'; clockEl.style.color = '#fff'; clockEl.style.visibility = a.active_timer ? 'visible' : 'hidden'; clockEl.textContent = '🕒';
    leftG.appendChild(clockEl);
    const dot = document.createElement('span'); dot.style.width = '12px'; dot.style.height = '12px'; dot.style.borderRadius = '50%'; dot.style.display = 'inline-block'; dot.style.background = COLORS[i % COLORS.length];
    leftG.appendChild(dot);
    const meta = document.createElement('div'); const link = document.createElement('a'); link.href = a.link; link.textContent = `${a.emoji} ${a.name}`; link.style.color = '#e6eef8'; link.style.textDecoration = 'none'; const cat = document.createElement('div'); cat.textContent = a.category || ''; cat.style.fontSize = '12px'; cat.style.color = '#94a3b8'; meta.appendChild(link); meta.appendChild(cat); leftG.appendChild(meta);

    const rightG = document.createElement('div'); rightG.style.display = 'flex'; rightG.style.alignItems = 'center'; rightG.style.gap = '8px';
    const totalEl = document.createElement('div'); totalEl.id = idForPath(a.path) + '_total'; const h = Math.floor((a.totalToday || 0) / 60), m = (a.totalToday || 0) % 60; totalEl.textContent = a.totalToday ? `${h}h ${m}m` : '—'; totalEl.style.fontWeight = '700'; totalEl.style.color = '#cbd5e1';
    rightG.appendChild(totalEl);
    const liveEl = document.createElement('div'); liveEl.id = idForPath(a.path) + '_live'; liveEl.dataset.liveStart = a.active_timer && a.current_start ? a.current_start : ''; liveEl.style.minWidth = '56px'; liveEl.style.textAlign = 'right'; liveEl.style.fontFamily = 'monospace'; liveEl.style.color = '#94a3b8'; if (a.active_timer && a.current_start) { const ms = Date.now() - new Date(a.current_start).getTime(); liveEl.textContent = formatElapsed(ms); } else liveEl.textContent = ''; rightG.appendChild(liveEl);
    const startBtn = document.createElement('button'); startBtn.id = idForPath(a.path) + '_start'; startBtn.textContent = '▶'; startBtn.style.cursor = 'pointer'; startBtn.style.display = a.active_timer ? 'none' : 'inline-block'; startBtn.onclick = (e) => { e.stopPropagation(); window.todayDashboardActions.startTimer(a.path); }; rightG.appendChild(startBtn);
    const stopBtn = document.createElement('button'); stopBtn.id = idForPath(a.path) + '_stop'; stopBtn.textContent = '⏹'; stopBtn.style.cursor = 'pointer'; stopBtn.style.display = a.active_timer ? 'inline-block' : 'none'; stopBtn.onclick = (e) => { e.stopPropagation(); window.todayDashboardActions.stopTimer(a.path); }; rightG.appendChild(stopBtn);

    row.appendChild(leftG); row.appendChild(rightG); actList.appendChild(row);
    setRunningUI(a.path, a.active_timer ? a.current_start : null);
    setControlsVisibility(a.path, a.active_timer);
  }
  timeCard.appendChild(actList);
  leftCol.appendChild(timeCard);

  // Checklist: only checkbox visible; actions appear when clicked
  const checkCard = mk({ marginTop: '12px' }); applyCardStyles(checkCard);
  checkCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:14px;font-weight:700;color:#e6eef8">📋 Checklist</div><div style="font-size:12px;color:#94a3b8">${checklistActivities.length}</div></div>`;
  const checkListEl = mk({ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' });
  for (const a of checklistActivities) {
    const row = document.createElement('div');
    row.style.display = 'flex'; row.style.justifyContent = 'space-between'; row.style.alignItems = 'center'; row.style.padding = '8px'; row.style.borderRadius = '8px'; row.style.background = 'rgba(255,255,255,0.01)';
    row.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.showChecklistMenu(ev, a.path, a.name); };

    const left = document.createElement('div'); left.style.display = 'flex'; left.style.alignItems = 'center'; left.style.gap = '8px';
    const ck = document.createElement('span'); ck.dataset.ckPath = a.path;
    if (a.last_tracked_date === TODAY_ISO) { ck.style.background = '#34d399'; ck.textContent = '✅'; } else { ck.style.background = 'rgba(255,255,255,0.02)'; ck.textContent = ''; }
    ck.style.display = 'inline-flex'; ck.style.alignItems = 'center'; ck.style.justifyContent = 'center'; ck.style.width = '18px'; ck.style.height = '18px'; ck.style.borderRadius = '6px'; ck.style.cursor = 'pointer'; ck.style.fontSize = '12px';
    // clicking checkbox should open menu too
    ck.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.showChecklistMenu(ev, a.path, a.name); };
    const nameEl = document.createElement('div'); nameEl.textContent = a.name; nameEl.style.cursor = 'pointer'; nameEl.style.color = '#e6eef8'; nameEl.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.openActivity(a.path); };
    left.appendChild(ck); left.appendChild(nameEl);

    row.appendChild(left);
    checkListEl.appendChild(row);
  }
  checkCard.appendChild(checkListEl);
  leftCol.appendChild(checkCard);

  grid.appendChild(leftCol);

  // ========== MIDDLE column: streaks (two-line sparklines) ==========
  const midCol = mk();
  const streakCard = mk(); applyCardStyles(streakCard);
  streakCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="font-size:14px;font-weight:700;color:#e6eef8">🔥 Streaks</div><div style="font-size:12px;color:#94a3b8">Day · Week · Month</div></div>`;
  const streakList = mk({ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' });
  
  // ---------- Legend: show which colour = current / best streak ----------
const legendWrap = document.createElement('div');
legendWrap.style.display = 'flex';
legendWrap.style.gap = '10px';
legendWrap.style.alignItems = 'center';
legendWrap.style.marginBottom = '8px';

/* Small legend item builder */
function makeLegendItem(color, label) {
  const r = document.createElement('div');
  r.style.display = 'flex';
  r.style.alignItems = 'center';
  r.style.gap = '8px';
  
  const dot = document.createElement('span');
  dot.style.width = '12px';
  dot.style.height = '12px';
  dot.style.borderRadius = '6px';
  dot.style.background = color;
  dot.style.display = 'inline-block';
  dot.style.boxShadow = '0 2px 6px rgba(0,0,0,0.3)';
  
  const txt = document.createElement('div');
  txt.textContent = label;
  txt.style.fontSize = '12px';
  txt.style.color = '#cbd5e1';
  
  r.appendChild(dot);
  r.appendChild(txt);
  return r;
}

// colours must match what your sparkline drawing uses
legendWrap.appendChild(makeLegendItem('#34d399', 'Current streak'));
legendWrap.appendChild(makeLegendItem('#7c3aed', 'Best / Highest streak'));

// place legend below header inside streakCard
streakCard.appendChild(legendWrap);


  // pick top items by current streak
  const bestStreaks = [...activities].sort((a,b) => b.current_streak - a.current_streak).slice(0,8);
  for (const a of bestStreaks) {
    const row = document.createElement('div'); row.style.display='flex'; row.style.justifyContent='space-between'; row.style.alignItems='center'; row.style.padding='8px'; row.style.borderRadius='8px'; row.style.background='rgba(255,255,255,0.01)';
    const left = document.createElement('div'); left.style.display='flex'; left.style.gap='10px'; left.style.alignItems='center';
    const dot = document.createElement('span'); dot.style.width='10px'; dot.style.height='10px'; dot.style.borderRadius='50%'; dot.style.background = COLORS[Math.floor(Math.random()*COLORS.length)];
    const meta = document.createElement('div'); const name = document.createElement('div'); name.textContent = a.name; name.style.fontWeight='600'; name.style.color='#e2e8f0'; const sub = document.createElement('div'); sub.textContent = `${a.current_streak} days`; sub.style.fontSize='12px'; sub.style.color='#94a3b8';
    meta.appendChild(name); meta.appendChild(sub); left.appendChild(dot); left.appendChild(meta);

    // two-line sparkline canvas: green = current, purple = highest
    const right = document.createElement('div'); right.style.textAlign='right';
    const spark = document.createElement('canvas'); spark.width = 220; spark.height = 36; spark.style.display = 'block';
    const ctx = spark.getContext('2d'); ctx.clearRect(0,0,spark.width,spark.height);

    // create smooth synthetic history lines from 0 -> value to visualise difference
    const points = 9;
    const curr = a.current_streak || 0;
    const bestv = a.highest_streak || 0;
    const currSeries = new Array(points).fill(0).map((_,i) => Math.round(curr * (0.2 + 0.8 * (i/(points-1)))));
    const bestSeries = new Array(points).fill(0).map((_,i) => Math.round(bestv * (0.2 + 0.8 * (i/(points-1)))));

    function drawLine(series, color, width=2) {
      const maxv = Math.max(...series,1);
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (let i=0;i<series.length;i++){
        const x = 4 + (i/(series.length-1))*(spark.width-8);
        const y = spark.height - 4 - ((series[i]/maxv)*(spark.height-8));
        if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }

    // draw background grid faint
    ctx.strokeStyle = 'rgba(255,255,255,0.02)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx=0; gx<3; gx++){ const yy = 4 + gx*((spark.height-8)/2); ctx.moveTo(4,yy); ctx.lineTo(spark.width-4,yy); }
    ctx.stroke();

    drawLine(bestSeries, '#7c3aed', 2); // best = purple (behind)
    drawLine(currSeries, '#34d399', 2); // current = green (front)

    right.appendChild(spark);
    row.appendChild(left); row.appendChild(right); streakList.appendChild(row);
  }

  streakCard.appendChild(streakList);
  midCol.appendChild(streakCard);

  // goals card (unchanged)
  const goalsCard = mk({ marginTop: '12px' }); applyCardStyles(goalsCard);
  goalsCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="font-size:14px;font-weight:700;color:#e6eef8">🎯 Daily Goals</div><div style="color:#94a3b8;font-size:12px">Progress vs goal_daily</div></div>`;
  const goalsList = mk({ marginTop:'8px', display:'flex', flexDirection:'column', gap:'10px' });
  const goalSorted = [...timeActivities].sort((a,b)=> Math.round(((b.totalToday||0)/(b.goal_daily||60))*100) - Math.round(((a.totalToday||0)/(a.goal_daily||60))*100)).slice(0,12);
  for (const a of goalSorted) {
    const row = document.createElement('div'); row.style.display='flex'; row.style.justifyContent='space-between'; row.style.alignItems='center';
    const left = document.createElement('div'); left.style.display='flex'; left.style.flexDirection='column';
    const top = document.createElement('div'); top.style.display='flex'; top.style.alignItems='center'; top.style.gap='8px';
    const dot = document.createElement('span'); dot.style.width='8px'; dot.style.height='8px'; dot.style.borderRadius='50%'; dot.style.background = COLORS[Math.floor(Math.random()*COLORS.length)];
    const name = document.createElement('div'); name.textContent = a.name; name.style.fontWeight='600'; name.style.color='#e6eef8';
    top.appendChild(dot); top.appendChild(name);
    const prog = document.createElement('div'); const percent = Math.round(((a.totalToday||0)/(a.goal_daily||60))*100); const clamped = Math.max(0, Math.min(100, percent));
    const pbWrap = document.createElement('div'); pbWrap.style.width='220px'; pbWrap.style.height='10px'; pbWrap.style.background='rgba(255,255,255,0.03)'; pbWrap.style.borderRadius='8px'; pbWrap.style.overflow='hidden'; pbWrap.style.marginTop='6px';
    const pbFill = document.createElement('div'); pbFill.style.height='100%'; pbFill.style.width = Math.min(100,Math.max(0,clamped)) + '%'; pbFill.style.background = clamped >= 100 ? '#34d399' : '#7c3aed';
    pbWrap.appendChild(pbFill);
    left.appendChild(top); left.appendChild(pbWrap);
    const right = document.createElement('div'); right.style.textAlign='right'; right.innerHTML = `<div style="font-weight:700;color:#e6eef8">${a.totalToday || 0}m</div><div style="font-size:12px;color:#94a3b8">${a.goal_daily}m • ${clamped}%</div>`;
    row.appendChild(left); row.appendChild(right); goalsList.appendChild(row);
  }
  goalsCard.appendChild(goalsList);
  midCol.appendChild(goalsCard);
  grid.appendChild(midCol);

  // ===== RIGHT column: totals + pie =====
  const rightCol = mk();
  const totalCard = mk(); applyCardStyles(totalCard);
  totalCard.style.display = 'flex'; totalCard.style.flexDirection = 'column'; totalCard.style.alignItems = 'center'; totalCard.style.justifyContent = 'center';
  totalCard.innerHTML = `<div style="font-size:12px;color:#94a3b8">📈 Today's Total</div><div style="font-size:28px;font-weight:800;color:#e6eef8;margin-top:6px">${totalTodayMinutes} m</div><div style="font-size:12px;color:#94a3b8;margin-top:6px">${(totalTodayMinutes/60).toFixed(1)} hrs</div>`;
  rightCol.appendChild(totalCard);

  const pieCard = mk({ marginTop: '12px' }); applyCardStyles(pieCard);
  pieCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="font-size:14px;font-weight:700;color:#e6eef8">📊 Category Distribution (today)</div><div style="font-size:12px;color:#94a3b8">By minutes</div></div>`;
  const pieWrap = mk({ display:'flex', gap:'12px', alignItems:'center', marginTop:'8px' });
  const pieCanvas = document.createElement('canvas'); pieCanvas.width = 180; pieCanvas.height = 180; pieCanvas.style.width = '180px'; pieCanvas.style.height = '180px';
  const legendEl = mk({ display:'flex', flexDirection:'column', gap:'8px' });
  const byCategory = {};
  for (const a of timeActivities) byCategory[a.category] = (byCategory[a.category] || 0) + (a.totalToday || 0);
  const cats = Object.keys(byCategory);
  const vals = cats.map(c => byCategory[c] || 0);
  const tot = vals.reduce((s,x)=>s+x,0) || 1;
  const ctx = pieCanvas.getContext('2d'); ctx.clearRect(0,0,pieCanvas.width,pieCanvas.height);
  let ang = -Math.PI/2;
  for (let i=0;i<cats.length;i++) {
    const v = vals[i]; const aang = (v/tot)*Math.PI*2;
    ctx.beginPath(); ctx.moveTo(pieCanvas.width/2, pieCanvas.height/2);
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.arc(pieCanvas.width/2, pieCanvas.height/2, pieCanvas.width/2 - 8, ang, ang + aang); ctx.closePath(); ctx.fill();
    ang += aang;
    const row = document.createElement('div'); row.style.display='flex'; row.style.alignItems='center'; row.style.gap='8px';
    const dot = document.createElement('span'); dot.style.width='12px'; dot.style.height='12px'; dot.style.borderRadius='6px'; dot.style.background = COLORS[i % COLORS.length];
    const lab = document.createElement('div'); lab.textContent = cats[i] + ` • ${vals[i]} m`; lab.style.color = '#cbd5e1'; row.appendChild(dot); row.appendChild(lab); legendEl.appendChild(row);
  }
  ctx.fillStyle = '#101010'; ctx.beginPath(); ctx.arc(pieCanvas.width/2, pieCanvas.height/2, pieCanvas.width/2 * 0.45, 0, Math.PI*2); ctx.fill();
  pieWrap.appendChild(pieCanvas); pieWrap.appendChild(legendEl); pieCard.appendChild(pieWrap);
  rightCol.appendChild(pieCard);

  grid.appendChild(rightCol);
  root.appendChild(grid);
  container.appendChild(root);

  // start live ticker
  startLiveTimerTicker();

  const took = Math.round(performance.now() - startT);
  console.log(`Today's dashboard updated (streaks+checklist) loaded in ${took}ms`);
})();
```


# Only streak chart



```dataviewjs
// Streak charts for ALL activities (time, checkbox or any type)
// Paste/replace your previous streak-card DataviewJS block with this.

(async () => {
  const container = dv.container;
  // config
  const historyDays = 90;       // show last N days
  const pxPerDay    = 8;        // horizontal zoom
  const initialVisible = 12;    // show first N activities, use Show all to render rest
  const alwaysShowAll = false;  // set true to always render everything
  const COLORS = { current:'#34d399', best:'#7c3aed', grid:'rgba(255,255,255,0.03)' };

  // helpers
  function buildDayList(days) {
    const out = [];
    const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - (days - 1));
    for (let i=0;i<days;i++){ out.push(new Date(d.getTime())); d.setDate(d.getDate()+1); }
    return out;
  }
  const dayList = buildDayList(historyDays);
  const dayISOs = dayList.map(d => d.toISOString().slice(0,10));

  function parseDatesFromRaw(raw) {
    const out = [];
    if (!raw) return out;
    const re = /Date:\s*(\d{4}-\d{2}-\d{2})/g;
    let m;
    while ((m = re.exec(raw)) !== null) out.push(m[1]);
    return out;
  }

  function mk(css={}) { const el = document.createElement('div'); Object.assign(el.style, css); return el; }

  // load activity pages (no type filter — include everything under Activities)
  const pages = dv.pages('"Activities"').values;
  const rawCache = {};
  await Promise.all(pages.map(async p => {
    try { rawCache[p.file.path] = await dv.io.load(p.file.path); } catch(e) { rawCache[p.file.path] = ""; }
  }));

  // build dataset for ALL activities (time, checkbox, other)
  const dataset = pages.map(p => {
    const raw = rawCache[p.file.path] || "";
    const dates = parseDatesFromRaw(raw);
    const hasOn = {};
    for (const d of dates) hasOn[d] = (hasOn[d] || 0) + 1;

    const presence = dayISOs.map(d => !!hasOn[d]);
    const running = new Array(presence.length).fill(0);
    const best_so_far = new Array(presence.length).fill(0);
    let cur = 0, best = 0;
    for (let i=0;i<presence.length;i++) {
      if (presence[i]) { cur += 1; if (cur > best) best = cur; } else cur = 0;
      running[i] = cur; best_so_far[i] = best;
    }
    const overallCurrent = running[running.length - 1] || 0;
    const overallHighest = Math.max(...best_so_far, 0);

    return {
      name: p.name || p.file.name,
      path: p.file.path,
      link: p.file.link,
      category: p.category || "General",
      type: p.type || 'unknown',
      presence, running, best_so_far, overallCurrent, overallHighest
    };
  });

  // pick only activities that have any presence in the history window OR all (your choice)
  // here we include every activity that has at least one presence in the window OR any activity with nonzero overall streak/highest
  let allActivities = dataset.filter(d => (d.presence.some(v=>v)) || d.overallCurrent > 0 || d.overallHighest > 0);

  // if you want literally *every* activity (even those with zero presence) uncomment:
  // allActivities = dataset;

  // sort by current streak then highest then name
  allActivities.sort((a,b) => (b.overallCurrent - a.overallCurrent) || (b.overallHighest - a.overallHighest) || a.name.localeCompare(b.name));

  // UI card
  const card = mk({ background: "linear-gradient(180deg, rgba(12,12,16,0.9), rgba(8,8,12,0.9))",
                    borderRadius:'12px', padding:'12px', color:'#cbd5e1', boxShadow:'0 8px 24px rgba(0,0,0,0.6)',
                    border:'1px solid rgba(255,255,255,0.03)', fontFamily:'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial', marginBottom:'8px' });

  // header + legend
  const header = mk({ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' });
  header.innerHTML = `<div style="font-size:14px;font-weight:700;color:#e6eef8">🔥 Streaks</div><div style="font-size:12px;color:#94a3b8">Day · Week · Month</div>`;
  card.appendChild(header);

  const legend = mk({ display:'flex', gap:'10px', alignItems:'center', marginBottom:'10px' });
  const makeLegendItem = (c, t) => { const w = mk({ display:'flex', gap:'8px', alignItems:'center' }); const dot = mk({ width:'12px', height:'12px', borderRadius:'6px', background:c, boxShadow:'0 2px 6px rgba(0,0,0,0.3)' }); const txt = mk({}); txt.textContent = t; txt.style.fontSize='12px'; txt.style.color='#cbd5e1'; w.appendChild(dot); w.appendChild(txt); return w; };
  legend.appendChild(makeLegendItem(COLORS.current, 'Current streak'));
  legend.appendChild(makeLegendItem(COLORS.best, 'Best / Highest streak'));
  card.appendChild(legend);

  // container for rows
  const listWrap = mk({ display:'flex', flexDirection:'column', gap:'12px' });

  // show-more control
  const totalCount = allActivities.length;
  let showingAll = alwaysShowAll || (totalCount <= initialVisible);

  function renderRows(items) {
    listWrap.innerHTML = '';
    for (const a of items) {
      const row = mk({ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px', borderRadius:'8px', background:'rgba(255,255,255,0.01)' });

      // left meta
      const left = mk({ display:'flex', flexDirection:'column' });
      const title = mk({}); title.textContent = a.name; title.style.fontWeight='700'; title.style.color='#e6eef8';
      const sub = mk({}); sub.textContent = `${a.overallCurrent} days`; sub.style.fontSize='12px'; sub.style.color='#94a3b8';
      left.appendChild(title); left.appendChild(sub);

      // right: chart area
      const right = mk({ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'6px', width:'66%' });

      const mini = mk({ fontSize:'12px', color:'#94a3b8' }); mini.textContent = `best: ${a.overallHighest} • now: ${a.overallCurrent}`;
      right.appendChild(mini);

      const sc = mk({ overflowX:'auto', width:'100%', paddingBottom:'6px' });
      const canvas = document.createElement('canvas');
      const totalW = Math.max(historyDays * pxPerDay, 300);
      canvas.width = totalW; canvas.height = 64;
      canvas.style.width = canvas.width + 'px'; canvas.style.height = canvas.height + 'px'; canvas.style.display = 'block';
      sc.appendChild(canvas);
      right.appendChild(sc);

      const ticks = mk({ display:'flex', justifyContent:'space-between', fontSize:'10px', color:'#6b7280', width: canvas.style.width });
      ticks.innerHTML = `<div>${dayISOs[0]}</div><div>${dayISOs[Math.floor(dayISOs.length/2)]}</div><div>${dayISOs[dayISOs.length-1]}</div>`;
      right.appendChild(ticks);

      row.appendChild(left); row.appendChild(right);
      listWrap.appendChild(row);

      // render chart
      const ctx = canvas.getContext('2d'); ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 1; ctx.beginPath();
      for (let g=0; g<=3; g++){ const y = 6 + g * ((canvas.height-12)/3); ctx.moveTo(0,y); ctx.lineTo(canvas.width,y); } ctx.stroke();

      const maxV = Math.max(...a.running, ...a.best_so_far, 1);
      function xFor(i){ return Math.round((i/(dayISOs.length-1))*(canvas.width-8) + 4); }
      function yFor(v){ return Math.round(canvas.height - 4 - ((v / maxV) * (canvas.height - 12))); }

      // draw best (behind)
      ctx.beginPath(); ctx.strokeStyle = COLORS.best; ctx.lineWidth = 2;
      for (let i=0;i<a.best_so_far.length;i++){ const x=xFor(i), y=yFor(a.best_so_far[i]); if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); } ctx.stroke();

      // draw current
      ctx.beginPath(); ctx.strokeStyle = COLORS.current; ctx.lineWidth = 2.25; ctx.lineJoin='round'; ctx.lineCap='round';
      for (let i=0;i<a.running.length;i++){ const x=xFor(i), y=yFor(a.running[i]); if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); } ctx.stroke();

      // markers
      const idxBest = a.best_so_far.lastIndexOf(a.overallHighest);
      const idxCur  = a.running.lastIndexOf(a.overallCurrent);
      if (idxBest >= 0) { const bx=xFor(idxBest), by=yFor(a.best_so_far[idxBest]); ctx.fillStyle = COLORS.best; ctx.beginPath(); ctx.arc(bx,by,3.5,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#0b0b0b'; ctx.font='10px Inter, Arial'; ctx.textAlign='center'; ctx.fillText('B', bx, by+3.5); }
      if (idxCur >= 0)  { const cx=xFor(idxCur), cy=yFor(a.running[idxCur]); ctx.fillStyle = COLORS.current; ctx.beginPath(); ctx.arc(cx,cy,3.5,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#0b0b0b'; ctx.font='10px Inter, Arial'; ctx.textAlign='center'; ctx.fillText('C', cx, cy+3.5); }

      // tooltip (simple)
      const tooltip = mk({ position:'absolute', pointerEvents:'none', background:'rgba(10,10,12,0.95)', color:'#e6eef8', padding:'6px 8px', borderRadius:'8px', fontSize:'12px', boxShadow:'0 8px 24px rgba(0,0,0,0.6)', display:'none', zIndex:'9999' });
      document.body.appendChild(tooltip);

      sc.addEventListener('mousemove', (ev) => {
        const rect = canvas.getBoundingClientRect();
        const scrollLeft = sc.scrollLeft;
        const localX = ev.clientX - rect.left + scrollLeft;
        const clampedX = Math.max(0, Math.min(localX, canvas.width));
        const frac = (clampedX - 4) / (canvas.width - 8);
        const idx = Math.round(frac * (dayISOs.length - 1));
        if (idx < 0 || idx >= dayISOs.length) { tooltip.style.display='none'; return; }
        const date = dayISOs[idx];
        const vr = a.running[idx] || 0;
        const vb = a.best_so_far[idx] || 0;
        tooltip.style.display = 'block';
        tooltip.innerHTML = `<div style="font-weight:700;margin-bottom:4px">${a.name}</div><div style="font-size:12px;color:#9aa6b2">${date}</div><div style="margin-top:6px"><span style="color:${COLORS.current};font-weight:700">●</span> Current: ${vr} days</div><div><span style="color:${COLORS.best};font-weight:700">●</span> Best: ${vb} days</div>`;
        const pad = 10;
        let leftPos = ev.pageX + 12;
        let topPos = ev.pageY + 12;
        if (leftPos + tooltip.offsetWidth > window.pageXOffset + window.innerWidth - pad) leftPos = window.pageXOffset + window.innerWidth - tooltip.offsetWidth - pad;
        if (topPos + tooltip.offsetHeight > window.pageYOffset + window.innerHeight - pad) topPos = ev.pageY - tooltip.offsetHeight - 12;
        tooltip.style.left = leftPos + 'px'; tooltip.style.top = topPos + 'px';
      });
      sc.addEventListener('mouseleave', () => { tooltip.style.display = 'none'; });
      canvas.addEventListener('click', () => { try { const file = app.vault.getAbstractFileByPath(a.path); if (file) app.workspace.openLinkText(a.path, '', false); } catch(e){} });

      sc.scrollLeft = sc.scrollWidth; // scroll to latest
    }
  }

  // controls and rendering
  const controlWrap = mk({ display:'flex', justifyContent:'center', marginTop:'6px' });
  const toggleBtn = document.createElement('button');
  Object.assign(toggleBtn.style, { background:'transparent', border:'1px solid rgba(255,255,255,0.06)', color:'#cbd5e1', padding:'6px 10px', borderRadius:'8px', cursor:'pointer' });
  toggleBtn.onclick = () => { showingAll = !showingAll; updateRender(); };
  controlWrap.appendChild(toggleBtn);

  card.appendChild(listWrap);
  card.appendChild(controlWrap);
  container.appendChild(card);

  function updateRender(){
    const toShow = showingAll ? allActivities : allActivities.slice(0, Math.min(initialVisible, allActivities.length));
    renderRows(toShow);
    if (!alwaysShowAll && totalCount > initialVisible) {
      controlWrap.style.display = 'flex';
      toggleBtn.textContent = showingAll ? `Show fewer (${initialVisible})` : `Show all (${totalCount})`;
    } else controlWrap.style.display = 'none';
  }

  updateRender();

  // note: Dataview re-runs this block when the vault changes / Dataview refresh is triggered,
  // so newly added or removed activity files will be included automatically next run.
  console.log(`Rendered ${Math.min(showingAll ? allActivities.length : initialVisible, allActivities.length)} / ${allActivities.length} activities`);
})();

```




```dataviewjs
// Today's Dashboard — updated: fixed layout overflow + streaks moved under checklist
// Today's Dashboard — defensive layout + responsive streak canvases (use this entire block)
// Today's Dashboard — updated: streaks moved under Checklist on left
// Today's Dashboard — layout-fixed: streaks under checklist (replace entire block)
(async () => {
  const startT = performance.now();
  const container = dv.container;
  container.innerHTML = "";

  // -----------------------
  // Config & helpers
  // -----------------------
  const TODAY_ISO = new Date().toISOString().slice(0,10);
  const entryRegex = /Duration:\s*\*{0,2}?(\d+)\*{0,2}?\s*min[\s\S]*?Date:\s*(\d{4}-\d{2}-\d{2})/ig;
  const COLORS = ['#7c3aed','#06b6d4','#34d399','#f97316','#f59e0b','#ef4444'];

  function mk(cssObj = {}) { const el = document.createElement('div'); for (const k in cssObj) el.style[k] = cssObj[k]; return el; }
  function applyCardStyles(el) {
    el.style.background = "linear-gradient(180deg, rgba(12,12,16,0.95), rgba(8,8,12,0.95))";
    el.style.borderRadius = "12px";
    el.style.padding = "14px";
    el.style.boxShadow = "0 8px 24px rgba(0,0,0,0.6)";
    el.style.border = "1px solid rgba(255,255,255,0.03)";
    el.style.color = "#cbd5e1";
    el.style.fontFamily = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial';
    el.style.boxSizing = 'border-box';
  }
  function idForPath(path) { return ('id_' + path.replace(/[^\w]/g, '_')).slice(0, 64); }
  function formatElapsed(ms) {
    if (!ms || ms < 0) ms = 0;
    const totalSec = Math.floor(ms / 1000);
    const s = totalSec % 60;
    const m = Math.floor((totalSec / 60) % 60);
    const h = Math.floor(totalSec / 3600);
    return h > 0 ? `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }

  // update checkbox UI (used after marking)
  function updateCheckboxUIByPath(path, state) {
    try {
      const el = document.querySelector(`[data-ck-path="${CSS.escape(path)}"]`);
      if (!el) return;
      el.style.transition = "all .12s ease";
      el.style.display = "inline-flex";
      el.style.alignItems = "center";
      el.style.justifyContent = "center";
      el.style.width = "18px";
      el.style.height = "18px";
      el.style.borderRadius = "6px";
      el.style.fontSize = "12px";
      el.style.cursor = "pointer";
      if (state === "done") { el.style.background = "#34d399"; el.textContent = "✅"; el.title = "Done — click to change"; }
      else if (state === "missed") { el.style.background = "#ef4444"; el.textContent = "❌"; el.title = "Missed — click to change"; }
      else if (state === "skipped") { el.style.background = "#f59e0b"; el.textContent = "⏭️"; el.title = "Skipped — click to change"; }
      else { el.style.background = "rgba(255,255,255,0.02)"; el.textContent = ""; el.title = "Not marked — click to mark"; }
    } catch (e) { console.error("updateCheckboxUIByPath error", e); }
  }

  // timer helpers
  function setRunningUI(path, startedISO) {
    const clockEl = document.getElementById(idForPath(path) + '_clock');
    const liveEl = document.getElementById(idForPath(path) + '_live');
    if (!liveEl) return;
    try {
      const startMs = startedISO ? (new Date(startedISO)).getTime() : null;
      if (startMs) {
        clockEl && (clockEl.style.visibility = 'visible');
        const now = Date.now();
        liveEl.textContent = formatElapsed(now - startMs);
        liveEl.dataset.started = startedISO;
      } else {
        clockEl && (clockEl.style.visibility = 'hidden');
        liveEl.textContent = '';
        liveEl.dataset.started = '';
      }
    } catch (e) { console.error(e); }
  }
  function setControlsVisibility(path, isRunning) {
    const startBtn = document.getElementById(idForPath(path) + '_start');
    const stopBtn = document.getElementById(idForPath(path) + '_stop');
    if (startBtn) startBtn.style.display = isRunning ? 'none' : 'inline-block';
    if (stopBtn) stopBtn.style.display = isRunning ? 'inline-block' : 'none';
  }

  // live ticker
  let liveTicker = null;
  function startLiveTimerTicker() {
    if (liveTicker) clearInterval(liveTicker);
    liveTicker = setInterval(() => {
      const els = document.querySelectorAll('[data-live-start]');
      for (const el of els) {
        const ds = el.dataset.liveStart;
        if (!ds) { el.textContent = ''; continue; }
        const ms = Date.now() - new Date(ds).getTime();
        el.textContent = formatElapsed(ms);
      }
    }, 1000);
  }

  // -----------------------
  // Actions (start/stop/checklist)
  // -----------------------
  window.todayDashboardActions = {
    openActivity: async (path) => { try { const file = app.vault.getAbstractFileByPath(path); if (!file) { new Notice("Activity not found"); return; } const leaf = app.workspace.getLeaf(); await leaf.openFile(file); } catch(e){console.error(e);} },
    startTimer: async (path) => {
      try {
        const nowISO = (new Date()).toISOString();
        setRunningUI(path, nowISO);
        setControlsVisibility(path, true);
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        if (/active_timer:\s*false/i.test(content)) content = content.replace(/active_timer:\s*false/i, "active_timer: true");
        else if (!/active_timer:/i.test(content)) content = content.replace(/^---\n([\s\S]*?)\n---/i, (m)=> m + `\nactive_timer: true`);
        if (/current_start:\s*".*?"/i.test(content)) content = content.replace(/current_start:\s*".*?"/i, `current_start: "${nowISO}"`);
        else content = content.replace(/^---\n([\s\S]*?)\n---/i, (m)=> m + `\ncurrent_start: "${nowISO}"`);
        const timeStr = (new Date()).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
        const entry = `⏱️ **Started:** ${timeStr}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## Time Entries\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        const liveEl = document.getElementById(idForPath(path) + '_live');
        if (liveEl) liveEl.dataset.liveStart = nowISO;
        startLiveTimerTicker();
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("▶️ Timer started");
      } catch (e) { console.error("startTimer err", e); new Notice("Start failed"); }
    },
    stopTimer: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        const content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        const fm = cache?.frontmatter;
        if (!fm || !fm.current_start) { new Notice("No running timer"); setRunningUI(path, null); setControlsVisibility(path, false); return; }
        const startTime = new Date(fm.current_start);
        const end = new Date();
        const durationMin = Math.round((end - startTime) / 60000);
        setRunningUI(path, null);
        setControlsVisibility(path, false);
        let updated = content;
        updated = updated.replace(/active_timer:\s*true/i, "active_timer: false");
        updated = updated.replace(/current_start:\s*".*?"/i, 'current_start: ""');
        const oldTotal = Number(fm?.total_today || 0);
        updated = updated.replace(/total_today:\s*\d+/i, `total_today: ${oldTotal + durationMin}`);
        const today = new Date().toISOString().slice(0,10);
        updated = updated.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        let currentStreak = fm?.current_streak || 0; let highestStreak = fm?.highest_streak || 0;
        const lastTracked = fm?.last_tracked_date || "";
        if (lastTracked === "") currentStreak = 1;
        else {
          const diffDays = Math.floor((new Date(today) - new Date(lastTracked))/(1000*60*60*24));
          if (diffDays === 0) {}
          else if (diffDays === 1) currentStreak++;
          else currentStreak = 1;
        }
        if (currentStreak > highestStreak) highestStreak = currentStreak;
        updated = updated.replace(/current_streak:\s*\d+/i, `current_streak: ${currentStreak}`);
        updated = updated.replace(/highest_streak:\s*\d+/i, `highest_streak: ${highestStreak}`);
        const startStr = startTime.toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
        const endStr = end.toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
        const entry = `✅ **${startStr} → ${endStr}** | Duration: **${durationMin} min** | Date: ${today}`;
        const lines = updated.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*Time Entries/i) || l.match(/^##\s*📅 Tracking History/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); updated = lines.join("\n"); } else { updated += `\n\n## Time Entries\n\n${entry}\n`; }
        await app.vault.modify(file, updated);
        const totalEl = document.getElementById(idForPath(path) + '_total');
        if (totalEl) {
          const newRaw = await dv.io.load(path);
          let newTotal = 0;
          for (const m of newRaw.matchAll(entryRegex)) {
            const min = Number(m[1]); const date = m[2];
            if (date === TODAY_ISO) newTotal += min;
          }
          totalEl.textContent = newTotal ? `${Math.floor(newTotal/60)}h ${newTotal%60}m` : '—';
        }
        const liveEl = document.getElementById(idForPath(path) + '_live');
        if (liveEl) { liveEl.dataset.liveStart = ''; liveEl.textContent = ''; }
        startLiveTimerTicker();
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice(`⏹️ Stopped — ${durationMin} min`);
      } catch (e) { console.error("stopTimer err", e); new Notice("Stop failed"); }
    },

    markDone: async (path) => {
      try {
        updateCheckboxUIByPath(path, "done");
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        const fm = cache?.frontmatter || {};
        const today = new Date().toISOString().slice(0,10);
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === today) { new Notice("Already tracked today"); return; }
        let currentStreak = fm.current_streak || 0; let highestStreak = fm.highest_streak || 0;
        if (lastTracked === "") currentStreak = 1; else { const diff = Math.floor((new Date(today) - new Date(lastTracked))/(1000*60*60*24)); if (diff === 1) currentStreak++; else currentStreak = 1; }
        if (currentStreak > highestStreak) highestStreak = currentStreak;
        content = content.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        content = content.replace(/current_streak:\s*\d+/i, `current_streak: ${currentStreak}`);
        content = content.replace(/highest_streak:\s*\d+/i, `highest_streak: ${highestStreak}`);
        const entry = `✅ **Done** | Date: ${today}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("Marked Done");
      } catch (e) { console.error(e); new Notice("Action failed"); }
    },

    markMissed: async (path) => {
      try {
        updateCheckboxUIByPath(path, "missed");
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        const fm = (app.metadataCache.getFileCache(file) || {}).frontmatter || {};
        const today = new Date().toISOString().slice(0,10);
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === today) { new Notice("Already tracked today"); return; }
        content = content.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        content = content.replace(/current_streak:\s*\d+/i, `current_streak: 0`);
        const entry = `❌ **Missed** | Date: ${today}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("Marked Missed");
      } catch (e) { console.error(e); new Notice("Action failed"); }
    },

    markSkipped: async (path) => {
      try {
        updateCheckboxUIByPath(path, "skipped");
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        let content = await app.vault.read(file);
        const fm = (app.metadataCache.getFileCache(file) || {}).frontmatter || {};
        const today = new Date().toISOString().slice(0,10);
        const lastTracked = fm.last_tracked_date || "";
        if (lastTracked === today) { new Notice("Already tracked today"); return; }
        content = content.replace(/last_tracked_date:\s*".*?"/i, `last_tracked_date: "${today}"`);
        const entry = `⏭️ **Skipped** | Date: ${today}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("Marked Skipped");
      } catch (e) { console.error(e); new Notice("Action failed"); }
    },

    clearMark: async (path) => {
      try {
        updateCheckboxUIByPath(path, "none");
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) return;
        let content = await app.vault.read(file);
        const entry = `⬜ **Cleared** | Date: ${new Date().toISOString().slice(0,10)}`;
        const lines = content.split("\n");
        const idx = lines.findIndex(l => l.match(/^##\s*📅 Tracking History/i) || l.match(/^##\s*Time Entries/i));
        if (idx !== -1) { lines.splice(idx+2,0,"",entry); content = lines.join("\n"); } else { content += `\n\n## 📅 Tracking History\n\n${entry}\n`; }
        await app.vault.modify(file, content);
        setTimeout(()=>{ try{ app.workspace.trigger('dataview:refresh-views'); }catch(e){} }, 600);
        new Notice("Cleared mark");
      } catch (e) { console.error(e); }
    },

    showChecklistMenu: (event, path, name) => {
      try {
        const prev = document.querySelector(".tdash-checklist-menu");
        if (prev) prev.remove();
        const menu = document.createElement("div");
        menu.className = "tdash-checklist-menu";
        menu.style.position = "fixed";
        menu.style.zIndex = 999999;
        menu.style.minWidth = "180px";
        menu.style.background = "linear-gradient(180deg,#0b0b0d,#0f1113)";
        menu.style.border = "1px solid rgba(255,255,255,0.04)";
        menu.style.boxShadow = "0 12px 40px rgba(0,0,0,0.6)";
        menu.style.borderRadius = "10px";
        menu.style.padding = "8px";
        menu.style.color = "#e6eef8";
        menu.style.fontFamily = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial';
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
              if (handler === "done") { updateCheckboxUIByPath(path, "done"); await window.todayDashboardActions.markDone(path); }
              else if (handler === "missed") { updateCheckboxUIByPath(path, "missed"); await window.todayDashboardActions.markMissed(path); }
              else if (handler === "skipped") { updateCheckboxUIByPath(path, "skipped"); await window.todayDashboardActions.markSkipped(path); }
              else if (handler === "open") await window.todayDashboardActions.openActivity(path);
              else if (handler === "clear") { updateCheckboxUIByPath(path, "none"); await window.todayDashboardActions.clearMark(path); }
            } catch (e) { console.error("menu handler err", e); try{ new Notice("Action failed"); }catch(_){} }
            finally { const el = document.querySelector(".tdash-checklist-menu"); if (el) el.remove(); }
          };
          return btn;
        };
        menu.appendChild(makeBtn("Mark Done", "✅", "done"));
        menu.appendChild(makeBtn("Mark Missed", "❌", "missed"));
        menu.appendChild(makeBtn("Mark Skipped", "⏭️", "skipped"));
        menu.appendChild(makeBtn("Open Activity", "📝", "open"));
        menu.appendChild(makeBtn("Clear mark", "⬜", "clear"));
        let x = (event && event.clientX) ? event.clientX + 8 : window.innerWidth/2 - 90;
        let y = (event && event.clientY) ? event.clientY + 8 : window.innerHeight/2 - 40;
        const pad = 12;
        document.body.appendChild(menu);
        const rect = menu.getBoundingClientRect();
        if (x + rect.width > window.innerWidth - pad) x = window.innerWidth - rect.width - pad;
        if (y + rect.height > window.innerHeight - pad) y = window.innerHeight - rect.height - pad;
        menu.style.left = Math.max(pad, x) + "px";
        menu.style.top = Math.max(pad, y) + "px";
        const onDocClick = (ev) => { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('click', onDocClick); } };
        setTimeout(()=>document.addEventListener('click', onDocClick), 50);
      } catch (e) { console.error("showChecklistMenu error", e); }
    },

    exportData: () => { try { new Notice("Exporting..."); if (app && app.commands && app.commands.executeCommandById) app.commands.executeCommandById('templater-obsidian:insert-Templates/Export Data to CSV.md'); } catch(e){console.error(e);} }
  };

  // -----------------------
  // Load pages + raw
  // -----------------------
  const pages = dv.pages('"Activities"').values;
  const rawCache = {};
  await Promise.all(pages.map(async p => { try { rawCache[p.file.path] = await dv.io.load(p.file.path); } catch(e){ rawCache[p.file.path] = ""; } }));

  // -----------------------
  // Build dataset (today only)
  // -----------------------
  const activities = pages.map(p => {
    const raw = rawCache[p.file.path] || "";
    let totalToday = 0;
    for (const m of raw.matchAll(entryRegex)) {
      const minutes = Number(m[1]); const date = m[2];
      if (date === TODAY_ISO) totalToday += minutes;
    }
    return {
      name: p.name || p.file.name,
      path: p.file.path,
      link: p.file.link,
      category: p.category || "General",
      type: p.type,
      emoji: p.emoji || "⭐",
      totalToday,
      active_timer: (p.active_timer === true),
      current_start: p.current_start || "",
      last_tracked_date: p.last_tracked_date || "",
      goal_daily: p.goal_daily || 60,
      current_streak: p.current_streak || 0,
      highest_streak: p.highest_streak || 0,
      raw
    };
  });

  const timeActivities = activities.filter(a => a.type === 'time');
  const checklistActivities = activities.filter(a => a.type === 'checkbox');
  const totalTodayMinutes = timeActivities.reduce((s,a) => s + (a.totalToday || 0), 0);

  // -----------------------
  // Build UI — defensive layout
  // -----------------------
  const root = mk({ width: '100%', margin: '8px 0', color: '#cbd5e1', boxSizing: 'border-box', overflow: 'auto' });
  const topbar = mk({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' });
  topbar.innerHTML = `<div style="font-size:20px;font-weight:700;color:#e6eef8">Today's Dashboard</div><div style="font-size:12px;color:#94a3b8">Last updated: ${new Date().toLocaleString()}</div>`;
  root.appendChild(topbar);

  // use flex container for columns to avoid CSS-grid collapse from snippets/themes
  const colsWrap = mk({ display: 'flex', gap: '18px', alignItems: 'flex-start', width: '100%', boxSizing: 'border-box' });

  // LEFT column wrapper (fixed min width)
  const leftCol = mk({ display:'flex', flexDirection:'column', gap:'12px', minWidth:'320px', maxWidth:'420px', boxSizing:'border-box' });

  // time card
  const timeCard = mk(); applyCardStyles(timeCard);
  timeCard.style.boxSizing = 'border-box';
  timeCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="font-size:14px;font-weight:700;color:#e6eef8">⏱️ Time Tracking (today)</div><div style="font-size:12px;color:#94a3b8">${totalTodayMinutes} m</div></div>`;
  const actList = mk({ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' });
  timeActivities.sort((a,b) => (b.totalToday || 0) - (a.totalToday || 0));
  for (let i = 0; i < timeActivities.length; i++) {
    const a = timeActivities[i];
    const row = document.createElement('div');
    row.style.display = 'flex'; row.style.justifyContent = 'space-between'; row.style.alignItems = 'center';
    row.style.padding = '8px'; row.style.borderRadius = '8px'; row.style.background = 'rgba(255,255,255,0.01)';

    const leftG = document.createElement('div');
    leftG.style.display = 'flex'; leftG.style.alignItems = 'center'; leftG.style.gap = '10px';
    const clockEl = document.createElement('div'); clockEl.id = idForPath(a.path) + '_clock'; clockEl.style.width = '18px'; clockEl.style.height = '18px'; clockEl.style.display = 'inline-flex'; clockEl.style.alignItems = 'center'; clockEl.style.justifyContent = 'center'; clockEl.style.borderRadius = '6px'; clockEl.style.fontSize = '12px'; clockEl.style.color = '#fff'; clockEl.style.visibility = a.active_timer ? 'visible' : 'hidden'; clockEl.textContent = '🕒';
    leftG.appendChild(clockEl);
    const dot = document.createElement('span'); dot.style.width = '12px'; dot.style.height = '12px'; dot.style.borderRadius = '50%'; dot.style.display = 'inline-block'; dot.style.background = COLORS[i % COLORS.length];
    leftG.appendChild(dot);
    const meta = document.createElement('div'); const link = document.createElement('a'); link.href = a.link; link.textContent = `${a.emoji} ${a.name}`; link.style.color = '#e6eef8'; link.style.textDecoration = 'none'; const cat = document.createElement('div'); cat.textContent = a.category || ''; cat.style.fontSize = '12px'; cat.style.color = '#94a3b8'; meta.appendChild(link); meta.appendChild(cat); leftG.appendChild(meta);

    const rightG = document.createElement('div'); rightG.style.display = 'flex'; rightG.style.alignItems = 'center'; rightG.style.gap = '8px';
    const totalEl = document.createElement('div'); totalEl.id = idForPath(a.path) + '_total'; const h = Math.floor((a.totalToday || 0) / 60), m = (a.totalToday || 0) % 60; totalEl.textContent = a.totalToday ? `${h}h ${m}m` : '—'; totalEl.style.fontWeight = '700'; totalEl.style.color = '#cbd5e1';
    rightG.appendChild(totalEl);
    const liveEl = document.createElement('div'); liveEl.id = idForPath(a.path) + '_live'; liveEl.dataset.liveStart = a.active_timer && a.current_start ? a.current_start : ''; liveEl.style.minWidth = '56px'; liveEl.style.textAlign = 'right'; liveEl.style.fontFamily = 'monospace'; liveEl.style.color = '#94a3b8'; if (a.active_timer && a.current_start) { const ms = Date.now() - new Date(a.current_start).getTime(); liveEl.textContent = formatElapsed(ms); } else liveEl.textContent = ''; rightG.appendChild(liveEl);
    const startBtn = document.createElement('button'); startBtn.id = idForPath(a.path) + '_start'; startBtn.textContent = '▶'; startBtn.style.cursor = 'pointer'; startBtn.style.display = a.active_timer ? 'none' : 'inline-block'; startBtn.onclick = (e) => { e.stopPropagation(); window.todayDashboardActions.startTimer(a.path); }; rightG.appendChild(startBtn);
    const stopBtn = document.createElement('button'); stopBtn.id = idForPath(a.path) + '_stop'; stopBtn.textContent = '⏹'; stopBtn.style.cursor = 'pointer'; stopBtn.style.display = a.active_timer ? 'inline-block' : 'none'; stopBtn.onclick = (e) => { e.stopPropagation(); window.todayDashboardActions.stopTimer(a.path); }; rightG.appendChild(stopBtn);

    row.appendChild(leftG); row.appendChild(rightG); actList.appendChild(row);
    setRunningUI(a.path, a.active_timer ? a.current_start : null);
    setControlsVisibility(a.path, a.active_timer);
  }
  timeCard.appendChild(actList);
  leftCol.appendChild(timeCard);

  // Checklist card
  const checkCard = mk(); applyCardStyles(checkCard);
  checkCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:14px;font-weight:700;color:#e6eef8">📋 Checklist</div><div style="font-size:12px;color:#94a3b8">${checklistActivities.length}</div></div>`;
  const checkListEl = mk({ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' });
  for (const a of checklistActivities) {
    const row = document.createElement('div');
    row.style.display = 'flex'; row.style.justifyContent = 'space-between'; row.style.alignItems = 'center'; row.style.padding = '8px'; row.style.borderRadius = '8px'; row.style.background = 'rgba(255,255,255,0.01)';
    row.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.showChecklistMenu(ev, a.path, a.name); };

    const left = document.createElement('div'); left.style.display = 'flex'; left.style.alignItems = 'center'; left.style.gap = '8px';
    const ck = document.createElement('span'); ck.dataset.ckPath = a.path;
    if (a.last_tracked_date === TODAY_ISO) { ck.style.background = '#34d399'; ck.textContent = '✅'; } else { ck.style.background = 'rgba(255,255,255,0.02)'; ck.textContent = ''; }
    ck.style.display = 'inline-flex'; ck.style.alignItems = 'center'; ck.style.justifyContent = 'center'; ck.style.width = '18px'; ck.style.height = '18px'; ck.style.borderRadius = '6px'; ck.style.cursor = 'pointer'; ck.style.fontSize = '12px';
    ck.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.showChecklistMenu(ev, a.path, a.name); };
    const nameEl = document.createElement('div'); nameEl.textContent = a.name; nameEl.style.cursor = 'pointer'; nameEl.style.color = '#e6eef8'; nameEl.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.openActivity(a.path); };
    left.appendChild(ck); left.appendChild(nameEl);

    row.appendChild(left);
    checkListEl.appendChild(row);
  }
  checkCard.appendChild(checkListEl);
  leftCol.appendChild(checkCard);

  // Insert streak card under checklist (defensive — same streak renderer but appended into leftCol)
  (function renderStreaksIntoLeft() {
    const historyDays = 90;
    const pxPerDay = 8;
    const initialVisible = 12;
    const alwaysShowAll = false;
    const ST_COLORS = { current:'#34d399', best:'#7c3aed', grid:'rgba(255,255,255,0.03)' };

    function buildDayList(days) {
      const out = [];
      const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - (days - 1));
      for (let i=0;i<days;i++){ out.push(new Date(d.getTime())); d.setDate(d.getDate()+1); }
      return out;
    }
    const dayList = buildDayList(historyDays);
    const dayISOs = dayList.map(d => d.toISOString().slice(0,10));

    function parseDatesFromRaw(raw) {
      const out = [];
      if (!raw) return out;
      const re = /Date:\s*(\d{4}-\d{2}-\d{2})/g;
      let m;
      while ((m = re.exec(raw)) !== null) out.push(m[1]);
      return out;
    }

    const dataset = pages.map(p => {
      const raw = rawCache[p.file.path] || "";
      const dates = parseDatesFromRaw(raw);
      const hasOn = {};
      for (const d of dates) hasOn[d] = (hasOn[d] || 0) + 1;

      const presence = dayISOs.map(d => !!hasOn[d]);
      const running = new Array(presence.length).fill(0);
      const best_so_far = new Array(presence.length).fill(0);
      let cur = 0, best = 0;
      for (let i=0;i<presence.length;i++) {
        if (presence[i]) { cur += 1; if (cur > best) best = cur; } else cur = 0;
        running[i] = cur; best_so_far[i] = best;
      }
      const overallCurrent = running[running.length - 1] || 0;
      const overallHighest = Math.max(...best_so_far, 0);

      return {
        name: p.name || p.file.name,
        path: p.file.path,
        link: p.file.link,
        category: p.category || "General",
        type: p.type || 'unknown',
        presence, running, best_so_far, overallCurrent, overallHighest
      };
    });

    let allActivities = dataset.filter(d => (d.presence.some(v=>v)) || d.overallCurrent > 0 || d.overallHighest > 0);
    allActivities.sort((a,b) => (b.overallCurrent - a.overallCurrent) || (b.overallHighest - a.overallHighest) || a.name.localeCompare(b.name));

    const card = mk({ marginTop:'6px' }); applyCardStyles(card);
    const header = mk({ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' });
    header.innerHTML = `<div style="font-size:14px;font-weight:700;color:#e6eef8">🔥 Streaks</div><div style="font-size:12px;color:#94a3b8">Day · Week · Month</div>`;
    card.appendChild(header);

    const legend = mk({ display:'flex', gap:'10px', alignItems:'center', marginBottom:'10px' });
    const makeLegendItem = (c, t) => { const w = mk({ display:'flex', gap:'8px', alignItems:'center' }); const dot = mk({ width:'12px', height:'12px', borderRadius:'6px', background:c, boxShadow:'0 2px 6px rgba(0,0,0,0.3)' }); const txt = mk({}); txt.textContent = t; txt.style.fontSize='12px'; txt.style.color='#cbd5e1'; w.appendChild(dot); w.appendChild(txt); return w; };
    legend.appendChild(makeLegendItem(ST_COLORS.current, 'Current streak'));
    legend.appendChild(makeLegendItem(ST_COLORS.best, 'Best / Highest streak'));
    card.appendChild(legend);

    const listWrap = mk({ display:'flex', flexDirection:'column', gap:'12px' });
    const totalCount = allActivities.length;
    let showingAll = alwaysShowAll || (totalCount <= initialVisible);

    function renderRows(items) {
      listWrap.innerHTML = '';
      for (const a of items) {
        const row = mk({ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px', borderRadius:'8px', background:'rgba(255,255,255,0.01)' });

        // left meta
        const left = mk({ display:'flex', flexDirection:'column' });
        const title = mk({}); title.textContent = a.name; title.style.fontWeight='700'; title.style.color='#e6eef8';
        const sub = mk({}); sub.textContent = `${a.overallCurrent} days`; sub.style.fontSize='12px'; sub.style.color='#94a3b8';
        left.appendChild(title); left.appendChild(sub);

        // right: chart area
        const right = mk({ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'6px', width:'66%' });

        const mini = mk({ fontSize:'12px', color:'#94a3b8' }); mini.textContent = `best: ${a.overallHighest} • now: ${a.overallCurrent}`;
        right.appendChild(mini);

        const sc = mk({ overflowX:'auto', width:'100%', paddingBottom:'6px' });
        // canvas width can be large but only sc will scroll horizontally
        const canvas = document.createElement('canvas');
        const totalW = Math.max(historyDays * pxPerDay, 300);
        canvas.width = totalW; canvas.height = 64;
        canvas.style.width = canvas.width + 'px'; canvas.style.height = canvas.height + 'px'; canvas.style.display = 'block';
        sc.appendChild(canvas);
        right.appendChild(sc);

        const ticks = mk({ display:'flex', justifyContent:'space-between', fontSize:'10px', color:'#6b7280', width: canvas.style.width });
        ticks.innerHTML = `<div>${dayISOs[0]}</div><div>${dayISOs[Math.floor(dayISOs.length/2)]}</div><div>${dayISOs[dayISOs.length-1]}</div>`;
        right.appendChild(ticks);

        row.appendChild(left); row.appendChild(right);
        listWrap.appendChild(row);

        // render chart
        try {
          const ctx = canvas.getContext('2d'); ctx.clearRect(0,0,canvas.width,canvas.height);
          ctx.strokeStyle = ST_COLORS.grid; ctx.lineWidth = 1; ctx.beginPath();
          for (let g=0; g<=3; g++){ const y = 6 + g * ((canvas.height-12)/3); ctx.moveTo(0,y); ctx.lineTo(canvas.width,y); } ctx.stroke();

          const maxV = Math.max(...a.running, ...a.best_so_far, 1);
          function xFor(i){ return Math.round((i/(dayISOs.length-1))*(canvas.width-8) + 4); }
          function yFor(v){ return Math.round(canvas.height - 4 - ((v / maxV) * (canvas.height - 12))); }

          ctx.beginPath(); ctx.strokeStyle = ST_COLORS.best; ctx.lineWidth = 2;
          for (let i=0;i<a.best_so_far.length;i++){ const x=xFor(i), y=yFor(a.best_so_far[i]); if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); } ctx.stroke();

          ctx.beginPath(); ctx.strokeStyle = ST_COLORS.current; ctx.lineWidth = 2.25; ctx.lineJoin='round'; ctx.lineCap='round';
          for (let i=0;i<a.running.length;i++){ const x=xFor(i), y=yFor(a.running[i]); if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); } ctx.stroke();

          const idxBest = a.best_so_far.lastIndexOf(a.overallHighest);
          const idxCur  = a.running.lastIndexOf(a.overallCurrent);
          if (idxBest >= 0) { const bx=xFor(idxBest), by=yFor(a.best_so_far[idxBest]); ctx.fillStyle = ST_COLORS.best; ctx.beginPath(); ctx.arc(bx,by,3.5,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#0b0b0b'; ctx.font='10px Inter, Arial'; ctx.textAlign='center'; ctx.fillText('B', bx, by+3.5); }
          if (idxCur >= 0)  { const cx=xFor(idxCur), cy=yFor(a.running[idxCur]); ctx.fillStyle = ST_COLORS.current; ctx.beginPath(); ctx.arc(cx,cy,3.5,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#0b0b0b'; ctx.font='10px Inter, Arial'; ctx.textAlign='center'; ctx.fillText('C', cx, cy+3.5); }
        } catch (e) {
          console.error('streak draw error', e);
        }

        // tooltip
        const tooltip = mk({ position:'absolute', pointerEvents:'none', background:'rgba(10,10,12,0.95)', color:'#e6eef8', padding:'6px 8px', borderRadius:'8px', fontSize:'12px', boxShadow:'0 8px 24px rgba(0,0,0,0.6)', display:'none', zIndex:'9999' });
        document.body.appendChild(tooltip);

        sc.addEventListener('mousemove', (ev) => {
          const rect = canvas.getBoundingClientRect();
          const scrollLeft = sc.scrollLeft;
          const localX = ev.clientX - rect.left + scrollLeft;
          const clampedX = Math.max(0, Math.min(localX, canvas.width));
          const frac = (clampedX - 4) / (canvas.width - 8);
          const idx = Math.round(frac * (dayISOs.length - 1));
          if (idx < 0 || idx >= dayISOs.length) { tooltip.style.display='none'; return; }
          const date = dayISOs[idx];
          const vr = a.running[idx] || 0;
          const vb = a.best_so_far[idx] || 0;
          tooltip.style.display = 'block';
          tooltip.innerHTML = `<div style="font-weight:700;margin-bottom:4px">${a.name}</div><div style="font-size:12px;color:#9aa6b2">${date}</div><div style="margin-top:6px"><span style="color:${ST_COLORS.current};font-weight:700">●</span> Current: ${vr} days</div><div><span style="color:${ST_COLORS.best};font-weight:700">●</span> Best: ${vb} days</div>`;
          const pad = 10;
          let leftPos = ev.pageX + 12;
          let topPos = ev.pageY + 12;
          if (leftPos + tooltip.offsetWidth > window.pageXOffset + window.innerWidth - pad) leftPos = window.pageXOffset + window.innerWidth - tooltip.offsetWidth - pad;
          if (topPos + tooltip.offsetHeight > window.pageYOffset + window.innerHeight - pad) topPos = ev.pageY - tooltip.offsetHeight - 12;
          tooltip.style.left = leftPos + 'px'; tooltip.style.top = topPos + 'px';
        });
        sc.addEventListener('mouseleave', () => { tooltip.style.display = 'none'; });
        canvas.addEventListener('click', () => { try { const file = app.vault.getAbstractFileByPath(a.path); if (file) app.workspace.openLinkText(a.path, '', false); } catch(e){} });

        sc.scrollLeft = sc.scrollWidth;
      }
    }

    const controlWrap = mk({ display:'flex', justifyContent:'center', marginTop:'6px' });
    const toggleBtn = document.createElement('button');
    Object.assign(toggleBtn.style, { background:'transparent', border:'1px solid rgba(255,255,255,0.06)', color:'#cbd5e1', padding:'6px 10px', borderRadius:'8px', cursor:'pointer' });
    toggleBtn.onclick = () => { showingAll = !showingAll; updateRender(); };
    controlWrap.appendChild(toggleBtn);

    card.appendChild(listWrap);
    card.appendChild(controlWrap);

    function updateRender(){
      const toShow = showingAll ? allActivities : allActivities.slice(0, Math.min(initialVisible, allActivities.length));
      renderRows(toShow);
      if (!alwaysShowAll && totalCount > initialVisible) {
        controlWrap.style.display = 'flex';
        toggleBtn.textContent = showingAll ? `Show fewer (${initialVisible})` : `Show all (${totalCount})`;
      } else controlWrap.style.display = 'none';
    }

    updateRender();
    leftCol.appendChild(card);
  })();

  // MIDDLE column (goals)
  const midCol = mk({ minWidth:'420px', boxSizing:'border-box' });
  const goalsCard = mk(); applyCardStyles(goalsCard);
  goalsCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="font-size:14px;font-weight:700;color:#e6eef8">🎯 Daily Goals</div><div style="color:#94a3b8;font-size:12px">Progress vs goal_daily</div></div>`;
  const goalsList = mk({ marginTop:'8px', display:'flex', flexDirection:'column', gap:'10px' });
  const goalSorted = [...timeActivities].sort((a,b)=> Math.round(((b.totalToday||0)/(b.goal_daily||60))*100) - Math.round(((a.totalToday||0)/(a.goal_daily||60))*100)).slice(0,12);
  for (const a of goalSorted) {
    const row = document.createElement('div'); row.style.display='flex'; row.style.justifyContent='space-between'; row.style.alignItems='center';
    const left = document.createElement('div'); left.style.display='flex'; left.style.flexDirection='column';
    const top = document.createElement('div'); top.style.display='flex'; top.style.alignItems='center'; top.style.gap='8px';
    const dot = document.createElement('span'); dot.style.width='8px'; dot.style.height='8px'; dot.style.borderRadius='50%'; dot.style.background = COLORS[Math.floor(Math.random()*COLORS.length)];
    const name = document.createElement('div'); name.textContent = a.name; name.style.fontWeight='600'; name.style.color='#e6eef8';
    top.appendChild(dot); top.appendChild(name);
    const percent = Math.round(((a.totalToday||0)/(a.goal_daily||60))*100); const clamped = Math.max(0, Math.min(100, percent));
    const pbWrap = document.createElement('div'); pbWrap.style.width='220px'; pbWrap.style.height='10px'; pbWrap.style.background='rgba(255,255,255,0.03)'; pbWrap.style.borderRadius='8px'; pbWrap.style.overflow='hidden'; pbWrap.style.marginTop='6px';
    const pbFill = document.createElement('div'); pbFill.style.height='100%'; pbFill.style.width = Math.min(100,Math.max(0,clamped)) + '%'; pbFill.style.background = clamped >= 100 ? '#34d399' : '#7c3aed';
    pbWrap.appendChild(pbFill);
    left.appendChild(top); left.appendChild(pbWrap);
    const right = document.createElement('div'); right.style.textAlign='right'; right.innerHTML = `<div style="font-weight:700;color:#e6eef8">${a.totalToday || 0}m</div><div style="font-size:12px;color:#94a3b8">${a.goal_daily}m • ${clamped}%</div>`;
    row.appendChild(left); row.appendChild(right); goalsList.appendChild(row);
  }
  goalsCard.appendChild(goalsList);
  midCol.appendChild(goalsCard);

  // RIGHT column (total + pie)
  const rightCol = mk({ minWidth:'320px', boxSizing:'border-box' });
  const totalCard = mk(); applyCardStyles(totalCard);
  totalCard.style.display = 'flex'; totalCard.style.flexDirection = 'column'; totalCard.style.alignItems = 'center'; totalCard.style.justifyContent = 'center';
  totalCard.innerHTML = `<div style="font-size:12px;color:#94a3b8">📈 Today's Total</div><div style="font-size:28px;font-weight:800;color:#e6eef8;margin-top:6px">${totalTodayMinutes} m</div><div style="font-size:12px;color:#94a3b8;margin-top:6px">${(totalTodayMinutes/60).toFixed(1)} hrs</div>`;
  rightCol.appendChild(totalCard);

  const pieCard = mk({ marginTop: '12px' }); applyCardStyles(pieCard);
  pieCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="font-size:14px;font-weight:700;color:#e6eef8">📊 Category Distribution (today)</div><div style="font-size:12px;color:#94a3b8">By minutes</div></div>`;
  const pieWrap = mk({ display:'flex', gap:'12px', alignItems:'center', marginTop:'8px' });
  const pieCanvas = document.createElement('canvas'); pieCanvas.width = 180; pieCanvas.height = 180; pieCanvas.style.width = '180px'; pieCanvas.style.height = '180px';
  const legendEl = mk({ display:'flex', flexDirection:'column', gap:'8px' });
  const byCategory = {};
  for (const a of timeActivities) byCategory[a.category] = (byCategory[a.category] || 0) + (a.totalToday || 0);
  const cats = Object.keys(byCategory);
  const vals = cats.map(c => byCategory[c] || 0);
  const tot = vals.reduce((s,x)=>s+x,0) || 1;
  const ctx = pieCanvas.getContext('2d'); ctx.clearRect(0,0,pieCanvas.width,pieCanvas.height);
  let ang = -Math.PI/2;
  for (let i=0;i<cats.length;i++) {
    const v = vals[i]; const aang = (v/tot)*Math.PI*2;
    ctx.beginPath(); ctx.moveTo(pieCanvas.width/2, pieCanvas.height/2);
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.arc(pieCanvas.width/2, pieCanvas.height/2, pieCanvas.width/2 - 8, ang, ang + aang); ctx.closePath(); ctx.fill();
    ang += aang;
    const row = document.createElement('div'); row.style.display='flex'; row.style.alignItems='center'; row.style.gap='8px';
    const dot = document.createElement('span'); dot.style.width='12px'; dot.style.height='12px'; dot.style.borderRadius='6px'; dot.style.background = COLORS[i % COLORS.length];
    const lab = document.createElement('div'); lab.textContent = cats[i] + ` • ${vals[i]} m`; lab.style.color = '#cbd5e1'; row.appendChild(dot); row.appendChild(lab); legendEl.appendChild(row);
  }
  ctx.fillStyle = '#101010'; ctx.beginPath(); ctx.arc(pieCanvas.width/2, pieCanvas.height/2, pieCanvas.width/2 * 0.45, 0, Math.PI*2); ctx.fill();
  pieWrap.appendChild(pieCanvas); pieWrap.appendChild(legendEl); pieCard.appendChild(pieWrap);
  rightCol.appendChild(pieCard);

  // assemble columns into wrapper
  colsWrap.appendChild(leftCol);
  colsWrap.appendChild(midCol);
  colsWrap.appendChild(rightCol);
  root.appendChild(colsWrap);
  container.appendChild(root);

  // start live ticker
  startLiveTimerTicker();

  const took = Math.round(performance.now() - startT);
  console.log(`Today's dashboard updated (defensive layout) loaded in ${took}ms`);
})();

```
