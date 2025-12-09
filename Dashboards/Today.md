
# New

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
// Replace previous createNewActivityPrompt() with this richer version
async function createNewActivityPrompt() {
  // helper: slugify safe filename
  const slugify = s => s.replace(/[\/\\:?%*|"<>]/g,'').trim().replace(/\s+/g,'-');

  return new Promise((resolve) => {
    // overlay
    const overlay = document.createElement('div');
    Object.assign(overlay.style, {
      position: 'fixed', left:0, top:0, right:0, bottom:0,
      zIndex: 999999, display:'flex', alignItems:'center', justifyContent:'center',
      background: 'rgba(0,0,0,0.5)', backdropFilter:'blur(2px)'
    });

    // box
    const box = document.createElement('div');
    Object.assign(box.style, {
      width: '520px', maxHeight:'80vh', overflowY:'auto',
      background: 'var(--background-primary)', color:'var(--text-normal)',
      padding:'14px', borderRadius:'12px', boxShadow:'0 10px 40px rgba(0,0,0,0.6)',
      fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial'
    });

    // Title
    const h = document.createElement('div');
    h.textContent = 'Create new activity';
    Object.assign(h.style, { fontSize:'16px', fontWeight:700, marginBottom:'8px' });
    box.appendChild(h);

    // small helper to make labeled inputs
    const makeRow = (labelText, inputEl) => {
      const wrap = document.createElement('div');
      wrap.style.marginBottom = '10px';
      const lbl = document.createElement('div');
      lbl.textContent = labelText;
      lbl.style.fontSize = '12px';
      lbl.style.marginBottom = '6px';
      lbl.style.opacity = '0.9';
      wrap.appendChild(lbl);
      wrap.appendChild(inputEl);
      return wrap;
    };

    // NAME
    const nameIn = document.createElement('input');
    Object.assign(nameIn, { type:'text', placeholder:'e.g., Piano Practice' });
    Object.assign(nameIn.style, { width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
    box.appendChild(makeRow('Activity name', nameIn));

    // TYPE (time/checkbox)
    const typeSel = document.createElement('select');
    ['time','checkbox'].forEach(v => typeSel.appendChild(new Option(v, v)));
    Object.assign(typeSel.style, { padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
    box.appendChild(makeRow('Type', typeSel));

    // CATEGORY (text)
    const catIn = document.createElement('input');
    Object.assign(catIn, { type:'text', value:'general' });
    Object.assign(catIn.style, { width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
    box.appendChild(makeRow('Category', catIn));

    // EMOJI
    const emojiIn = document.createElement('input');
    Object.assign(emojiIn, { type:'text', value:'⭐', maxLength:2 });
    Object.assign(emojiIn.style, { width:'72px', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
    box.appendChild(makeRow('Emoji', emojiIn));

    // Goals row: daily / weekly / monthly
    const goalsWrap = document.createElement('div');
    goalsWrap.style.display = 'flex';
    goalsWrap.style.gap = '8px';

    const dailyIn = document.createElement('input'); dailyIn.type='number'; dailyIn.value='60';
    const weeklyIn = document.createElement('input'); weeklyIn.type='number'; weeklyIn.value='300';
    const monthlyIn = document.createElement('input'); monthlyIn.type='number'; monthlyIn.value='1200';

    [dailyIn, weeklyIn, monthlyIn].forEach(el => Object.assign(el.style, { padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)', width:'100%' }));

    const dailyWrap = document.createElement('div'); dailyWrap.style.flex='1'; dailyWrap.appendChild(document.createElement('div')).textContent = 'Daily goal (min)';
    dailyWrap.appendChild(dailyIn);
    const weeklyWrap = document.createElement('div'); weeklyWrap.style.flex='1'; weeklyWrap.appendChild(document.createElement('div')).textContent = 'Weekly goal (min)';
    weeklyWrap.appendChild(weeklyIn);
    const monthlyWrap = document.createElement('div'); monthlyWrap.style.flex='1'; monthlyWrap.appendChild(document.createElement('div')).textContent = 'Monthly goal (min)';
    monthlyWrap.appendChild(monthlyIn);

    // fix labels style
    [dailyWrap, weeklyWrap, monthlyWrap].forEach(w => { w.firstChild.style.fontSize='12px'; w.firstChild.style.marginBottom='6px'; w.firstChild.firstChild && (w.firstChild.firstChild); });

    goalsWrap.appendChild(dailyWrap); goalsWrap.appendChild(weeklyWrap); goalsWrap.appendChild(monthlyWrap);
    const goalsOuter = document.createElement('div'); goalsOuter.style.marginBottom='10px';
    goalsOuter.appendChild(goalsWrap);
    box.appendChild(goalsOuter);

    // Recurring toggle
    const recRow = document.createElement('div');
    recRow.style.display='flex'; recRow.style.alignItems='center'; recRow.style.gap='8px'; recRow.style.marginBottom='10px';
    const recCheck = document.createElement('input'); recCheck.type='checkbox';
    const recLbl = document.createElement('div'); recLbl.textContent='Enable recurring schedule';
    recLbl.style.fontSize='12px';
    recRow.appendChild(recCheck); recRow.appendChild(recLbl);
    box.appendChild(recRow);

    // Recurring detail area (hidden until enabled)
    const recDetails = document.createElement('div');
    recDetails.style.display='none'; recDetails.style.marginBottom='10px';

    // recurring type select
    const recType = document.createElement('select');
    ['daily','weekly','monthly'].forEach(v => recType.appendChild(new Option(v, v)));
    Object.assign(recType.style, { padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)', marginBottom:'8px', width:'100%' });
    recDetails.appendChild(makeRow('Recurring type', recType));

    // recurring days / dates input
    const recDays = document.createElement('input');
    recDays.type='text'; recDays.placeholder = "e.g. 1,2,3 or 1,15";
    Object.assign(recDays.style, { width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
    recDetails.appendChild(makeRow('Recurring days/dates (comma separated)', recDays));

    // suggested time
    const recTime = document.createElement('input');
    recTime.type='time'; recTime.value='09:00';
    Object.assign(recTime.style, { padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
    recDetails.appendChild(makeRow('Suggested time', recTime));

    box.appendChild(recDetails);

    // show/hide recurring details
    recCheck.onchange = () => { recDetails.style.display = recCheck.checked ? 'block' : 'none'; };

    // Buttons row
    const br = document.createElement('div'); br.style.display='flex'; br.style.justifyContent='flex-end'; br.style.gap='8px'; br.style.marginTop='6px';

    const cancel = document.createElement('button'); cancel.textContent='Cancel';
    Object.assign(cancel.style, { padding:'8px 12px', borderRadius:'8px' });
    cancel.onclick = () => { document.body.removeChild(overlay); resolve(null); };

    const create = document.createElement('button'); create.textContent='Create';
    Object.assign(create.style, { padding:'8px 12px', borderRadius:'8px', background:'var(--interactive-accent)', color:'white' });

    create.onclick = async () => {
      const name = nameIn.value.trim();
      if (!name) { new Notice('Activity name required'); return; }

      // collect values
      const type = typeSel.value || 'time';
      const category = (catIn.value || 'general').trim();
      const emoji = (emojiIn.value || '⭐').trim() || '⭐';
      const goal_daily = Number(dailyIn.value) || 60;
      const goal_weekly = Number(weeklyIn.value) || 300;
      const goal_monthly = Number(monthlyIn.value) || 1200;
      const recurring_enabled = recCheck.checked;
      const recurring_type = recType.value || 'daily';
      const recurring_days_raw = (recDays.value || '').trim();
      const recurring_days = recurring_days_raw ? '[' + recurring_days_raw + ']' : '[]';
      const recurring_time = recTime.value ? `"${recTime.value}"` : '""';

      // build frontmatter - match your templater style (no extra quotes for numbers, strings quoted where needed)
      const id = new Date().toISOString().replace(/[-:T.]/g,'').slice(0,14); // YYYYMMDDHHmmss-ish
      const created = new Date().toISOString().slice(0,10);
      const slug = slugify(name);
      const path = `Activities/${slug}.md`;

      // avoid overwrite
      try {
        const exists = await app.vault.adapter.exists(path);
        if (exists) { new Notice('File already exists: ' + path); return; }
      } catch (e) {
        console.error('exists check err', e);
      }

      // construct content string similar to your templater example
      const frontmatter =
        '---\n' +
        'id: ' + id + '\n' +
        'name: "' + name.replace(/"/g,'\\"') + '"\n' +
        'type: ' + type + '\n' +
        'category: ' + category + '\n' +
        'created: ' + created + '\n' +
        'active_timer: false\n' +
        'current_start: ""\n' +
        'total_today: 0\n' +
        'last_tracked_date: ""\n' +
        'current_streak: 0\n' +
        'highest_streak: 0\n' +
        'goal_daily: ' + goal_daily + '\n' +
        'goal_weekly: ' + goal_weekly + '\n' +
        'goal_monthly: ' + goal_monthly + '\n' +
        'recurring_enabled: ' + (recurring_enabled ? 'true' : 'false') + '\n' +
        'recurring_type: ' + (recurring_enabled ? recurring_type : 'none') + '\n' +
        'recurring_days: ' + (recurring_enabled ? recurring_days : '[]') + '\n' +
        'recurring_time: ' + (recurring_enabled ? recurring_time : '""') + '\n' +
        'emoji: "' + emoji.replace(/"/g,'\\"') + '"\n' +
        '---\n\n';

      // body similar to your templater output
      const header = '# ' + name + '\n\n' +
        '📊 [[Dashboards/Today|← Back to Dashboard]]\n\n';

      const quickActions =
        '## 🎯 Quick Actions\n\n' +
        '**To Start Timer:**\n' +
        '1. Press Ctrl+P (or Cmd+P on Mac)\n' +
        '2. Type: Templater: Open Insert Template Modal\n' +
        '3. Select: Start Timer\n\n' +
        '**To Stop Timer:**\n' +
        '1. Press Ctrl+P (or Cmd+P on Mac)\n' +
        '2. Type: Templater: Open Insert Template Modal\n' +
        '3. Select: Stop Timer\n\n' +
        '---\n\n';

      const streaks =
        '## 🔥 Streaks\n\n' +
        '**Current Streak:** `= this.current_streak` days  \n' +
        '**Highest Streak:** `= this.highest_streak` days  \n' +
        '**Last Tracked:** `= this.last_tracked_date`\n\n' +
        '---\n\n';

      const goalsHeader =
        '## 🎯 Goals & Progress\n\n' +
        '**Daily Goal:** `= this.goal_daily` minutes\n\n';

      // some query placeholders (kept smaller to avoid huge insertion) - you can paste your full queries if you prefer
      const timeEntries = '## Time Entries\n\n' +
        '<!-- Time entries will appear below -->\n\n' +
        '---\n\n';

      const todaySummary =
  "## Today's Summary\n\n" +
  "```dataviewjs\n" +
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


      const notes = '## Notes\n\nAdd any notes about this activity here...';

      const content = frontmatter + header + quickActions + streaks + goalsHeader + timeEntries + todaySummary + notes;

      // create file
      try {
        await app.vault.create(path, content);
        try { app.workspace.openLinkText(path, '', false); } catch(e){}
        try { app.workspace.trigger('dataview:refresh-views'); } catch(e){}
        new Notice('Created: ' + name);
      } catch (err) {
        console.error('create file err', err);
        new Notice('Create failed: ' + (err.message || err));
      }

      // close UI
      document.body.removeChild(overlay);
      resolve(true);
    };

    br.appendChild(cancel); br.appendChild(create);
    box.appendChild(br);

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    nameIn.focus();
  });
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
    const totalEl = document.createElement('div');
totalEl.id = idForPath(a.path) + '_total';
const todayMin = (a.totalToday || 0);
const goalMin = (a.goal_daily || 60);
const todayStr = todayMin ? `${Math.floor(todayMin/60)}h ${todayMin%60}m` : '0m';
const goalStr = goalMin ? `${Math.floor(goalMin/60)}h ${goalMin%60}m` : '0m';
totalEl.textContent = `${todayStr} / ${goalStr}`;
totalEl.style.fontWeight = '700'; totalEl.style.color = '#cbd5e1';
    rightG.appendChild(totalEl);
    const liveEl = document.createElement('div'); liveEl.id = idForPath(a.path) + '_live'; liveEl.dataset.liveStart = a.active_timer && a.current_start ? a.current_start : ''; liveEl.style.minWidth = '56px'; liveEl.style.textAlign = 'right'; liveEl.style.fontFamily = 'monospace'; liveEl.style.color = '#94a3b8'; if (a.active_timer && a.current_start) { const ms = Date.now() - new Date(a.current_start).getTime(); liveEl.textContent = formatElapsed(ms); } else liveEl.textContent = ''; rightG.appendChild(liveEl);
    const startBtn = document.createElement('button'); startBtn.id = idForPath(a.path) + '_start'; startBtn.textContent = '▶'; startBtn.style.cursor = 'pointer'; startBtn.style.display = a.active_timer ? 'none' : 'inline-block'; startBtn.onclick = (e) => { e.stopPropagation(); window.todayDashboardActions.startTimer(a.path); }; rightG.appendChild(startBtn);
    const stopBtn = document.createElement('button'); stopBtn.id = idForPath(a.path) + '_stop'; stopBtn.textContent = '⏹'; stopBtn.style.cursor = 'pointer'; stopBtn.style.display = a.active_timer ? 'inline-block' : 'none'; stopBtn.onclick = (e) => { e.stopPropagation(); window.todayDashboardActions.stopTimer(a.path); }; rightG.appendChild(stopBtn);

    row.appendChild(leftG); row.appendChild(rightG); actList.appendChild(row);
    setRunningUI(a.path, a.active_timer ? a.current_start : null);
    setControlsVisibility(a.path, a.active_timer);
  }
  timeCard.appendChild(actList);
  // add "Add activity" button under time tracking
const addTimeBtnWrap = mk({ marginTop:'10px', textAlign:'center' });
const addTimeBtn = document.createElement('button');
addTimeBtn.textContent = "+ Add activity";
Object.assign(addTimeBtn.style, {
  padding:'8px 10px',
  borderRadius:'8px',
  background:'transparent',
  border:'1px solid rgba(255,255,255,0.06)',
  color:'#cbd5e1',
  cursor:'pointer'
});
addTimeBtn.onclick = async (ev) => {
  ev.stopPropagation();
  await createNewActivityPrompt();
};
addTimeBtnWrap.appendChild(addTimeBtn);
timeCard.appendChild(addTimeBtnWrap);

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
  // Add "Add activity" under checklist
const addCheckBtnWrap = mk({ marginTop:'10px', textAlign:'center' });
const addCheckBtn = document.createElement('button');
addCheckBtn.textContent = "+ Add activity";
Object.assign(addCheckBtn.style, {
  padding:'8px 10px',
  borderRadius:'8px',
  background:'transparent',
  border:'1px solid rgba(255,255,255,0.06)',
  color:'#cbd5e1',
  cursor:'pointer'
});
addCheckBtn.onclick = async (ev) => {
  ev.stopPropagation();
  await createNewActivityPrompt();
};
addCheckBtnWrap.appendChild(addCheckBtn);
checkCard.appendChild(addCheckBtnWrap);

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

        // ensure "today" is visible and mark it
const idxToday = dayISOs.length - 1;
try {
  // compute x coordinate for today in this canvas
  const xToday = xFor(idxToday);
  // draw a subtle vertical marker for today (on top)
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.moveTo(xToday, 2);
  ctx.lineTo(xToday, canvas.height - 2);
  ctx.stroke();

  // position scroller so today sits near the right edge (or center if space)
  // try to show 1/3 canvas width to the left of today so today appears ~right
  const wantLeft = Math.max(0, xToday - Math.round(sc.clientWidth * 0.75));
  sc.scrollLeft = Math.min(sc.scrollWidth, wantLeft);
} catch (e) {
  // fallback: scroll to rightmost
  sc.scrollLeft = sc.scrollWidth;
}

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


# New

```dataviewjs
// Today's Dashboard — updated: separate creation flows for time & checkbox activities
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

  // small slugify for filenames
  const slugify = s => s.replace(/[\/\\:?%*|"<>]/g,'').trim().replace(/\s+/g,'-');

  // -----------------------
  // Creation UIs (two separate functions)
  // -----------------------
  async function createTimeActivityPrompt() {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      Object.assign(overlay.style, {
        position: 'fixed', left:0, top:0, right:0, bottom:0,
        zIndex: 999999, display:'flex', alignItems:'center', justifyContent:'center',
        background: 'rgba(0,0,0,0.5)', backdropFilter:'blur(2px)'
      });

      const box = document.createElement('div');
      Object.assign(box.style, {
        width: '520px', maxHeight:'80vh', overflowY:'auto',
        background: 'var(--background-primary)', color:'var(--text-normal)',
        padding:'14px', borderRadius:'12px', boxShadow:'0 10px 40px rgba(0,0,0,0.6)',
        fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial'
      });

      const h = document.createElement('div');
      h.textContent = 'Create new time activity';
      Object.assign(h.style, { fontSize:'16px', fontWeight:700, marginBottom:'8px' });
      box.appendChild(h);

      const makeRow = (labelText, inputEl) => {
        const wrap = document.createElement('div');
        wrap.style.marginBottom = '10px';
        const lbl = document.createElement('div');
        lbl.textContent = labelText;
        lbl.style.fontSize = '12px';
        lbl.style.marginBottom = '6px';
        lbl.style.opacity = '0.9';
        wrap.appendChild(lbl);
        wrap.appendChild(inputEl);
        return wrap;
      };

      // NAME
      const nameIn = document.createElement('input');
      Object.assign(nameIn, { type:'text', placeholder:'e.g., Piano Practice' });
      Object.assign(nameIn.style, { width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
      box.appendChild(makeRow('Activity name', nameIn));

      // CATEGORY
      const catIn = document.createElement('input');
      Object.assign(catIn, { type:'text', value:'general' });
      Object.assign(catIn.style, { width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
      box.appendChild(makeRow('Category', catIn));

      // EMOJI
      const emojiIn = document.createElement('input');
      Object.assign(emojiIn, { type:'text', value:'⭐', maxLength:2 });
      Object.assign(emojiIn.style, { width:'72px', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
      box.appendChild(makeRow('Emoji', emojiIn));

      // Goals
      const dailyIn = document.createElement('input'); dailyIn.type='number'; dailyIn.value='60';
      const weeklyIn = document.createElement('input'); weeklyIn.type='number'; weeklyIn.value='300';
      const monthlyIn = document.createElement('input'); monthlyIn.type='number'; monthlyIn.value='1200';
      [dailyIn, weeklyIn, monthlyIn].forEach(el => Object.assign(el.style, { padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)', width:'100%' }));

      const goalsWrap = document.createElement('div');
      goalsWrap.style.display = 'flex'; goalsWrap.style.gap = '8px';
      const dailyWrap = document.createElement('div'); dailyWrap.style.flex='1'; const dlabel = document.createElement('div'); dlabel.textContent='Daily goal (min)'; dlabel.style.fontSize='12px'; dlabel.style.marginBottom='6px'; dailyWrap.appendChild(dlabel); dailyWrap.appendChild(dailyIn);
      const weeklyWrap = document.createElement('div'); weeklyWrap.style.flex='1'; const wlabel = document.createElement('div'); wlabel.textContent='Weekly goal (min)'; wlabel.style.fontSize='12px'; wlabel.style.marginBottom='6px'; weeklyWrap.appendChild(wlabel); weeklyWrap.appendChild(weeklyIn);
      const monthlyWrap = document.createElement('div'); monthlyWrap.style.flex='1'; const mlabel = document.createElement('div'); mlabel.textContent='Monthly goal (min)'; mlabel.style.fontSize='12px'; mlabel.style.marginBottom='6px'; monthlyWrap.appendChild(mlabel); monthlyWrap.appendChild(monthlyIn);
      goalsWrap.appendChild(dailyWrap); goalsWrap.appendChild(weeklyWrap); goalsWrap.appendChild(monthlyWrap);
      const goalsOuter = document.createElement('div'); goalsOuter.style.marginBottom='10px'; goalsOuter.appendChild(goalsWrap);
      box.appendChild(goalsOuter);

      // Recurring
      const recRow = document.createElement('div');
      recRow.style.display='flex'; recRow.style.alignItems='center'; recRow.style.gap='8px'; recRow.style.marginBottom='10px';
      const recCheck = document.createElement('input'); recCheck.type='checkbox';
      const recLbl = document.createElement('div'); recLbl.textContent='Enable recurring schedule'; recLbl.style.fontSize='12px';
      recRow.appendChild(recCheck); recRow.appendChild(recLbl);
      box.appendChild(recRow);

      const recDetails = document.createElement('div'); recDetails.style.display='none'; recDetails.style.marginBottom='10px';
      const recType = document.createElement('select'); ['daily','weekly','monthly'].forEach(v => recType.appendChild(new Option(v, v)));
      Object.assign(recType.style, { padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)', marginBottom:'8px', width:'100%' });
      recDetails.appendChild(makeRow('Recurring type', recType));
      const recDays = document.createElement('input'); recDays.type='text'; recDays.placeholder = "e.g. 1,2,3 or 1,15";
      Object.assign(recDays.style, { width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
      recDetails.appendChild(makeRow('Recurring days/dates (comma separated)', recDays));
      const recTime = document.createElement('input'); recTime.type='time'; recTime.value='09:00';
      Object.assign(recTime.style, { padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
      recDetails.appendChild(makeRow('Suggested time', recTime));
      box.appendChild(recDetails);
      recCheck.onchange = () => { recDetails.style.display = recCheck.checked ? 'block' : 'none'; };

      // Buttons
      const br = document.createElement('div'); br.style.display='flex'; br.style.justifyContent='flex-end'; br.style.gap='8px'; br.style.marginTop='6px';
      const cancel = document.createElement('button'); cancel.textContent='Cancel';
      Object.assign(cancel.style, { padding:'8px 12px', borderRadius:'8px' });
      cancel.onclick = () => { document.body.removeChild(overlay); resolve(null); };

      const create = document.createElement('button'); create.textContent='Create';
      Object.assign(create.style, { padding:'8px 12px', borderRadius:'8px', background:'var(--interactive-accent)', color:'white' });

      create.onclick = async () => {
        const name = nameIn.value.trim();
        if (!name) { new Notice('Activity name required'); return; }
        create.disabled = true;
        const category = (catIn.value || 'general').trim();
        const emoji = (emojiIn.value || '⭐').trim() || '⭐';
        const goal_daily = Number(dailyIn.value) || 60;
        const goal_weekly = Number(weeklyIn.value) || 300;
        const goal_monthly = Number(monthlyIn.value) || 1200;
        const recurring_enabled = recCheck.checked;
        const recurring_type = recType.value || 'daily';
        const recurring_days_raw = (recDays.value || '').trim();
        const recurring_days = recurring_days_raw ? '[' + recurring_days_raw + ']' : '[]';
        const recurring_time = recTime.value ? `"${recTime.value}"` : '""';

        const id = new Date().toISOString().replace(/[-:T.]/g,'').slice(0,14);
        const created = new Date().toISOString().slice(0,10);
        const slug = slugify(name);
        const path = `Activities/${slug}.md`;

        try {
          const exists = await app.vault.adapter.exists(path);
          if (exists) { new Notice('File already exists: ' + path); create.disabled = false; return; }
        } catch (e) { console.error('exists check err', e); }

        const frontmatter =
          '---\n' +
          'id: ' + id + '\n' +
          'name: "' + name.replace(/"/g,'\\"') + '"\n' +
          'type: time\n' +
          'category: ' + category + '\n' +
          'created: ' + created + '\n' +
          'active_timer: false\n' +
          'current_start: ""\n' +
          'total_today: 0\n' +
          'last_tracked_date: ""\n' +
          'current_streak: 0\n' +
          'highest_streak: 0\n' +
          'goal_daily: ' + goal_daily + '\n' +
          'goal_weekly: ' + goal_weekly + '\n' +
          'goal_monthly: ' + goal_monthly + '\n' +
          'recurring_enabled: ' + (recurring_enabled ? 'true' : 'false') + '\n' +
          'recurring_type: ' + (recurring_enabled ? recurring_type : 'none') + '\n' +
          'recurring_days: ' + (recurring_enabled ? recurring_days : '[]') + '\n' +
          'recurring_time: ' + (recurring_enabled ? recurring_time : '""') + '\n' +
          'emoji: "' + emoji.replace(/"/g,'\\"') + '"\n' +
          '---\n\n';

        const header = '# ' + name + '\n\n' +
          '📊 [[Dashboards/Today|← Back to Dashboard]]\n\n';

        const quickActions =
          '## 🎯 Quick Actions\n\n' +
          '**To Start Timer:**\n' +
          '1. Press Ctrl+P (or Cmd+P on Mac)\n' +
          '2. Type: Templater: Open Insert Template Modal\n' +
          '3. Select: Start Timer\n\n' +
          '**To Stop Timer:**\n' +
          '1. Press Ctrl+P (or Cmd+P on Mac)\n' +
          '2. Type: Templater: Open Insert Template Modal\n' +
          '3. Select: Stop Timer\n\n' +
          '---\n\n';

        const streaks =
          '## 🔥 Streaks\n\n' +
          '**Current Streak:** `= this.current_streak` days  \n' +
          '**Highest Streak:** `= this.highest_streak` days  \n' +
          '**Last Tracked:** `= this.last_tracked_date`\n\n' +
          '---\n\n';

        const goalsHeader =
          '## 🎯 Goals & Progress\n\n' +
          '**Daily Goal:** `= this.goal_daily` minutes\n\n';

        const timeEntries = '## Time Entries\n\n' + '<!-- Time entries will appear below -->\n\n' + '---\n\n';

        const todaySummary =
  "## Today's Summary\n\n" +
  "```dataviewjs\n" +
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

        const notes = '## Notes\n\nAdd any notes about this activity here...';

        const content = frontmatter + header + quickActions + streaks + goalsHeader + timeEntries + todaySummary + notes;

        try {
          await app.vault.create(path, content);
          try { app.workspace.openLinkText(path, '', false); } catch(e){}
          try { app.workspace.trigger('dataview:refresh-views'); } catch(e){}
          new Notice('Created: ' + name);
        } catch (err) {
          console.error('create file err', err);
          new Notice('Create failed: ' + (err.message || err));
          create.disabled = false;
          return;
        }

        document.body.removeChild(overlay);
        resolve(true);
      };

      br.appendChild(cancel); br.appendChild(create);
      box.appendChild(br);
      overlay.appendChild(box);
      document.body.appendChild(overlay);
      nameIn.focus();
    });
  }

  async function createCheckboxActivityPrompt() {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      Object.assign(overlay.style, {
        position: 'fixed', left:0, top:0, right:0, bottom:0,
        zIndex: 999999, display:'flex', alignItems:'center', justifyContent:'center',
        background: 'rgba(0,0,0,0.5)', backdropFilter:'blur(2px)'
      });

      const box = document.createElement('div');
      Object.assign(box.style, {
        width: '420px', maxHeight:'70vh', overflowY:'auto',
        background: 'var(--background-primary)', color:'var(--text-normal)',
        padding:'12px', borderRadius:'10px', boxShadow:'0 8px 30px rgba(0,0,0,0.5)',
        fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial'
      });

      const h = document.createElement('div'); h.textContent = 'Create new checklist activity';
      Object.assign(h.style, { fontSize:'15px', fontWeight:700, marginBottom:'8px' });
      box.appendChild(h);

      const makeRow = (labelText, inputEl) => {
        const wrap = document.createElement('div'); wrap.style.marginBottom = '10px';
        const lbl = document.createElement('div'); lbl.textContent = labelText; lbl.style.fontSize='12px'; lbl.style.marginBottom='6px';
        wrap.appendChild(lbl); wrap.appendChild(inputEl); return wrap;
      };

      const nameIn = document.createElement('input'); Object.assign(nameIn, { type:'text', placeholder:'e.g., Morning Meditation' });
      Object.assign(nameIn.style, { width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
      box.appendChild(makeRow('Activity name', nameIn));

      const catIn = document.createElement('input'); Object.assign(catIn, { type:'text', value:'general' });
      Object.assign(catIn.style, { width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
      box.appendChild(makeRow('Category', catIn));

      const emojiIn = document.createElement('input'); Object.assign(emojiIn, { type:'text', value:'✅', maxLength:2 });
      Object.assign(emojiIn.style, { width:'72px', padding:'8px', borderRadius:'6px', border:'1px solid var(--interactive-border)' });
      box.appendChild(makeRow('Emoji', emojiIn));

      const br = document.createElement('div'); br.style.display='flex'; br.style.justifyContent='flex-end'; br.style.gap='8px';
      const cancel = document.createElement('button'); cancel.textContent='Cancel';
      Object.assign(cancel.style, { padding:'8px 12px', borderRadius:'8px' }); cancel.onclick = () => { document.body.removeChild(overlay); resolve(null); };

      const create = document.createElement('button'); create.textContent='Create';
      Object.assign(create.style, { padding:'8px 12px', borderRadius:'8px', background:'var(--interactive-accent)', color:'white' });

      create.onclick = async () => {
        const name = nameIn.value.trim();
        if (!name) { new Notice('Activity name required'); return; }
        create.disabled = true;
        const category = (catIn.value || 'general').trim();
        const emoji = (emojiIn.value || '✅').trim() || '✅';
        const id = new Date().toISOString().replace(/[-:T.]/g,'').slice(0,14);
        const created = new Date().toISOString().slice(0,10);
        const slug = slugify(name);
        const path = `Activities/${slug}.md`;

        try {
          const exists = await app.vault.adapter.exists(path);
          if (exists) { new Notice('File already exists: ' + path); create.disabled = false; return; }
        } catch (e) { console.error('exists check err', e); }

        const frontmatter =
          '---\n' +
          'id: ' + id + '\n' +
          'name: "' + name.replace(/"/g,'\\"') + '"\n' +
          'type: checkbox\n' +
          'category: ' + category + '\n' +
          'created: ' + created + '\n' +
          'last_tracked_date: ""\n' +
          'current_streak: 0\n' +
          'highest_streak: 0\n' +
          'emoji: "' + emoji.replace(/"/g,'\\"') + '"\n' +
          '---\n\n';

        const body = '# ' + name + '\n\n' + '📊 [[Dashboards/Today|← Back to Dashboard]]\n\n' + '## 📋 Checklist\n\n' + '- [ ] Add sub-tasks here\n\n' + '---\n\n' + '## Notes\n\n';

        try {
          await app.vault.create(path, frontmatter + body);
          try { app.workspace.openLinkText(path, '', false); } catch(e){}
          try { app.workspace.trigger('dataview:refresh-views'); } catch(e){}
          new Notice('Created: ' + name);
        } catch (err) {
          console.error('create file err', err);
          new Notice('Create failed: ' + (err.message || err));
          create.disabled = false;
          return;
        }

        document.body.removeChild(overlay);
        resolve(true);
      };

      br.appendChild(cancel); br.appendChild(create);
      box.appendChild(br);
      overlay.appendChild(box);
      document.body.appendChild(overlay);
      nameIn.focus();
    });
  }

  // -----------------------
  // update checkbox UI (used after marking)
  // -----------------------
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

  const colsWrap = mk({ display: 'flex', gap: '18px', alignItems: 'flex-start', width: '100%', boxSizing: 'border-box' });

  // LEFT column wrapper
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
    const totalEl = document.createElement('div');
    totalEl.id = idForPath(a.path) + '_total';
    const todayMin = (a.totalToday || 0);
    const goalMin = (a.goal_daily || 60);
    const todayStr = todayMin ? `${Math.floor(todayMin/60)}h ${todayMin%60}m` : '0m';
    const goalStr = goalMin ? `${Math.floor(goalMin/60)}h ${goalMin%60}m` : '0m';
    totalEl.textContent = `${todayStr} / ${goalStr}`;
    totalEl.style.fontWeight = '700'; totalEl.style.color = '#cbd5e1';
    rightG.appendChild(totalEl);
    const liveEl = document.createElement('div'); liveEl.id = idForPath(a.path) + '_live'; liveEl.dataset.liveStart = a.active_timer && a.current_start ? a.current_start : ''; liveEl.style.minWidth = '56px'; liveEl.style.textAlign = 'right'; liveEl.style.fontFamily = 'monospace'; liveEl.style.color = '#94a3b8'; if (a.active_timer && a.current_start) { const ms = Date.now() - new Date(a.current_start).getTime(); liveEl.textContent = formatElapsed(ms); } else liveEl.textContent = ''; rightG.appendChild(liveEl);
    const startBtn = document.createElement('button'); startBtn.id = idForPath(a.path) + '_start'; startBtn.textContent = '▶'; startBtn.style.cursor = 'pointer'; startBtn.style.display = a.active_timer ? 'none' : 'inline-block'; startBtn.onclick = (e) => { e.stopPropagation(); window.todayDashboardActions.startTimer(a.path); }; rightG.appendChild(startBtn);
    const stopBtn = document.createElement('button'); stopBtn.id = idForPath(a.path) + '_stop'; stopBtn.textContent = '⏹'; stopBtn.style.cursor = 'pointer'; stopBtn.style.display = a.active_timer ? 'inline-block' : 'none'; stopBtn.onclick = (e) => { e.stopPropagation(); window.todayDashboardActions.stopTimer(a.path); }; rightG.appendChild(stopBtn);

    row.appendChild(leftG); row.appendChild(rightG); actList.appendChild(row);
    setRunningUI(a.path, a.active_timer ? a.current_start : null);
    setControlsVisibility(a.path, a.active_timer);
  }
  timeCard.appendChild(actList);

  // add "Add activity" button under time tracking (calls time-specific creator)
  const addTimeBtnWrap = mk({ marginTop:'10px', textAlign:'center' });
  const addTimeBtn = document.createElement('button');
  addTimeBtn.textContent = "+ Add activity";
  Object.assign(addTimeBtn.style, {
    padding:'8px 10px',
    borderRadius:'8px',
    background:'transparent',
    border:'1px solid rgba(255,255,255,0.06)',
    color:'#cbd5e1',
    cursor:'pointer'
  });
  addTimeBtn.onclick = async (ev) => {
    ev.stopPropagation();
    addTimeBtn.disabled = true;
    try { await createTimeActivityPrompt(); } catch(e){ console.error(e); }
    addTimeBtn.disabled = false;
  };
  addTimeBtnWrap.appendChild(addTimeBtn);
  timeCard.appendChild(addTimeBtnWrap);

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

  // Add "Add activity" under checklist (calls checkbox-specific creator)
  const addCheckBtnWrap = mk({ marginTop:'10px', textAlign:'center' });
  const addCheckBtn = document.createElement('button');
  addCheckBtn.textContent = "+ Add activity";
  Object.assign(addCheckBtn.style, {
    padding:'8px 10px',
    borderRadius:'8px',
    background:'transparent',
    border:'1px solid rgba(255,255,255,0.06)',
    color:'#cbd5e1',
    cursor:'pointer'
  });
  addCheckBtn.onclick = async (ev) => {
    ev.stopPropagation();
    addCheckBtn.disabled = true;
    try { await createCheckboxActivityPrompt(); } catch(e){ console.error(e); }
    addCheckBtn.disabled = false;
  };
  addCheckBtnWrap.appendChild(addCheckBtn);
  checkCard.appendChild(addCheckBtnWrap);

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

        // render chart (with today marker)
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

          // today marker & ensure visible near right
          const idxToday = dayISOs.length - 1;
          const xToday = xFor(idxToday);
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 1.5;
          ctx.moveTo(xToday, 2);
          ctx.lineTo(xToday, canvas.height - 2);
          ctx.stroke();
          const wantLeft = Math.max(0, xToday - Math.round(sc.clientWidth * 0.75));
          sc.scrollLeft = Math.min(sc.scrollWidth, wantLeft);
        } catch (e) {
          console.error('streak draw error', e);
          sc.scrollLeft = sc.scrollWidth;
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







```dataviewjs
// ------------------------
// DataviewJS Dashboard with immediate UI updates + refresh button
// Paste this entire block into your DataviewJS block
// ------------------------
(async () => {
  // CONFIG - change this if your activities folder path differs
  const ACT_FOLDER = "Activities/";    // <-- change to your folder if needed
  const TODAY_ISO = new Date().toISOString().slice(0,10);
  const DEBOUNCE_MS = 250;

  // small helpers
  const mk = (css = {})=> { const d = document.createElement('div'); Object.assign(d.style, css); return d; };
  const idForPath = p => ('id_' + p.replace(/[^\w]/g,'_')).slice(0,64);
  function formatElapsed(ms) {
    if (!ms || ms < 0) ms = 0;
    const s = Math.floor(ms/1000)%60;
    const m = Math.floor(ms/60000)%60;
    const h = Math.floor(ms/3600000);
    return h>0 ? `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }

  // Clear and create container
  const container = dv.container;
  container.innerHTML = "";

  // Styling helper for cards (keeps look consistent)
  function applyCardStyles(el) {
    el.style.background = "linear-gradient(180deg, rgba(12,12,16,0.96), rgba(8,8,12,0.96))";
    el.style.borderRadius = "10px";
    el.style.padding = "12px";
    el.style.boxShadow = "0 8px 20px rgba(0,0,0,0.45)";
    el.style.border = "1px solid rgba(255,255,255,0.03)";
    el.style.color = "#cbd5e1";
    el.style.fontFamily = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial';
    el.style.boxSizing = "border-box";
  }

  // UI update helper: set checkbox visual by path
  function updateCheckboxUIByPath(path, state) {
    try {
      const el = container.querySelector(`[data-ck-path="${CSS.escape(path)}"]`);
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
      if (state === "done") { el.style.background = "#34d399"; el.textContent = "✅"; el.title="Done"; }
      else if (state === "missed") { el.style.background = "#ef4444"; el.textContent = "❌"; el.title="Missed"; }
      else if (state === "skipped") { el.style.background = "#f59e0b"; el.textContent = "⏭️"; el.title="Skipped"; }
      else { el.style.background = "rgba(255,255,255,0.02)"; el.textContent = ""; el.title="Not marked"; }
    } catch (e) {
      console.error("updateCheckboxUIByPath err", e);
    }
  }

  // Minimal live ticker for any running timers
  let liveTicker = null;
  function startLiveTicker() {
    if (liveTicker) clearInterval(liveTicker);
    liveTicker = setInterval(()=>{
      const els = container.querySelectorAll('[data-live-start]');
      for (const el of els) {
        const ds = el.dataset.liveStart;
        if (!ds) { el.textContent = ''; continue; }
        el.textContent = formatElapsed(Date.now() - new Date(ds).getTime());
      }
    }, 1000);
  }

  // RENDER - build UI from scratch (safe to call multiple times)
  async function renderDashboard() {
    try {
      container.innerHTML = ""; // clear old UI

      // Top row (title + refresh)
      const top = mk({ display:'flex', gap:'10px', alignItems:'center', marginBottom:'10px' });
      const title = mk({ fontSize:'18px', fontWeight:'700', color:'#e6eef8' });
      title.textContent = "Today's Dashboard";
      top.appendChild(title);

      // manual refresh button
      const refreshBtn = mk({
        marginLeft:'auto', cursor:'pointer', padding:'6px 10px', borderRadius:'8px',
        background:'rgba(255,255,255,0.03)', color:'#cbd5e1', fontSize:'13px'
      });
      refreshBtn.textContent = "🔄 Refresh";
      refreshBtn.onclick = async () => {
        refreshBtn.textContent = '🔄 Refreshing...';
        await renderDashboard();
        setTimeout(()=>{ refreshBtn.textContent = '🔄 Refresh'; }, 300);
      };
      top.appendChild(refreshBtn);

      const lastUpdated = mk({ marginLeft:'8px', color:'#94a3b8', fontSize:'12px' });
      lastUpdated.textContent = new Date().toLocaleString();
      top.appendChild(lastUpdated);

      container.appendChild(top);

      // query pages in Activities
      const pages = dv.pages(`"${ACT_FOLDER}"`).values;
      // load raw for each page (to compute today's totals if needed)
      const rawCache = {};
      await Promise.all(pages.map(async p => { try { rawCache[p.file.path] = await dv.io.load(p.file.path); } catch(e){ rawCache[p.file.path] = ""; } }));

      // build simple lists
      const timeActivities = [], checklistActivities = [];
      for (const p of pages) {
        const rec = {
          name: p.name || p.file.name,
          path: p.file.path,
          link: p.file.link,
          type: p.type,
          emoji: p.emoji || "⭐",
          last_tracked_date: p.last_tracked_date || "",
          active_timer: p.active_timer === true,
          current_start: p.current_start || "",
          raw: rawCache[p.file.path] || "",
          goal_daily: p.goal_daily || 60
        };
        if (rec.type === 'time') timeActivities.push(rec);
        else if (rec.type === 'checkbox') checklistActivities.push(rec);
      }

      // build columns layout
      const cols = mk({ display:'flex', gap:'16px', alignItems:'flex-start', width:'100%' });

      // LEFT: time activities
      const left = mk({ minWidth:'320px', maxWidth:'420px', display:'flex', flexDirection:'column', gap:'10px' });
      const timeCard = mk();
      applyCardStyles(timeCard);
      timeCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="font-weight:700;color:#e6eef8">⏱️ Time Tracking</div><div style="font-size:12px;color:#94a3b8">${timeActivities.length} items</div></div>`;
      const timeList = mk({ display:'flex', flexDirection:'column', gap:'8px' });

      timeActivities.sort((a,b)=> (b.active_timer?1:0) - (a.active_timer?1:0));

      timeActivities.forEach((a, idx) => {
        const row = mk({ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px', borderRadius:'8px', background:'rgba(255,255,255,0.01)' });
        const leftG = mk({ display:'flex', alignItems:'center', gap:'10px' });
        const clock = mk({ width:'18px', height:'18px', display:'inline-flex', alignItems:'center', justifyContent:'center', borderRadius:'6px', fontSize:'12px', color:'#fff' });
        clock.id = idForPath(a.path) + '_clock';
        clock.textContent = a.active_timer ? '🕒' : '';
        leftG.appendChild(clock);

        const nameWrap = mk({});
        const link = document.createElement('a');
        link.href = a.link;
        link.textContent = `${a.emoji} ${a.name}`;
        link.style.color = '#e6eef8'; link.style.textDecoration = 'none';
        link.onclick = e => { e.preventDefault(); try{ app.workspace.openLinkText(a.path,'',false); }catch(e){} };
        nameWrap.appendChild(link);
        leftG.appendChild(nameWrap);

        const rightG = mk({ display:'flex', alignItems:'center', gap:'8px' });
        const live = mk({ minWidth:'56px', textAlign:'right', fontFamily:'monospace', color:'#94a3b8' });
        live.dataset.liveStart = a.active_timer && a.current_start ? a.current_start : '';
        live.id = idForPath(a.path) + '_live';
        if (a.active_timer && a.current_start) live.textContent = formatElapsed(Date.now() - new Date(a.current_start).getTime());
        rightG.appendChild(live);

        const startBtn = document.createElement('button'); startBtn.textContent = '▶'; startBtn.style.cursor = 'pointer';
        startBtn.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.startTimer(a.path); };
        rightG.appendChild(startBtn);

        const stopBtn = document.createElement('button'); stopBtn.textContent = '⏹'; stopBtn.style.cursor = 'pointer';
        stopBtn.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.stopTimer(a.path); };
        rightG.appendChild(stopBtn);

        row.appendChild(leftG);
        row.appendChild(rightG);
        timeList.appendChild(row);
      });

      timeCard.appendChild(timeList);

      // quick "Add activity" for time (calls your existing prompt if present)
      const addTime = document.createElement('button');
      addTime.textContent = "+ Add time activity";
      Object.assign(addTime.style, { marginTop:'8px', padding:'8px', borderRadius:'8px', background:'transparent', border:'1px solid rgba(255,255,255,0.06)', color:'#cbd5e1', cursor:'pointer' });
      addTime.onclick = async () => {
        // If you have createNewActivityPrompt(forcedType) defined elsewhere, this will call it.
        if (typeof window.createNewActivityPrompt === 'function') {
          await window.createNewActivityPrompt('time');
        } else {
          new Notice("No createNewActivityPrompt available in window. Create activity manually.");
        }
      };
      timeCard.appendChild(addTime);

      left.appendChild(timeCard);
      cols.appendChild(left);

      // MIDDLE: checklist
      const mid = mk({ minWidth:'360px' });
      const checkCard = mk();
      applyCardStyles(checkCard);
      checkCard.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-weight:700;color:#e6eef8">📋 Checklist</div><div style="font-size:12px;color:#94a3b8">${checklistActivities.length}</div></div>`;
      const checkList = mk({ marginTop:'8px', display:'flex', flexDirection:'column', gap:'8px' });

      // render checklist rows
      checklistActivities.forEach(a => {
        const row = mk({ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px', borderRadius:'8px', background:'rgba(255,255,255,0.01)' });
        row.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.showChecklistMenu(ev, a.path, a.name); };

        const leftG = mk({ display:'flex', alignItems:'center', gap:'8px' });
        const ck = mk({ display:'inline-flex', alignItems:'center', justifyContent:'center', width:'18px', height:'18px', borderRadius:'6px', fontSize:'12px', cursor:'pointer' });
        ck.setAttribute('data-ck-path', a.path);
        if (a.last_tracked_date === TODAY_ISO) { ck.style.background = '#34d399'; ck.textContent = '✅'; } else { ck.style.background = 'rgba(255,255,255,0.02)'; ck.textContent = ''; }
        ck.onclick = (ev) => { ev.stopPropagation(); window.todayDashboardActions.showChecklistMenu(ev, a.path, a.name); };
        leftG.appendChild(ck);

        const nameEl = mk({ color:'#e6eef8', cursor:'pointer' });
        nameEl.textContent = a.name;
        nameEl.onclick = (ev) => { ev.stopPropagation(); try{ app.workspace.openLinkText(a.path,'',false); }catch(e){} };
        leftG.appendChild(nameEl);

        row.appendChild(leftG);
        checkList.appendChild(row);
      });

      checkCard.appendChild(checkList);

      // Add checklist "Add activity"
      const addCheckBtn = document.createElement('button');
      addCheckBtn.textContent = "+ Add checklist activity";
      Object.assign(addCheckBtn.style, { marginTop:'8px', padding:'8px', borderRadius:'8px', background:'transparent', border:'1px solid rgba(255,255,255,0.06)', color:'#cbd5e1', cursor:'pointer' });
      addCheckBtn.onclick = async () => {
        if (typeof window.createNewActivityPrompt === 'function') {
          await window.createNewActivityPrompt('checkbox');
        } else {
          new Notice("No createNewActivityPrompt available in window. Create activity manually.");
        }
      };
      checkCard.appendChild(addCheckBtn);

      mid.appendChild(checkCard);
      cols.appendChild(mid);

      // RIGHT: simple totals / summary (keeps minimal)
      const right = mk({ minWidth:'260px' });
      const totCard = mk();
      applyCardStyles(totCard);
      const todayTotal = timeActivities.reduce((s, t) => {
        // quick parse for today's Duration entries in raw
        const raw = t.raw || "";
        let m = 0;
        const re = /Duration:\s*\*{0,2}?(\d+)\*{0,2}?\s*min[\s\S]*?Date:\s*(\d{4}-\d{2}-\d{2})/ig;
        for (const mm of raw.matchAll(re)) { if (mm[2] === TODAY_ISO) m += Number(mm[1]); }
        return s + m;
      }, 0);
      totCard.innerHTML = `<div style="font-size:12px;color:#94a3b8">📈 Today's Total</div><div style="font-size:24px;font-weight:700;color:#e6eef8;margin-top:6px">${todayTotal} m</div><div style="font-size:12px;color:#94a3b8;margin-top:6px">${(todayTotal/60).toFixed(1)} hrs</div>`;
      right.appendChild(totCard);
      cols.appendChild(right);

      container.appendChild(cols);

      // ensure ticker running
      startLiveTicker();

    } catch (e) {
      console.error("renderDashboard err", e);
      container.innerHTML = "<div style='color:salmon'>Error rendering dashboard. See console.</div>";
    }
  } // end renderDashboard

  // Expose render to window so listeners can call it
  window.renderTodayDashboard = async () => {
    await renderDashboard();
  };

  // ACTIONS: update frontmatter + update DOM immediately
  window.todayDashboardActions = {
    showChecklistMenu: (ev, path, name) => {
      // show a minimal menu (DOM) - clicking entries calls underlying mark functions
      try {
        const prev = document.querySelector(".tdash-checklist-menu");
        if (prev) prev.remove();

        const menu = document.createElement('div');
        menu.className = "tdash-checklist-menu";
        Object.assign(menu.style, { position:'fixed', zIndex:999999, minWidth:'180px', background:'#0b0b0d', border:'1px solid rgba(255,255,255,0.04)', boxShadow:'0 12px 40px rgba(0,0,0,0.6)', borderRadius:'10px', padding:'8px', color:'#e6eef8', fontFamily:'Inter, system-ui' });

        const title = document.createElement('div'); title.textContent = name; title.style.fontWeight='700'; title.style.padding='6px 8px'; title.style.marginBottom='6px';
        menu.appendChild(title);

        const makeBtn = (label, emoji, handler) => {
          const btn = document.createElement('button');
          btn.textContent = `${emoji}  ${label}`;
          Object.assign(btn.style, { display:'block', width:'100%', padding:'8px', background:'transparent', border:'none', color:'#cbd5e1', textAlign:'left', cursor:'pointer', borderRadius:'8px' });
          btn.onmouseenter = ()=> btn.style.background = 'rgba(255,255,255,0.02)';
          btn.onmouseleave = ()=> btn.style.background = 'transparent';
          btn.onclick = async (ev) => {
            ev.stopPropagation();
            try {
              if (handler === 'done') await window.todayDashboardActions.markDone(path);
              else if (handler === 'missed') await window.todayDashboardActions.markMissed(path);
              else if (handler === 'skipped') await window.todayDashboardActions.markSkipped(path);
              else if (handler === 'clear') await window.todayDashboardActions.clearMark(path);
              else if (handler === 'open') try{ app.workspace.openLinkText(path,'',false); }catch(e){}
            } catch (e) { console.error('menu handler err', e); }
            finally { menu.remove(); }
          };
          return btn;
        };

        menu.appendChild(makeBtn('Mark Done', '✅', 'done'));
        menu.appendChild(makeBtn('Mark Missed', '❌', 'missed'));
        menu.appendChild(makeBtn('Mark Skipped', '⏭️', 'skipped'));
        menu.appendChild(makeBtn('Clear mark', '⬜', 'clear'));
        menu.appendChild(makeBtn('Open activity', '📝', 'open'));

        document.body.appendChild(menu);

        // position
        let x = (ev && ev.clientX) ? ev.clientX + 8 : window.innerWidth/2 - 90;
        let y = (ev && ev.clientY) ? ev.clientY + 8 : window.innerHeight/2 - 40;
        const pad = 12;
        const rect = menu.getBoundingClientRect();
        if (x + rect.width > window.innerWidth - pad) x = window.innerWidth - rect.width - pad;
        if (y + rect.height > window.innerHeight - pad) y = window.innerHeight - rect.height - pad;
        menu.style.left = Math.max(pad, x) + "px";
        menu.style.top = Math.max(pad, y) + "px";

        // remove on outside click
        const onDocClick = (ev) => { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('click', onDocClick); } };
        setTimeout(()=> document.addEventListener('click', onDocClick), 50);
      } catch (e) { console.error('showChecklistMenu err', e); }
    },

    // Mark functions: update frontmatter immediately then update DOM, then re-render summary after a short delay
    markDone: async (path) => {
      try {
        // update frontmatter (set last_tracked_date + adjust streak fields)
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        await app.fileManager.processFrontMatter(file, (fm) => {
          const today = new Date().toISOString().slice(0,10);
          const last = fm.last_tracked_date || "";
          let current = fm.current_streak || 0;
          let highest = fm.highest_streak || 0;
          if (!last) current = 1;
          else {
            const diff = Math.floor((new Date(today) - new Date(last))/(1000*60*60*24));
            if (diff === 0) { /* already tracked today - handled below */ }
            else if (diff === 1) current = (Number(current) || 0) + 1;
            else current = 1;
          }
          if (current > (Number(highest)||0)) highest = current;
          fm.last_tracked_date = today;
          fm.current_streak = Number(current);
          fm.highest_streak = Number(highest);
        });

        // immediate UI update
        updateCheckboxUIByPath(path, "done");

        // quick re-render (debounced)
        if (window._tdash_debounce) clearTimeout(window._tdash_debounce);
        window._tdash_debounce = setTimeout(()=>{ window.renderTodayDashboard(); }, DEBOUNCE_MS);

        new Notice("Marked Done");
      } catch (e) { console.error('markDone err', e); new Notice("Action failed"); }
    },

    markMissed: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        await app.fileManager.processFrontMatter(file, (fm) => {
          const today = new Date().toISOString().slice(0,10);
          fm.last_tracked_date = today;
          fm.current_streak = 0;
        });
        updateCheckboxUIByPath(path, "missed");
        if (window._tdash_debounce) clearTimeout(window._tdash_debounce);
        window._tdash_debounce = setTimeout(()=>{ window.renderTodayDashboard(); }, DEBOUNCE_MS);
        new Notice("Marked Missed");
      } catch (e) { console.error('markMissed err', e); new Notice("Action failed"); }
    },

    markSkipped: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        await app.fileManager.processFrontMatter(file, (fm) => {
          const today = new Date().toISOString().slice(0,10);
          fm.last_tracked_date = today;
        });
        updateCheckboxUIByPath(path, "skipped");
        if (window._tdash_debounce) clearTimeout(window._tdash_debounce);
        window._tdash_debounce = setTimeout(()=>{ window.renderTodayDashboard(); }, DEBOUNCE_MS);
        new Notice("Marked Skipped");
      } catch (e) { console.error('markSkipped err', e); new Notice("Action failed"); }
    },

    clearMark: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        await app.fileManager.processFrontMatter(file, (fm) => {
          fm.last_tracked_date = "";
        });
        updateCheckboxUIByPath(path, "none");
        if (window._tdash_debounce) clearTimeout(window._tdash_debounce);
        window._tdash_debounce = setTimeout(()=>{ window.renderTodayDashboard(); }, DEBOUNCE_MS);
        new Notice("Cleared mark");
      } catch (e) { console.error('clearMark err', e); new Notice("Action failed"); }
    },

    openActivity: async (path) => {
      try { const file = app.vault.getAbstractFileByPath(path); if (file) app.workspace.openLinkText(path,'',false); } catch (e) { console.error(e); }
    },

    // Timer helpers - minimal implementation using the frontmatter fields
    startTimer: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        const nowISO = (new Date()).toISOString();
        await app.fileManager.processFrontMatter(file, (fm) => { fm.active_timer = true; fm.current_start = nowISO; });
        const live = document.getElementById(idForPath(path) + '_live');
        if (live) { live.dataset.liveStart = nowISO; live.textContent = formatElapsed(0); }
        startLiveTicker();
        new Notice("Timer started");
      } catch (e) { console.error('startTimer err', e); new Notice("Start failed"); }
    },

    stopTimer: async (path) => {
      try {
        const file = app.vault.getAbstractFileByPath(path);
        if (!file) { new Notice("Activity not found"); return; }
        const cache = app.metadataCache.getFileCache(file) || {};
        const fm = cache.frontmatter || {};
        if (!fm.current_start) { new Notice("No running timer"); return; }
        const startTime = new Date(fm.current_start);
        const end = new Date();
        const durationMin = Math.round((end - startTime)/60000);
        await app.fileManager.processFrontMatter(file, (f) => {
          f.active_timer = false;
          f.current_start = "";
          f.total_today = (Number(f.total_today) || 0) + durationMin;
          f.last_tracked_date = new Date().toISOString().slice(0,10);
        });
        // update any UI totals quickly
        if (window._tdash_debounce) clearTimeout(window._tdash_debounce);
        window._tdash_debounce = setTimeout(()=>{ window.renderTodayDashboard(); }, DEBOUNCE_MS);
        new Notice(`Stopped — ${durationMin} min`);
      } catch (e) { console.error('stopTimer err', e); new Notice("Stop failed"); }
    }
  };

  // Initial render
  await renderDashboard();

  // Add an active-leaf-change listener so when user returns to this note we re-render (DataviewJS scope)
  try {
    if (!dv.container.dataset._tdash_listener_installed) {
      dv.container.dataset._tdash_listener_installed = '1';
      app.workspace.on('active-leaf-change', (leaf) => {
        try {
          const active = app.workspace.getActiveFile();
          if (!active) return;
          if (active.path === dv.current().file.path) {
            // user returned to this note - re-render
            if (window._tdash_debounce) clearTimeout(window._tdash_debounce);
            window._tdash_debounce = setTimeout(()=>{ window.renderTodayDashboard(); }, 120);
          }
        } catch (e) { console.error('active-leaf-change handler err', e); }
      });

      // Also listen to vault modifications for Activity files and trigger small refresh
      app.vault.on('modify', (file) => {
        try {
          if (!file || !file.path) return;
          if (file.path.startsWith(ACT_FOLDER)) {
            if (window._tdash_debounce) clearTimeout(window._tdash_debounce);
            window._tdash_debounce = setTimeout(()=>{ window.renderTodayDashboard(); }, DEBOUNCE_MS+50);
          }
        } catch (e) { console.error('vault modify handler err', e); }
      });
    }
  } catch (e) { console.error('listener install err', e); }

})(); // end dataviewjs

```