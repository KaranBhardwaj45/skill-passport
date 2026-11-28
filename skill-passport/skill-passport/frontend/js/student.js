/* ============================================================
   student.js — Student View Controller
   Tabs: Passport | Internships | Logbook | Skills | Credits
   ============================================================ */

let studentPassportData = null;
let studentSkillsList   = [];
let studentApplications = [];
let studentLogbook      = { entries: [], total_hours: 0, required_hours: 200 };
let studentCredits      = {};
let allInternshipsList  = [];

/* ── Tab dispatcher ── */
async function loadStudentTab(tabId) {
  const container = document.getElementById('tab-content');
  if (!container) return;
  showLoading(container);

  try {
    if (!studentPassportData) {
      try {
        const res = await api.getPassport();
        if (res && res.success) studentPassportData = res.data;
      } catch (e) {
        studentPassportData = MOCK.passport;
      }
    }

    switch (tabId) {
      case 'passport':    await renderPassportTab(container);    break;
      case 'internships': await renderInternshipsTab(container); break;
      case 'logbook':     await renderLogbookTab(container);     break;
      case 'skills':      await renderSkillsTab(container);      break;
      case 'credits':     await renderCreditsTab(container);     break;
    }
  } catch (error) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="fa-solid fa-triangle-exclamation"></i></div><div class="empty-title">Failed to load</div><div class="empty-desc">${error.message}</div></div>`;
  }
}

/* ══════════════ TAB 1 — PASSPORT ══════════════ */
async function renderPassportTab(container) {
  const data    = studentPassportData;
  const profile = data.profile || data;
  const skills  = data.skills  || [];

  const verifiedCount = data.verified_skills_count ?? skills.filter(s => s.verified).length;
  const totalSkills   = data.total_skills_count    ?? skills.length;
  const totalHrs      = data.total_logbook_hours   ?? 0;
  const credits       = (data.credits || []).reduce((a, c) => a + (c.credits_earned || 0), 0);
  const completeness  = profile.passport_completeness || 0;
  const initials      = (profile.name || 'S').split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase();
  const apps          = data.applications || [];
  const activeApp     = apps.find(a => ['shortlisted','interview','offered'].includes(a.status));

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header-row">
        <div class="view-header">
          <h2 class="view-title">Digital Skill Passport</h2>
          <p class="view-subtitle">NEP 2020-compliant, AI-verified credential portfolio.</p>
        </div>
        <div style="display:flex;gap:10px;align-self:flex-start;">
          <button class="btn-ghost btn-sm" onclick="openEditProfileModal()"><i class="fa-solid fa-pen"></i> Edit</button>
          <button class="btn-gold btn-sm" onclick="triggerQRModal()"><i class="fa-solid fa-qrcode"></i> QR Code</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 290px;gap:22px;margin-bottom:24px;" class="passport-main-grid">
        <!-- Passport card -->
        <div class="passport-hero-card">
          <div class="passport-header-row">
            <div class="passport-avatar-wrap">
              <div class="passport-avatar">${initials}</div>
              <div class="passport-gov-label"><i class="fa-solid fa-check"></i> NEP COMPLIANT</div>
            </div>
            <div class="passport-identity" style="flex:1;">
              <h3 class="passport-name">${profile.name || 'Student'}</h3>
              <div class="passport-detail-row"><i class="fa-solid fa-building-columns"></i> ${profile.college || '—'}</div>
              <div class="passport-detail-row"><i class="fa-solid fa-code-branch"></i> ${profile.branch || '—'} &middot; Semester ${profile.semester || '—'}</div>
              <div class="passport-detail-row"><i class="fa-solid fa-star"></i> CGPA: <strong style="color:var(--secondary);">${profile.cgpa || '—'}</strong></div>
              ${profile.bio ? `<div style="font-size:0.78rem;color:var(--text-muted);font-style:italic;margin-top:8px;">"${profile.bio.substring(0,110)}${profile.bio.length>110?'...':''}"</div>` : ''}
              <div class="passport-id-code"><i class="fa-solid fa-barcode"></i> SP-${String(profile.user_id || profile.id || 1).padStart(5,'0')}</div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:5px;flex-shrink:0;">
              ${renderProgressRing(completeness, 90, completeness >= 80 ? 'var(--secondary)' : 'var(--primary)')}
              <span style="font-size:0.68rem;color:var(--text-muted);text-align:center;">Passport<br>Score</span>
            </div>
          </div>

          <div class="passport-stats-strip">
            <div class="p-stat"><div class="p-stat-val">${totalSkills}</div><div class="p-stat-lbl">Skills</div></div>
            <div class="p-stat"><div class="p-stat-val" style="color:var(--gold);">${verifiedCount}</div><div class="p-stat-lbl">Verified</div></div>
            <div class="p-stat"><div class="p-stat-val" style="color:var(--accent);">${totalHrs}</div><div class="p-stat-lbl">Log Hrs</div></div>
            <div class="p-stat"><div class="p-stat-val" style="color:var(--violet);">${credits}</div><div class="p-stat-lbl">Credits</div></div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px;">
            ${profile.linkedin_url ? `<a href="${profile.linkedin_url}" target="_blank" class="btn-ghost btn-sm" style="color:#38bdf8;"><i class="fa-brands fa-linkedin"></i> LinkedIn</a>` : ''}
            ${profile.github_url   ? `<a href="${profile.github_url}"   target="_blank" class="btn-ghost btn-sm"><i class="fa-brands fa-github"></i> GitHub</a>` : ''}
            <span style="margin-left:auto;font-size:0.8rem;">Status: ${activeApp ? renderStatusChip(activeApp.status) : '<span style="color:var(--text-muted);font-size:0.8rem;">—</span>'}</span>
          </div>
        </div>

        <!-- Sidebar -->
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="glass-card-sm" style="padding:18px;">
            <div style="font-size:0.7rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;"><i class="fa-solid fa-chart-pie" style="color:var(--primary);margin-right:5px;"></i>Hours Progress</div>
            <div style="display:flex;align-items:baseline;gap:4px;margin-bottom:8px;">
              <span style="font-size:2rem;font-weight:900;color:var(--secondary);">${totalHrs}</span>
              <span style="font-size:0.85rem;color:var(--text-muted);">/ 200 hrs</span>
            </div>
            <div class="progress-bar-track mb-1"><div class="progress-bar-fill" style="width:${Math.min(totalHrs/2,100)}%"></div></div>
            <div style="font-size:0.72rem;color:var(--text-muted);">${Math.min(Math.round(totalHrs/2),100)}% of target</div>
          </div>

          <div class="glass-card-sm" style="padding:18px;">
            <div style="font-size:0.7rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;"><i class="fa-solid fa-briefcase" style="color:var(--secondary);margin-right:5px;"></i>Applications</div>
            ${apps.length > 0
              ? apps.slice(0,3).map(a => `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);">
                    <div style="font-size:0.78rem;font-weight:500;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${a.internship?.title || 'Internship'}</div>
                    ${renderStatusChip(a.status)}
                  </div>
                `).join('')
              : '<div style="font-size:0.8rem;color:var(--text-muted);text-align:center;padding:10px;">No applications yet</div>'}
          </div>
        </div>
      </div>

      <!-- Skills Grid -->
      ${skills.length > 0
        ? `<div class="glass-card" style="padding:22px;">
            <h3 class="section-title"><i class="fa-solid fa-certificate ti"></i> Skill Badges</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;">
              ${skills.map(sk => renderSkillBadge(sk)).join('')}
            </div>
           </div>`
        : `<div class="empty-state glass-card"><div class="empty-icon"><i class="fa-solid fa-circle-plus"></i></div><div class="empty-title">No skills yet</div><div class="empty-desc">Go to Skill Hub to add and verify your skills.</div><button class="btn-primary mt-3" onclick="switchTab('skills')"><i class="fa-solid fa-graduation-cap"></i> Skill Hub</button></div>`}
    </div>
  `;
}

