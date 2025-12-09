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