async function triggerQRModal() {
  try {
    const res = await api.getQRData();
    if (res && res.success) { showQRModal(res.data); return; }
  } catch(e) {}
  const profile = studentPassportData?.profile || studentPassportData || {};
  const skills  = studentPassportData?.skills  || [];
  showQRModal({
    unique_id: `SP-${String(profile.user_id || profile.id || 1).padStart(5,'0')}`,
    name: profile.name || 'Student', college: profile.college || '', branch: profile.branch || '',
    verified_skills: skills.filter(s => s.verified).map(s => s.name),
    verified_count: skills.filter(s => s.verified).length,
    passport_score: profile.passport_completeness || 0,
    verify_url: `https://skillpassport.in/verify/SP-${String(profile.user_id || profile.id || 1).padStart(5,'0')}`,
  });
}

function openEditProfileModal() {
  const p = studentPassportData?.profile || studentPassportData || {};
  showModal('Edit Profile', `
    <form id="edit-profile-form" style="display:flex;flex-direction:column;gap:12px;">
      <div class="form-group-row">
        <div class="form-group"><label class="form-label">Full Name</label><input type="text" class="form-input" id="ep-name" value="${p.name||''}" required /></div>
        <div class="form-group"><label class="form-label">Roll Number</label><input type="text" class="form-input" id="ep-roll" value="${p.roll_no||''}" /></div>
      </div>
      <div class="form-group-row">
        <div class="form-group"><label class="form-label">College</label><input type="text" class="form-input" id="ep-college" value="${p.college||''}" /></div>
        <div class="form-group"><label class="form-label">Branch</label><input type="text" class="form-input" id="ep-branch" value="${p.branch||''}" /></div>
      </div>
      <div class="form-group-row">
        <div class="form-group"><label class="form-label">Semester</label><select class="form-input" id="ep-semester">${[1,2,3,4,5,6,7,8].map(s=>`<option value="${s}" ${p.semester==s?'selected':''}>${s}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">CGPA</label><input type="number" class="form-input" id="ep-cgpa" value="${p.cgpa||''}" step="0.1" min="0" max="10" /></div>
      </div>
      <div class="form-group"><label class="form-label">Bio</label><textarea class="form-input" id="ep-bio" rows="3">${p.bio||''}</textarea></div>
      <div class="form-group-row">
        <div class="form-group"><label class="form-label"><i class="fa-brands fa-linkedin" style="color:#38bdf8;"></i> LinkedIn</label><input type="url" class="form-input" id="ep-linkedin" value="${p.linkedin_url||''}" placeholder="https://linkedin.com/in/..." /></div>
        <div class="form-group"><label class="form-label"><i class="fa-brands fa-github"></i> GitHub</label><input type="url" class="form-input" id="ep-github" value="${p.github_url||''}" placeholder="https://github.com/..." /></div>
      </div>
    </form>
  `, [
    { text: 'Cancel', class: 'btn-ghost', closeAfter: true },
    { text: '<i class="fa-solid fa-save"></i> Save', class: 'btn-primary', onClick: submitEditProfile, closeAfter: false },
  ]);
}

async function submitEditProfile() {
  const payload = {
    name: document.getElementById('ep-name')?.value?.trim(),
    roll_no: document.getElementById('ep-roll')?.value?.trim(),
    college: document.getElementById('ep-college')?.value?.trim(),
    branch: document.getElementById('ep-branch')?.value?.trim(),
    semester: parseInt(document.getElementById('ep-semester')?.value || '5'),
    cgpa: parseFloat(document.getElementById('ep-cgpa')?.value || '0'),
    bio: document.getElementById('ep-bio')?.value?.trim(),
    linkedin_url: document.getElementById('ep-linkedin')?.value?.trim(),
    github_url: document.getElementById('ep-github')?.value?.trim(),
  };
  if (!payload.name) { showToast('Name is required.', 'error'); return; }
  try {
    const res = await api.updatePassport(payload);
    if (res?.success) {
      if (studentPassportData?.profile) Object.assign(studentPassportData.profile, res.data);
      else Object.assign(studentPassportData || {}, res.data);
      showToast('Profile updated!', 'success');
      closeModal(); studentPassportData = null;
      loadStudentTab('passport');
    }
  } catch(e) {
    if (e.message === 'NETWORK_ERROR') {
      if (studentPassportData?.profile) Object.assign(studentPassportData.profile, payload);
      showToast('Offline: Updated locally.', 'success');
      closeModal(); loadStudentTab('passport');
    } else showToast(e.message, 'error');
  }
}

/* ══════════════ TAB 2 — INTERNSHIPS ══════════════ */
let _filterDomain = '', _filterLocation = '', _filterType = '';

async function renderInternshipsTab(container) {
  try {
    const res = await api.getInternships();
    if (res?.success) allInternshipsList = res.data;
  } catch(e) { allInternshipsList = MOCK.internships; }

  try {
    const res = await api.getApplications();
    if (res?.success) studentApplications = res.data;
  } catch(e) { studentApplications = MOCK.passport.applications || []; }

  const domains = [...new Set(allInternshipsList.map(i => i.domain).filter(Boolean))];

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header">
        <h2 class="view-title">Find Internships</h2>
        <p class="view-subtitle">Browse verified, credit-linked opportunities from NEP partner companies.</p>
      </div>
      <div class="filters-card">
        <div class="filter-group">
          <label>Domain</label>
          <select class="form-input" id="filter-domain" onchange="applyInternshipFilters()">
            <option value="">All Domains</option>
            ${domains.map(d => `<option value="${d}" ${_filterDomain===d?'selected':''}>${d}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group">
          <label>Location</label>
          <input type="text" class="form-input" id="filter-location" placeholder="City or Remote" value="${_filterLocation}" oninput="applyInternshipFilters()" />
        </div>
        <div class="filter-group">
          <label>Work Type</label>
          <select class="form-input" id="filter-type" onchange="applyInternshipFilters()">
            <option value="">All Types</option>
            <option value="remote" ${_filterType==='remote'?'selected':''}>Remote</option>
            <option value="hybrid" ${_filterType==='hybrid'?'selected':''}>Hybrid</option>
            <option value="onsite" ${_filterType==='onsite'?'selected':''}>On-Site</option>
          </select>
        </div>
      </div>

      <div class="intern-portal-grid">
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
            <h3 class="section-title mb-0"><i class="fa-solid fa-briefcase ti"></i> Open Positions</h3>
            <span id="listing-count" style="font-size:0.8rem;color:var(--text-muted);"></span>
          </div>
          <div class="internships-grid" id="internships-grid-content"></div>
        </div>
        <div class="glass-card" style="padding:20px;">
          <h3 class="section-title"><i class="fa-solid fa-list-check ti"></i> Application Tracker</h3>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Internship</th><th>Date</th><th>Status</th><th></th></tr></thead>
              <tbody id="app-tracker-content"></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
  applyInternshipFilters();
  renderApplicationTracker();
}

function applyInternshipFilters() {
  _filterDomain   = document.getElementById('filter-domain')?.value   || '';
  _filterLocation = document.getElementById('filter-location')?.value || '';
  _filterType     = document.getElementById('filter-type')?.value     || '';
  const grid = document.getElementById('internships-grid-content');
  const countEl = document.getElementById('listing-count');
  if (!grid) return;
  const filtered = allInternshipsList.filter(item => {
    const matchD = !_filterDomain   || (item.domain||'') === _filterDomain;
    const matchL = !_filterLocation || (item.location||'').toLowerCase().includes(_filterLocation.toLowerCase());
    const matchT = !_filterType     || (item.type||'').toLowerCase() === _filterType.toLowerCase();
    return matchD && matchL && matchT;
  });
  if (countEl) countEl.textContent = `${filtered.length} result${filtered.length!==1?'s':''}`;
  if (filtered.length === 0) { grid.innerHTML = '<div class="no-data-msg" style="grid-column:1/-1;">No internships match your filters.</div>'; return; }
  const appliedIds = new Set((studentApplications || []).map(a => a.internship_id || a.internship?.id));
  grid.innerHTML = filtered.map(item => renderInternshipCard(item, appliedIds.has(item.id) ? null : 'applyForInternship', appliedIds.has(item.id))).join('');
}

function renderApplicationTracker() {
  const tbody = document.getElementById('app-tracker-content');
  if (!tbody) return;
  if (!studentApplications || studentApplications.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="text-center" style="padding:28px;color:var(--text-muted);">No applications yet.</td></tr>';
    return;
  }
  tbody.innerHTML = studentApplications.map(app => renderApplicationRow(app)).join('');
}

async function applyForInternship(id) {
  try {
    const res = await api.applyToInternship(id);
    showToast(res?.message || 'Applied successfully!', 'success');
    studentApplications = null;
    await loadStudentTab('internships');
  } catch(e) {
    if (e.message === 'NETWORK_ERROR') {
      if (!studentApplications) studentApplications = [];
      const item = allInternshipsList.find(i => i.id === id);
      studentApplications.unshift({ id: Date.now(), internship_id: id, status: 'applied', applied_date: new Date().toISOString().split('T')[0], internship: item });
      showToast('Offline: Application saved!', 'success');
      applyInternshipFilters(); renderApplicationTracker();
    } else showToast(e.message, 'error');
  }
}

async function acceptOffer(appId) {
  showToast('Offer accepted! NEP credit will be generated.', 'success');
  const app = studentApplications?.find(a => a.id === appId);
  if (app) app.status = 'completed';
  renderApplicationTracker();
}

/* ══════════════ TAB 3 — LOGBOOK ══════════════ */
async function renderLogbookTab(container) {
  try {
    const res = await api.getLogbook();
    if (res?.success) studentLogbook = res.data;
  } catch(e) { studentLogbook = MOCK.logbook; }

  const entries    = studentLogbook.entries || studentLogbook || [];
  const totalHours = studentLogbook.total_hours ?? (Array.isArray(entries) ? entries.reduce((s,e) => s+(e.hours_worked||0),0) : 0);
  const reqHours   = studentLogbook.required_hours || 200;
  const pct        = Math.min(Math.round((totalHours/reqHours)*100), 100);
  const approved   = Array.isArray(entries) ? entries.filter(e => e.faculty_approved).length : 0;
  const pending    = Array.isArray(entries) ? entries.filter(e => !e.faculty_approved && e.approved_by !== 'REJECTED').length : 0;

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header">
        <h2 class="view-title">Digital Logbook</h2>
        <p class="view-subtitle">Log daily internship work. Faculty-approved hours count toward NEP credits.</p>
      </div>

      <div class="glass-card mb-4" style="padding:24px;">
        <div style="display:grid;grid-template-columns:1fr auto;gap:24px;align-items:center;">
          <div>
            <div style="font-size:0.7rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">HOURS TRACKER</div>
            <div style="display:flex;align-items:baseline;gap:5px;margin-bottom:12px;">
              <span style="font-size:2.5rem;font-weight:900;color:var(--secondary);">${totalHours}</span>
              <span style="font-size:0.9rem;color:var(--text-muted);">/ ${reqHours} hrs</span>
            </div>
            <div class="progress-label-row"><span class="progress-label-text">Progress</span><span class="progress-label-pct">${pct}%</span></div>
            <div class="progress-bar-track" style="height:10px;"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;min-width:200px;">
            <div class="glass-card-sm" style="padding:14px;text-align:center;"><div style="font-size:1.5rem;font-weight:900;color:var(--success);">${approved}</div><div style="font-size:0.7rem;color:var(--text-muted);">Approved</div></div>
            <div class="glass-card-sm" style="padding:14px;text-align:center;"><div style="font-size:1.5rem;font-weight:900;color:var(--warning);">${pending}</div><div style="font-size:0.7rem;color:var(--text-muted);">Pending</div></div>
            <div class="glass-card-sm" style="padding:14px;text-align:center;"><div style="font-size:1.5rem;font-weight:900;color:var(--primary);">${Array.isArray(entries)?entries.length:0}</div><div style="font-size:0.7rem;color:var(--text-muted);">Entries</div></div>
            <div class="glass-card-sm" style="padding:14px;text-align:center;"><div style="font-size:1.5rem;font-weight:900;color:var(--text-muted);">${Math.max(0,reqHours-totalHours)}</div><div style="font-size:0.7rem;color:var(--text-muted);">Remaining</div></div>
          </div>
        </div>
        <div class="divider"></div>
        <div style="display:flex;gap:10px;">
          <button class="btn-primary" onclick="openAddLogModal()"><i class="fa-solid fa-plus"></i> Add Entry</button>
          <button class="btn-ghost" onclick="window.print()"><i class="fa-solid fa-print"></i> Print</button>
        </div>
      </div>

      <h3 class="section-title"><i class="fa-solid fa-list ti"></i> Work Entries</h3>
      ${Array.isArray(entries) && entries.length > 0
        ? `<div class="logbook-grid">${entries.map(e => renderLogbookEntry(e)).join('')}</div>`
        : `<div class="empty-state glass-card"><div class="empty-icon"><i class="fa-solid fa-book-open"></i></div><div class="empty-title">No entries yet</div><div class="empty-desc">Start logging your daily work for faculty approval.</div><button class="btn-primary mt-3" onclick="openAddLogModal()"><i class="fa-solid fa-plus"></i> Add First Entry</button></div>`}
    </div>
  `;
}

function openAddLogModal() {
  const today = new Date().toISOString().split('T')[0];
  showModal('Add Logbook Entry', `
    <form style="display:flex;flex-direction:column;gap:12px;">
      <div class="form-group-row">
        <div class="form-group"><label class="form-label">Date</label><input type="date" class="form-input" id="log-date" value="${today}" max="${today}" required /></div>
        <div class="form-group"><label class="form-label">Hours Worked</label><input type="number" class="form-input" id="log-hours" min="1" max="12" value="8" required /></div>
      </div>
      <div class="form-group"><label class="form-label">Task Title</label><input type="text" class="form-input" id="log-title" placeholder="e.g. Built REST API for authentication" required /></div>
      <div class="form-group"><label class="form-label">Description</label><textarea class="form-input" id="log-desc" rows="4" placeholder="What did you work on? Technologies used, challenges, outcomes..." required></textarea></div>
    </form>
  `, [
    { text: 'Cancel', class: 'btn-ghost', closeAfter: true },
    { text: '<i class="fa-solid fa-save"></i> Submit', class: 'btn-primary', onClick: submitLogbookEntry, closeAfter: false },
  ]);
}

async function submitLogbookEntry() {
  const dateVal  = document.getElementById('log-date')?.value;
  const titleVal = document.getElementById('log-title')?.value?.trim();
  const descVal  = document.getElementById('log-desc')?.value?.trim();
  const hoursVal = parseFloat(document.getElementById('log-hours')?.value || '8');
  if (!dateVal || !titleVal || !descVal) { showToast('Fill all required fields.', 'error'); return; }
  const payload = { date: dateVal, title: titleVal, description: descVal, hours_worked: hoursVal };
  try {
    const res = await api.addLogbookEntry(payload);
    showToast(res?.message || 'Entry added! Awaiting faculty approval.', 'success');
    closeModal(); studentLogbook = null; loadStudentTab('logbook');
  } catch(e) {
    if (e.message === 'NETWORK_ERROR') {
      const entries = studentLogbook.entries || [];
      entries.unshift({ id: Date.now(), date: dateVal, title: titleVal, description: descVal, hours_worked: hoursVal, faculty_approved: false });
      studentLogbook = { entries, total_hours: (studentLogbook.total_hours||0)+hoursVal, required_hours: 200 };
      showToast('Offline: Entry saved locally.', 'success');
      closeModal(); loadStudentTab('logbook');
    } else showToast(e.message, 'error');
  }
}

/* ══════════════ TAB 4 — SKILLS ══════════════ */
async function renderSkillsTab(container) {
  try {
    const res = await api.getSkills();
    if (res?.success) studentSkillsList = res.data;
  } catch(e) { studentSkillsList = MOCK.passport.skills || []; }

  const cats = { technical: [], soft: [], domain: [] };
  studentSkillsList.forEach(s => {
    const c = (s.category||'').toLowerCase();
    if (c.includes('tech')) cats.technical.push(s);
    else if (c.includes('soft')) cats.soft.push(s);
    else cats.domain.push(s);
  });
  const verifiedCount = studentSkillsList.filter(s => s.verified).length;
  const unverified    = studentSkillsList.length - verifiedCount;

  const makeList = list => list.length > 0
    ? list.map(sk => `
        <div class="skill-hub-card">
          <div class="hub-card-left">
            <div class="skill-icon-avatar"><i class="${getSkillIcon(sk.name)}"></i></div>
            <div><span class="hub-skill-name">${sk.name}</span>
              <span class="hub-skill-status ${sk.verified?'verified':''}">${sk.verified ? `<i class="fa-solid fa-certificate" style="color:var(--gold);"></i> ${sk.level||''}` : `<i class="fa-regular fa-circle"></i> Unverified`}</span>
            </div>
          </div>
          <div class="hub-card-right">
            ${sk.verified
              ? `<span class="badge-pill-gold"><i class="fa-solid fa-award"></i> ${sk.verified_by||'Verified'}</span>`
              : `<button class="btn-primary btn-sm" onclick="startSkillQuiz('${sk.name.replace(/'/g,"\\'")}')"><i class="fa-solid fa-brain"></i> Test</button>`}
          </div>
        </div>`).join('')
    : '<div style="font-size:0.82rem;color:var(--text-muted);padding:8px 0;">No skills in this category.</div>';

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header-row">
        <div class="view-header">
          <h2 class="view-title">Skill Readiness Hub</h2>
          <p class="view-subtitle">Take AI tests (70% pass threshold) to earn verified gold badges.</p>
        </div>
        <button class="btn-primary" onclick="openAddSkillModal()"><i class="fa-solid fa-circle-plus"></i> Add Skill</button>
      </div>

      <div class="stats-panel mb-4">
        ${renderStatCard('fa-layer-group', studentSkillsList.length, 'Total Skills', 'primary')}
        ${renderStatCard('fa-certificate', verifiedCount, 'Verified Badges', 'gold')}
        ${renderStatCard('fa-clock', unverified, 'Awaiting Verification', 'teal')}
        ${renderStatCard('fa-percent', studentSkillsList.length > 0 ? Math.round(verifiedCount/studentSkillsList.length*100)+'%' : '0%', 'Verification Rate', 'coral')}
      </div>

      ${unverified > 0 ? `<div style="display:flex;align-items:center;gap:12px;padding:13px 16px;background:rgba(255,217,90,0.07);border:1px solid rgba(255,217,90,0.22);border-radius:var(--radius-sm);margin-bottom:20px;"><i class="fa-solid fa-circle-info" style="color:var(--gold);flex-shrink:0;"></i><div><div style="font-size:0.88rem;font-weight:600;color:var(--gold);">${unverified} unverified skill(s)!</div><div style="font-size:0.78rem;color:var(--text-muted);">Take AI tests to earn gold verification badges.</div></div></div>` : ''}

      <div class="grid-3" style="align-items:start;">
        <div class="glass-card" style="padding:18px;"><h3 class="section-title"><i class="fa-solid fa-laptop-code ti"></i> Technical (${cats.technical.length})</h3>${makeList(cats.technical)}</div>
        <div class="glass-card" style="padding:18px;"><h3 class="section-title"><i class="fa-solid fa-comments ti"></i> Soft Skills (${cats.soft.length})</h3>${makeList(cats.soft)}</div>
        <div class="glass-card" style="padding:18px;"><h3 class="section-title"><i class="fa-solid fa-puzzle-piece ti" style="color:var(--accent);"></i> Domain (${cats.domain.length})</h3>${makeList(cats.domain)}</div>
      </div>
    </div>
  `;
}

function openAddSkillModal() {
  const catalog = MOCK.skillsCatalog;
  const all = [...catalog.technical, ...catalog.soft, ...catalog.domain].sort();
  showModal('Add Skill to Passport', `
    <form style="display:flex;flex-direction:column;gap:13px;">
      <div class="form-group"><label class="form-label">Skill Name</label>
        <input type="text" class="form-input" id="skill-name" placeholder="Type a skill name…" list="skill-sugg" required autocomplete="off" />
        <datalist id="skill-sugg">${all.map(s=>`<option value="${s}"></option>`).join('')}</datalist>
      </div>
      <div class="form-group-row">
        <div class="form-group"><label class="form-label">Category</label>
          <select class="form-input" id="skill-category"><option value="technical">Technical</option><option value="soft">Soft Skill</option><option value="domain">Domain</option></select>
        </div>
        <div class="form-group"><label class="form-label">Level</label>
          <select class="form-input" id="skill-level"><option value="beginner">Beginner</option><option value="intermediate" selected>Intermediate</option><option value="advanced">Advanced</option></select>
        </div>
      </div>
      <div style="background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px;font-size:0.8rem;color:var(--text-muted);"><i class="fa-solid fa-lightbulb" style="color:var(--gold);margin-right:6px;"></i>After adding, take an AI verification test to earn a gold badge.</div>
    </form>
  `, [
    { text: 'Cancel', class: 'btn-ghost', closeAfter: true },
    { text: '<i class="fa-solid fa-plus"></i> Add Skill', class: 'btn-primary', onClick: submitAddSkill, closeAfter: false },
  ]);
}

async function submitAddSkill() {
  const name  = document.getElementById('skill-name')?.value?.trim();
  const cat   = document.getElementById('skill-category')?.value;
  const level = document.getElementById('skill-level')?.value;
  if (!name) { showToast('Enter a skill name.', 'error'); return; }
  if (studentSkillsList.some(s => s.name.toLowerCase() === name.toLowerCase())) { showToast('Skill already in profile!', 'warning'); return; }
  try {
    const res = await api.addSkill({ name, category: cat, level });
    if (res?.success) {
      studentSkillsList.push(res.data);
      if (studentPassportData?.skills) studentPassportData.skills.push(res.data);
      showToast(`${name} added!`, 'success'); closeModal(); loadStudentTab('skills');
    }
  } catch(e) {
    if (e.message === 'NETWORK_ERROR') {
      const sk = { id: Date.now(), name, category: cat, level, verified: false, earned_date: new Date().toISOString().split('T')[0] };
      studentSkillsList.push(sk);
      if (studentPassportData?.skills) studentPassportData.skills.push(sk);
      showToast('Offline: Skill saved.', 'success'); closeModal(); loadStudentTab('skills');
    } else showToast(e.message, 'error');
  }
}

/* ── AI Skill Quiz ── */
const SKILL_QUIZZES = {
  Python: [
    { q: 'Which data structure is mutable in Python?', o: ['Tuple','String','List','FrozenSet'], a: 2 },
    { q: 'What does `len()` return?', o: ['Last element','Length of object','Memory size','A copy'], a: 1 },
    { q: 'What is the output of `type(3/2)` in Python 3?', o: ['int','float','double','fraction'], a: 1 },
    { q: 'Which keyword defines a function?', o: ['func','define','def','function'], a: 2 },
    { q: 'What is `print(2 ** 3)` output?', o: ['6','9','8','Error'], a: 2 },
  ],
  'Machine Learning': [
    { q: 'Best algorithm for binary classification?', o: ['Linear Regression','K-Means','Logistic Regression','PCA'], a: 2 },
    { q: 'What does overfitting mean?', o: ['Perfect generalization','Memorizes train data; fails on new','Model too simple','Too few params'], a: 1 },
    { q: 'What is cross-validation used for?', o: ['Speed up training','Data leakage prevention','Evaluate generalization','Feature selection'], a: 2 },
    { q: 'Which technique prevents overfitting?', o: ['More epochs','Regularization','Remove validation','More features'], a: 1 },
    { q: 'What does "train-test split" achieve?', o: ['Faster training','Evaluate model on unseen data','More training data','Better features'], a: 1 },
  ],
  JavaScript: [
    { q: 'What does `===` compare?', o: ['Only value','Only type','Both value and type','Neither'], a: 2 },
    { q: 'Which method adds to end of array?', o: ['pop()','shift()','push()','unshift()'], a: 2 },
    { q: 'What does `typeof null` return?', o: ['"null"','"undefined"','"object"','"boolean"'], a: 2 },
    { q: 'How to declare a constant?', o: ['var x=1','let x=1','const x=1','static x=1'], a: 2 },
    { q: 'What does `Array.isArray([])` return?', o: ['false','undefined','null','true'], a: 3 },
  ],
  SQL: [
    { q: 'Which clause filters after aggregation?', o: ['WHERE','HAVING','GROUP BY','ORDER BY'], a: 1 },
    { q: 'What does PRIMARY KEY ensure?', o: ['Allows NULLs','Unique row identification','Links tables','Sorts data'], a: 1 },
    { q: 'Which JOIN returns all rows from both tables?', o: ['INNER','LEFT','RIGHT','FULL OUTER'], a: 3 },
    { q: 'What does COUNT(*) return?', o: ['Sum of values','Non-NULL rows','Max value','All rows'], a: 3 },
    { q: 'Which keyword removes duplicates?', o: ['UNIQUE','DISTINCT','DIFFERENT','FILTER'], a: 1 },
  ],
  'UI/UX Design': [
    { q: 'What does UX stand for?', o: ['User Experience','User Execution','Universal Exchange','Unique Experience'], a: 0 },
    { q: 'What is a wireframe?', o: ['Final mockup','Low-fidelity layout','CSS framework','User persona'], a: 1 },
    { q: 'Primary goal of accessibility?', o: ['Better aesthetics','Inclusive design','Faster load','Reduced code'], a: 1 },
    { q: 'What does "affordance" mean in design?', o: ['Color theory','Visual hierarchy','Perceivable action a UI suggests','Typography scale'], a: 2 },
    { q: 'What is a design system?', o: ['Figma plugin','Reusable components & guidelines','CSS preprocessor','PM tool'], a: 1 },
  ],
  'Data Analysis': [
    { q: 'Best Python library for data analysis?', o: ['NumPy','Pandas','Matplotlib','Scikit-learn'], a: 1 },
    { q: 'What does a box plot display?', o: ['Mean only','Median, quartiles, outliers','Std deviation','Correlation'], a: 1 },
    { q: 'Median of [1,2,3,4,5]?', o: ['2','2.5','3','3.5'], a: 2 },
    { q: 'What does correlation -1 indicate?', o: ['No correlation','Perfect positive','Perfect negative','Weak positive'], a: 2 },
    { q: 'Best chart for distribution?', o: ['Bar chart','Line chart','Histogram','Pie chart'], a: 2 },
  ],
  default: [
    { q: 'What does REST stand for?', o: ['Remote Exec State Transfer','Representational State Transfer','Rapid Endpoint Service Toolkit','Resource Xchange State Transfer'], a: 1 },
    { q: 'Which HTTP method creates a resource?', o: ['GET','PUT','DELETE','POST'], a: 3 },
    { q: 'What is Git used for?', o: ['Database management','Distributed version control','Web hosting','CI/CD'], a: 1 },
    { q: 'What is an API?', o: ['Database schema','Application Programming Interface','IDE plugin','Cloud provider'], a: 1 },
    { q: 'What does CI/CD stand for?', o: ['Code Integration/Deployment','Continuous Integration/Delivery','Continuous Input/Data','Cloud Integration/Deployment'], a: 1 },
  ],
};

let _activeQuizSkill   = '';
let _activeQuizAnswers = [];

function startSkillQuiz(skillName) {
  _activeQuizSkill   = skillName;
  _activeQuizAnswers = [];
  renderQuizQuestion(0);
}

function renderQuizQuestion(index) {
  const quiz = SKILL_QUIZZES[_activeQuizSkill] || SKILL_QUIZZES.default;
  if (index >= quiz.length) { evaluateQuizResult(); return; }
  const q = quiz[index];
  const pct = ((index + 1) / quiz.length) * 100;
  showModal(`AI Skill Test — ${_activeQuizSkill}`, `
    <div style="padding:4px 0 8px;">
      <div class="quiz-progress-bar"><div class="quiz-progress-fill" style="width:${pct}%"></div></div>
      <div class="quiz-question-number">Question ${index + 1} of ${quiz.length}</div>
      <h3 class="quiz-question-text">${q.q}</h3>
      <div class="quiz-options-list">
        ${q.o.map((opt, i) => `
          <button class="quiz-option-btn" onclick="selectQuizAnswer(${index}, ${i})">
            <span class="option-letter">${String.fromCharCode(65+i)}</span>
            <span class="option-text">${opt}</span>
          </button>`).join('')}
      </div>
    </div>
  `, []);
}

function selectQuizAnswer(qIndex, answerIndex) {
  _activeQuizAnswers[qIndex] = answerIndex;
  const quiz = SKILL_QUIZZES[_activeQuizSkill] || SKILL_QUIZZES.default;
  const nextIndex = qIndex + 1;
  if (nextIndex < quiz.length) renderQuizQuestion(nextIndex);
  else evaluateQuizResult();
}

async function evaluateQuizResult() {
  const quiz = SKILL_QUIZZES[_activeQuizSkill] || SKILL_QUIZZES.default;
  let correct = 0;
  quiz.forEach((q, i) => { if (_activeQuizAnswers[i] === q.a) correct++; });
  const score  = Math.round((correct / quiz.length) * 100);
  const passed = score >= 70;

  // Submit to backend
  try {
    await api.submitSkillTest({ skill_name: _activeQuizSkill, answers: _activeQuizAnswers });
  } catch(e) {
    // Handle offline: update local state
    if (passed) {
      const sk = studentSkillsList.find(s => s.name === _activeQuizSkill);
      if (sk) { sk.verified = true; sk.verified_by = 'AI Test'; }
      else { studentSkillsList.push({ id: Date.now(), name: _activeQuizSkill, category: 'technical', level: 'intermediate', verified: true, verified_by: 'AI Test' }); }
      if (studentPassportData?.skills) {
        const psk = studentPassportData.skills.find(s => s.name === _activeQuizSkill);
        if (psk) psk.verified = true;
        else studentPassportData.skills.push({ name: _activeQuizSkill, verified: true });
      }
    }
  }

  showModal('Assessment Result', `
    <div class="quiz-result-wrap">
      <div class="result-badge-icon ${passed?'pass':'fail'}">
        <i class="fa-solid ${passed?'fa-medal':'fa-circle-exclamation'}"></i>
      </div>
      <h3 class="result-headline">${passed ? 'Verification Passed! 🎉' : 'Keep Learning! 📚'}</h3>
      <div class="result-score-block">
        <div class="result-score">${score}%</div>
        <div class="result-score-lbl">Your Score (${correct}/${quiz.length} correct)</div>
      </div>
      <p class="result-msg">${passed
        ? `Congratulations! You scored ${score}%. A verified gold badge has been added to your Skill Passport.`
        : `You scored ${score}%. The passing threshold is 70%. Review the material and try again!`}</p>
    </div>
  `, [
    { text: passed ? '<i class="fa-solid fa-party-horn"></i> View Passport' : '<i class="fa-solid fa-rotate-right"></i> Try Again', class: 'btn-primary', onClick: () => { closeModal(); if(passed) { studentPassportData=null; loadStudentTab('passport'); } else loadStudentTab('skills'); } },
    { text: 'Back to Skills', class: 'btn-ghost', onClick: () => { closeModal(); loadStudentTab('skills'); } },
  ]);
}

/* ══════════════ TAB 5 — CREDITS ══════════════ */
async function renderCreditsTab(container) {
  try {
    const res = await api.getCredits();
    if (res?.success) studentCredits = res.data;
  } catch(e) { studentCredits = MOCK.credits; }

  const total    = studentCredits.total_credits || 0;
  const required = studentCredits.required_credits || 4;
  const pct      = Math.min(Math.round((total / required) * 100), 100);
  const isNep    = studentCredits.nep_compliant;
  const hours    = studentCredits.logbook_hours || 0;
  const checklist = studentCredits.checklist || [];
  const records   = studentCredits.records   || [];
  const doneCount = checklist.filter(c => c.done).length;

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header">
        <h2 class="view-title">Credits & NEP Tracker</h2>
        <p class="view-subtitle">Track your NEP 2020 credit accumulation and compliance status.</p>
      </div>

      <!-- Hero card -->
      <div class="glass-card mb-4" style="padding:28px;text-align:center;background:linear-gradient(135deg,rgba(124,115,255,0.08),rgba(0,229,184,0.04));">
        <div style="display:flex;justify-content:center;margin-bottom:16px;">
          ${renderProgressRing(pct, 110, isNep ? 'var(--secondary)' : 'var(--primary)')}
        </div>
        <h3 style="font-size:1.3rem;font-weight:800;margin-bottom:6px;">${total} / ${required} NEP Credits Earned</h3>
        <div style="display:inline-flex;align-items:center;gap:6px;padding:6px 16px;border-radius:99px;font-size:0.82rem;font-weight:700;margin-bottom:18px;${isNep?'background:rgba(34,197,94,0.12);color:var(--success);border:1px solid rgba(34,197,94,0.3);':'background:rgba(245,158,11,0.12);color:var(--warning);border:1px solid rgba(245,158,11,0.3);'}">
          <i class="fa-solid ${isNep?'fa-circle-check':'fa-clock'}"></i> ${isNep ? 'NEP Compliant' : 'In Progress'}
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;max-width:450px;margin:0 auto;">
          <div class="glass-card-sm" style="padding:14px;text-align:center;"><div style="font-size:1.4rem;font-weight:900;color:var(--secondary);">${hours}</div><div style="font-size:0.7rem;color:var(--text-muted);">Log Hours</div></div>
          <div class="glass-card-sm" style="padding:14px;text-align:center;"><div style="font-size:1.4rem;font-weight:900;color:var(--gold);">${doneCount}</div><div style="font-size:0.7rem;color:var(--text-muted);">Requirements Met</div></div>
          <div class="glass-card-sm" style="padding:14px;text-align:center;"><div style="font-size:1.4rem;font-weight:900;color:var(--primary);">${checklist.length-doneCount}</div><div style="font-size:0.7rem;color:var(--text-muted);">Remaining</div></div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:22px;" class="credits-grid">
        <!-- NEP Checklist -->
        <div class="glass-card" style="padding:22px;">
          <h3 class="section-title"><i class="fa-solid fa-clipboard-check ti"></i> NEP Compliance Checklist</h3>
          <div class="checklist-list">
            ${checklist.map(item => `
              <div class="checklist-item ${item.done?'done':''}">
                <div class="checklist-check"><i class="fa-solid fa-check"></i></div>
                <span class="checklist-label">${item.item}</span>
                ${item.done ? '<i class="fa-solid fa-circle-check" style="color:var(--success);font-size:0.9rem;flex-shrink:0;"></i>' : ''}
              </div>`).join('')}
          </div>
        </div>

        <!-- Credit records & Progress -->
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="glass-card" style="padding:22px;">
            <h3 class="section-title"><i class="fa-solid fa-timeline ti"></i> Progress Overview</h3>
            <div style="display:flex;flex-direction:column;gap:14px;">
              <div>
                <div class="progress-label-row"><span class="progress-label-text">NEP Credits</span><span class="progress-label-pct">${total}/${required}</span></div>
                <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
              </div>
              <div>
                <div class="progress-label-row"><span class="progress-label-text">Logbook Hours</span><span class="progress-label-pct">${hours}/200</span></div>
                <div class="progress-bar-track"><div class="progress-bar-fill teal" style="width:${Math.min(hours/2,100)}%"></div></div>
              </div>
              <div>
                <div class="progress-label-row"><span class="progress-label-text">Checklist Progress</span><span class="progress-label-pct">${doneCount}/${checklist.length}</span></div>
                <div class="progress-bar-track"><div class="progress-bar-fill gold" style="width:${checklist.length>0?Math.round(doneCount/checklist.length*100):0}%"></div></div>
              </div>
            </div>
          </div>

          ${records.length > 0 ? `
            <div class="glass-card" style="padding:22px;">
              <h3 class="section-title"><i class="fa-solid fa-receipt ti"></i> Credit Records</h3>
              ${records.map(r => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);">
                  <div><div style="font-size:0.88rem;font-weight:600;">Semester ${r.semester} · ${r.academic_year}</div><div style="font-size:0.76rem;color:var(--text-muted);">NEP Internship Credit</div></div>
                  <span style="font-size:1.1rem;font-weight:800;color:var(--secondary);">+${r.credits_earned} cr</span>
                </div>`).join('')}
            </div>
          ` : ''}

          <div class="glass-card-sm" style="padding:18px;border:1px solid rgba(255,217,90,0.2);background:rgba(255,217,90,0.04);">
            <div style="font-size:0.82rem;color:var(--gold);font-weight:600;margin-bottom:6px;"><i class="fa-solid fa-info-circle" style="margin-right:5px;"></i>NEP 2020 Requirements</div>
            <ul style="font-size:0.78rem;color:var(--text-muted);padding-left:16px;display:flex;flex-direction:column;gap:4px;">
              <li>Minimum 4 NEP credits per internship</li>
              <li>Minimum 200 hours of documented work</li>
              <li>Faculty-approved logbook entries</li>
              <li>At least 1 verified skill badge</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  `;
}
