/* ============================================================
   college.js — College Admin View Controller
   Tabs: Dashboard | Students | Logbook Reviews | Analytics | MoUs
   ============================================================ */

let collegeDashboardData = null;
let collegeStudentsList  = [];
let collegeHeatmapData   = [];
let pendingLogbookList   = [];
let collegeMoUPartners   = [
  { name: 'TechCorp India Pvt. Ltd.', industry: 'Software / IT',      MoUSigned: '2024-01-15', activeInternships: 2, contact: 'Rohan Kapoor' },
  { name: 'DataVision Analytics',      industry: 'Data Science / AI', MoUSigned: '2024-03-10', activeInternships: 2, contact: 'Neha Joshi' },
  { name: 'GreenTech Solutions',       industry: 'CleanTech / ECE',    MoUSigned: '2023-11-20', activeInternships: 2, contact: 'Amit Rajan' },
];

/* ── Tab dispatcher ── */
async function loadCollegeTab(tabId) {
  const container = document.getElementById('tab-content');
  if (!container) return;
  showLoading(container);

  try {
    if (!collegeDashboardData) {
      try {
        const res = await api.getCollegeDashboard();
        if (res?.success) collegeDashboardData = res.data;
      } catch(e) { collegeDashboardData = MOCK.collegeDashboard; }
    }

    switch (tabId) {
      case 'dashboard':        await renderCollegeDashboard(container);  break;
      case 'students':         await renderCollegeStudents(container);   break;
      case 'logbook-approvals':await renderCollegeLogbooks(container);   break;
      case 'analytics':        await renderCollegeAnalytics(container);  break;
      case 'mous':             await renderCollegeMoUs(container);       break;
    }
  } catch(error) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="fa-solid fa-triangle-exclamation"></i></div><div class="empty-title">Error loading</div><div class="empty-desc">${error.message}</div></div>`;
  }
}

/* ══════════════ TAB 1 — LIVE DASHBOARD ══════════════ */
async function renderCollegeDashboard(container) {
  const d = collegeDashboardData;

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header">
        <h2 class="view-title">College Admin Dashboard</h2>
        <p class="view-subtitle">Real-time supervision of student skills, placements, and NEP compliance.</p>
      </div>

      <!-- Stats -->
      <div class="stats-panel mb-4">
        ${renderStatCard('fa-user-graduate', d.total_students || 0, 'Enrolled Students', 'primary')}
        ${renderStatCard('fa-briefcase', `${d.pct_internships || 0}%`, 'Internship Placement Rate', 'teal')}
        ${renderStatCard('fa-brain', d.total_skills_tested || 0, 'Skill Tests Taken', 'gold')}
        ${renderStatCard('fa-circle-check', d.pending_logbook_approvals || 0, 'Pending Approvals', 'coral')}
      </div>

      <!-- Main grid -->
      <div class="college-dash-grid">
        <!-- Skill Heatmap -->
        <div class="heatmap-section glass-card">
          <h3 class="section-title"><i class="fa-solid fa-fire ti" style="color:var(--accent);"></i> Batch Skill Heatmap</h3>
          <p class="section-desc">Popularity of skills across all enrolled students.</p>
          <div class="heatmap-container" id="heatmap-container"></div>
        </div>

        <!-- Activity Feed -->
        <div class="activity-section glass-card">
          <h3 class="section-title"><i class="fa-solid fa-chart-line ti"></i> Recent Activity</h3>
          <div class="activity-feed-list">
            ${(d.recent_activity || []).map(act => `
              <div class="activity-item">
                <div class="activity-bullet border-${act.type || 'primary'}"></div>
                <div>
                  <div class="activity-text">${act.text || `${act.student} — ${act.action}`}</div>
                  <div class="activity-time">${act.time || (act.date ? new Date(act.date).toLocaleDateString('en-IN') : 'Recently')}</div>
                </div>
              </div>`).join('')}
          </div>
          ${d.pending_logbook_approvals > 0 ? `
            <div style="margin-top:14px;padding:10px 14px;background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.25);border-radius:var(--radius-sm);">
              <div style="font-size:0.82rem;font-weight:600;color:var(--warning);"><i class="fa-solid fa-bell" style="margin-right:5px;"></i>${d.pending_logbook_approvals} logbook entries awaiting approval</div>
              <button class="btn-ghost btn-sm mt-2" onclick="switchTab('logbook-approvals')"><i class="fa-solid fa-arrow-right"></i> Review Now</button>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Bar Chart -->
      <div class="glass-card mt-4" style="padding:22px;">
        <h3 class="section-title"><i class="fa-solid fa-chart-bar ti"></i> Top Skill Certifications</h3>
        <div style="height:260px;position:relative;">
          <canvas id="college-skills-canvas"></canvas>
        </div>
      </div>

      <!-- NEP Summary -->
      <div class="stats-panel mt-4">
        ${renderStatCard('fa-user-check', d.students_with_internships || 0, 'Students with Internships', 'success')}
        ${renderStatCard('fa-award', d.verified_skills || 0, 'Verified Skill Badges', 'gold')}
        ${renderStatCard('fa-graduation-cap', `${d.nep_compliant_count || 0}`, 'NEP Compliant Students', 'teal')}
        ${renderStatCard('fa-handshake', collegeMoUPartners.length, 'Active MoU Partners', 'primary')}
      </div>
    </div>
  `;

  // Draw heatmap
  await drawHeatmapBubbles();

  // Draw bar chart
  setTimeout(() => {
    const topSkills = d.top_skills || [];
    if (topSkills.length > 0) {
      drawBarChart('college-skills-canvas', topSkills.map(s => s.name), topSkills.map(s => s.count), 'var(--secondary)');
    }
  }, 100);
}

async function drawHeatmapBubbles() {
  const container = document.getElementById('heatmap-container');
  if (!container) return;
  try {
    const res = await api.getSkillHeatmap();
    if (res?.success) collegeHeatmapData = res.data;
  } catch(e) { collegeHeatmapData = MOCK.heatmap; }

  container.innerHTML = collegeHeatmapData.map(h => {
    const count = h.total || h.count || h.intensity || 0;
    const pctV  = h.pct_verified || 0;
    const sz    = Math.max(13, Math.min(22, Math.round(count * 2) + 12));
    const alpha = Math.max(0.15, Math.min(0.85, count / 10));
    const color = pctV > 70 ? `rgba(0,229,184,${alpha})` : pctV > 30 ? `rgba(124,115,255,${alpha})` : `rgba(255,107,138,${alpha})`;

    return `<span class="heatmap-bubble" style="font-size:${sz}px;background:${color};border-color:${color};" title="${h.skill||h.name}: ${count} students, ${pctV}% verified">
      ${h.skill || h.name} <span class="bubble-count">${count}</span>
    </span>`;
  }).join('');
}

/* ══════════════ TAB 2 — STUDENTS ══════════════ */
let _studentsQuery = '';

async function renderCollegeStudents(container) {
  try {
    const res = await api.getCollegeStudents();
    if (res?.success) collegeStudentsList = res.data;
  } catch(e) { collegeStudentsList = MOCK.collegeStudents; }

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header-row">
        <div class="view-header">
          <h2 class="view-title">Student Skill Passports</h2>
          <p class="view-subtitle">Monitor and audit enrolled students' verified credentials and placement readiness.</p>
        </div>
        <span style="font-size:0.82rem;color:var(--text-muted);align-self:flex-end;">${collegeStudentsList.length} students enrolled</span>
      </div>

      <!-- Search -->
      <div class="filters-card">
        <div class="filter-group fill-width">
          <label>Search</label>
          <div class="search-wrap">
            <i class="fa-solid fa-magnifying-glass search-icon"></i>
            <input type="text" class="form-input" id="student-search" placeholder="Search by name, roll number, or branch…" oninput="handleStudentSearch()" value="${_studentsQuery}" />
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="glass-card" style="overflow:hidden;">
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll No.</th>
                <th>Branch / Sem</th>
                <th>CGPA</th>
                <th>Passport Score</th>
                <th>Internship Status</th>
                <th>Skills</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="students-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  renderStudentsTable();
}

function handleStudentSearch() {
  _studentsQuery = document.getElementById('student-search')?.value || '';
  renderStudentsTable();
}

function renderStudentsTable() {
  const tbody = document.getElementById('students-tbody');
  if (!tbody) return;
  const q = _studentsQuery.toLowerCase();
  const filtered = collegeStudentsList.filter(s =>
    !q || (s.name||'').toLowerCase().includes(q) || (s.roll_no||s.roll||'').toLowerCase().includes(q) || (s.branch||'').toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="padding:36px;color:var(--text-muted);">No students found.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(s => {
    const pct    = s.passport_completeness || s.passport_pct || 0;
    const status = s.internship_status || s.intern_status || 'Not Applied';
    const vSkills = s.verified_skills || 0;
    const tSkills = s.total_skills    || 0;

    return `<tr>
      <td>
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--secondary));display:grid;place-items:center;font-size:0.72rem;font-weight:700;color:#fff;flex-shrink:0;">${(s.name||'S').split(' ').map(n=>n[0]).join('').substring(0,2)}</div>
          <div><div class="td-main">${s.name}</div></div>
        </div>
      </td>
      <td style="font-family:monospace;font-size:0.8rem;">${s.roll_no || s.roll || '—'}</td>
      <td>${s.branch || '—'} · Sem ${s.semester || s.sem || '—'}</td>
      <td><strong style="color:${(s.cgpa||0)>=8?'var(--success)':(s.cgpa||0)>=7?'var(--warning)':'var(--accent)'};">${s.cgpa || '—'}</strong></td>
      <td>
        <div class="progress-label-row mb-1" style="margin-bottom:4px;"><span style="font-size:0.72rem;">${pct}%</span></div>
        <div class="progress-bar-track progress-bar-sm" style="width:120px;"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
      </td>
      <td>${renderStatusChip(status)}</td>
      <td><span style="font-size:0.82rem;"><span style="color:var(--gold);font-weight:700;">${vSkills}</span>/${tSkills} verified</span></td>
      <td><button class="btn-ghost btn-xs" onclick="auditStudentPassport(${s.id||JSON.stringify(s).replace(/"/g,'&quot;')})"><i class="fa-solid fa-passport"></i> Audit</button></td>
    </tr>`;
  }).join('');
}

function auditStudentPassport(idOrData) {
  let student;
  if (typeof idOrData === 'number' || typeof idOrData === 'string') {
    student = collegeStudentsList.find(s => s.id == idOrData);
  } else { student = idOrData; }
  if (!student) return;

  showModal('Passport Audit — ' + student.name, `
    <div>
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;">
        <div style="width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--secondary));display:grid;place-items:center;font-size:1.1rem;font-weight:800;color:#fff;flex-shrink:0;">${(student.name||'S').split(' ').map(n=>n[0]).join('').substring(0,2)}</div>
        <div>
          <div style="font-size:1.1rem;font-weight:700;">${student.name}</div>
          <div style="font-size:0.8rem;color:var(--text-muted);">${student.roll_no||student.roll} &middot; ${student.branch} &middot; Sem ${student.semester||student.sem}</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px;">
        <div class="glass-card-sm" style="padding:12px;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--secondary);">${student.cgpa}</div><div style="font-size:0.7rem;color:var(--text-muted);">CGPA</div></div>
        <div class="glass-card-sm" style="padding:12px;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--primary);">${student.passport_completeness||student.passport_pct||0}%</div><div style="font-size:0.7rem;color:var(--text-muted);">Passport Score</div></div>
        <div class="glass-card-sm" style="padding:12px;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--gold);">${student.verified_skills||0}/${student.total_skills||0}</div><div style="font-size:0.7rem;color:var(--text-muted);">Verified Skills</div></div>
      </div>
      <h4 style="font-size:0.88rem;font-weight:700;margin-bottom:12px;"><i class="fa-solid fa-shield-halved" style="color:var(--gold);margin-right:6px;"></i>Verification Checklist</h4>
      <div class="checklist-list">
        <div class="checklist-item done"><div class="checklist-check"><i class="fa-solid fa-check"></i></div><span class="checklist-label">Academic Records (CGPA match verified)</span></div>
        <div class="checklist-item done"><div class="checklist-check"><i class="fa-solid fa-check"></i></div><span class="checklist-label">AI Skill Test Authenticity (no proxy detected)</span></div>
        <div class="checklist-item ${(student.verified_skills||0)>0?'done':''}"><div class="checklist-check"><i class="fa-solid fa-check"></i></div><span class="checklist-label">At least 1 verified skill badge</span></div>
        <div class="checklist-item ${(student.internship_status||'').toLowerCase()!=='not applied'?'done':''}"><div class="checklist-check"><i class="fa-solid fa-check"></i></div><span class="checklist-label">Internship application filed</span></div>
      </div>
    </div>
  `, [
    { text: '<i class="fa-solid fa-ban"></i> Revoke', class: 'btn-danger', onClick: () => { showToast(`Credentials flagged for ${student.name}.`, 'warning'); closeModal(); } },
    { text: '<i class="fa-solid fa-lock"></i> Approve & Lock', class: 'btn-primary', onClick: () => { showToast(`Passport approved for ${student.name}!`, 'success'); closeModal(); } },
  ]);
}

/* ══════════════ TAB 3 — LOGBOOK REVIEWS ══════════════ */
async function renderCollegeLogbooks(container) {
  try {
    const res = await api.getPendingLogbook();
    if (res?.success) pendingLogbookList = res.data;
  } catch(e) { pendingLogbookList = MOCK.pendingLogbook; }

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header-row">
        <div class="view-header">
          <h2 class="view-title">Logbook Reviews</h2>
          <p class="view-subtitle">Approve or flag student work entries for NEP credit accumulation.</p>
        </div>
        <span style="font-size:0.82rem;color:var(--text-muted);align-self:flex-end;">
          <i class="fa-solid fa-clock" style="color:var(--warning);"></i> ${pendingLogbookList.length} pending review${pendingLogbookList.length!==1?'s':''}
        </span>
      </div>

      <div id="logbook-reviews-container">
        ${pendingLogbookList.length > 0
          ? pendingLogbookList.map(entry => `
              <div class="logbook-review-card glass-card" id="review-${entry.id}">
                <div class="review-header">
                  <div>
                    <h4 style="font-size:0.95rem;font-weight:700;">${entry.student_name || entry.student || 'Student'}</h4>
                    <div style="font-size:0.76rem;color:var(--text-muted);margin-top:3px;">
                      <i class="fa-solid fa-id-card" style="margin-right:4px;color:var(--primary-light);"></i>${entry.roll_no || entry.roll || '—'}
                      &nbsp;&middot;&nbsp;
                      <i class="fa-regular fa-calendar" style="margin-right:4px;color:var(--primary-light);"></i>${entry.date ? new Date(entry.date+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—'}
                    </div>
                  </div>
                  <span class="hours-chip"><i class="fa-regular fa-clock"></i> ${entry.hours_worked || 0} hrs</span>
                </div>
                <h4 style="font-size:0.92rem;font-weight:700;margin:10px 0 6px;">${entry.title}</h4>
                <p style="font-size:0.84rem;color:var(--text-muted);line-height:1.6;">${entry.description}</p>
                <div class="review-actions">
                  <button class="btn-primary btn-sm" onclick="approveLogbookEntry(${entry.id})"><i class="fa-solid fa-check"></i> Approve Entry</button>
                  <button class="btn-ghost btn-sm" style="color:var(--accent);" onclick="rejectLogbookEntry(${entry.id})"><i class="fa-solid fa-xmark"></i> Flag Entry</button>
                </div>
              </div>`)
            .join('')
          : `<div class="empty-state glass-card"><div class="empty-icon"><i class="fa-solid fa-circle-check" style="color:var(--success);"></i></div><div class="empty-title">All caught up!</div><div class="empty-desc">No pending logbook entries to review.</div></div>`}
      </div>
    </div>
  `;
}

async function approveLogbookEntry(id) {
  const card = document.getElementById(`review-${id}`);
  try {
    const res = await api.approveLogbook(id);
    showToast(res?.message || 'Entry approved! ✅', 'success');
  } catch(e) { showToast('Offline: Approved locally.', 'success'); }
  pendingLogbookList = pendingLogbookList.filter(e => e.id !== id);
  if (card) { card.style.opacity = '0'; card.style.transform = 'translateX(20px)'; setTimeout(() => card.remove(), 300); }
  if (collegeDashboardData?.pending_logbook_approvals > 0) collegeDashboardData.pending_logbook_approvals--;
  if (pendingLogbookList.length === 0) setTimeout(() => loadCollegeTab('logbook-approvals'), 350);
}

async function rejectLogbookEntry(id) {
  const card = document.getElementById(`review-${id}`);
  try {
    await api.rejectLogbook(id);
  } catch(e) {}
  showToast('Entry flagged for student revision.', 'warning');
  pendingLogbookList = pendingLogbookList.filter(e => e.id !== id);
  if (card) { card.style.opacity = '0'; card.style.transform = 'translateX(20px)'; setTimeout(() => card.remove(), 300); }
  if (pendingLogbookList.length === 0) setTimeout(() => loadCollegeTab('logbook-approvals'), 350);
}

/* ══════════════ TAB 4 — ANALYTICS ══════════════ */
async function renderCollegeAnalytics(container) {
  let analytics = [];
  let placements = { status_distribution: {}, domain_distribution: {} };
  try {
    const ra = await api.getSkillAnalytics();
    if (ra?.success) analytics = ra.data;
  } catch(e) {
    analytics = [
      { branch: 'Computer Science', student_count: 2, verified_skills: 9, top_skills: [{name:'Python',count:2},{name:'JavaScript',count:1},{name:'ML',count:1}] },
      { branch: 'Electronics & Communication', student_count: 1, verified_skills: 2, top_skills: [{name:'C Programming',count:1},{name:'Arduino',count:1}] },
      { branch: 'Data Science', student_count: 1, verified_skills: 5, top_skills: [{name:'Python',count:1},{name:'SQL',count:1},{name:'Tableau',count:1}] },
      { branch: 'Information Technology', student_count: 1, verified_skills: 2, top_skills: [{name:'JavaScript',count:1},{name:'React.js',count:1}] },
    ];
  }
  try {
    const rp = await api.getPlacementAnalytics();
    if (rp?.success) placements = rp.data;
  } catch(e) {
    placements = {
      status_distribution: { applied:3, shortlisted:2, interview:1, offered:1, completed:1 },
      domain_distribution: { 'Artificial Intelligence':2, 'Data Science':2, 'Web Development':2, 'Internet of Things':1, 'Design':1 },
      total_applications: 8,
    };
  }

  const weakSkills = collegeDashboardData?.weak_skills || ['Docker','Kubernetes','MATLAB','Node.js'];

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header">
        <h2 class="view-title">Batch Analytics & Skill Gaps</h2>
        <p class="view-subtitle">Identify weak areas in student batches and plan targeted interventions.</p>
      </div>

      <!-- Top row -->
      <div class="analytics-flex-grid mb-4">
        <!-- Weak skills -->
        <div class="weak-skills-card glass-card">
          <h3 class="section-title"><i class="fa-solid fa-triangle-exclamation ti" style="color:var(--accent);"></i> Urgent Skill Gaps</h3>
          <p class="section-desc">Skills demanded by industry partners with low student verification rate.</p>
          <div class="weak-skills-list">
            ${weakSkills.map(skill => `
              <div class="weak-skill-item">
                <div>
                  <div class="weak-skill-name"><i class="fa-solid fa-circle-exclamation text-coral"></i> ${skill}</div>
                  <div class="weak-skill-alert">&lt; 30% students verified · Placement gap detected</div>
                </div>
                <button class="btn-primary btn-sm" onclick="planWorkshop('${skill}')"><i class="fa-solid fa-chalkboard-user"></i> Plan</button>
              </div>`).join('')}
          </div>
        </div>

        <!-- Placement status donut -->
        <div class="branch-analytics-card glass-card">
          <h3 class="section-title"><i class="fa-solid fa-chart-pie ti"></i> Placement Status Overview</h3>
          <div style="height:200px;"><canvas id="placement-status-canvas"></canvas></div>
        </div>
      </div>

      <!-- Branch-wise table -->
      <div class="glass-card mb-4" style="padding:22px;">
        <h3 class="section-title"><i class="fa-solid fa-code-branch ti"></i> Branch-wise Skill Distribution</h3>
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead><tr><th>Branch</th><th>Students</th><th>Verified Badges</th><th>Avg per Student</th><th>Top Skills</th></tr></thead>
            <tbody>
              ${analytics.map(row => `
                <tr>
                  <td><strong>${row.branch}</strong></td>
                  <td>${row.student_count}</td>
                  <td><span style="color:var(--gold);font-weight:700;">${row.verified_skills}</span></td>
                  <td>${row.student_count > 0 ? (row.verified_skills / row.student_count).toFixed(1) : 0}</td>
                  <td><div class="skills-wrap">${(row.top_skills || []).slice(0,4).map(s=>`<span class="skill-tag">${s.name} (${s.count})</span>`).join('')}</div></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Domain distribution -->
      <div class="grid-2">
        <div class="glass-card" style="padding:22px;">
          <h3 class="section-title"><i class="fa-solid fa-briefcase ti"></i> Applications by Domain</h3>
          <div style="height:220px;"><canvas id="domain-donut-canvas"></canvas></div>
        </div>
        <div class="glass-card" style="padding:22px;">
          <h3 class="section-title"><i class="fa-solid fa-chart-bar ti"></i> Applications by Status</h3>
          <div style="height:220px;"><canvas id="status-bar-canvas"></canvas></div>
        </div>
      </div>
    </div>
  `;

  setTimeout(() => {
    const pd = placements;

    // Placement status donut
    const statusEntries = Object.entries(pd.status_distribution || {});
    if (statusEntries.length > 0) {
      drawDonutChart('placement-status-canvas', statusEntries.map(([k])=>k), statusEntries.map(([,v])=>v));
    }

    // Domain donut
    const domainEntries = Object.entries(pd.domain_distribution || {}).slice(0,6);
    if (domainEntries.length > 0) {
      drawDonutChart('domain-donut-canvas', domainEntries.map(([k])=>k), domainEntries.map(([,v])=>v), ['#7c73ff','#00e5b8','#ff6b8a','#ffd95a','#c77dff','#38bdf8']);
    }

    // Status bar chart
    if (statusEntries.length > 0) {
      drawBarChart('status-bar-canvas', statusEntries.map(([k])=>k), statusEntries.map(([,v])=>v));
    }
  }, 150);
}

function planWorkshop(skillName) {
  const tomorrow = new Date(Date.now()+86400000).toISOString().split('T')[0];
  showModal(`Plan Skill Intervention: ${skillName}`, `
    <div style="display:flex;flex-direction:column;gap:14px;">
      <p style="font-size:0.88rem;color:var(--text-muted);">Schedule a targeted bootcamp for <strong style="color:var(--text);">${skillName}</strong> to close the placement gap.</p>
      <div class="form-group"><label class="form-label">Workshop Date</label><input type="date" class="form-input" id="ws-date" value="${tomorrow}" /></div>
      <div class="form-group"><label class="form-label">Instructor Type</label>
        <select class="form-input" id="ws-type">
          <option value="partner">MoU Industry Mentor</option>
          <option value="faculty">Internal Faculty Lead</option>
          <option value="external">External Expert</option>
        </select>
      </div>
      <div class="form-group"><label class="form-label">Expected Attendees</label><input type="number" class="form-input" id="ws-attendees" value="30" min="1" /></div>
    </div>
  `, [
    { text: 'Cancel', class: 'btn-ghost', closeAfter: true },
    { text: '<i class="fa-solid fa-calendar-plus"></i> Schedule', class: 'btn-primary', onClick: () => {
      const date = document.getElementById('ws-date')?.value;
      showToast(`Workshop for "${skillName}" scheduled for ${date}! Students notified.`, 'success');
      closeModal();
    }, closeAfter: false },
  ]);
}

/* ══════════════ TAB 5 — MoU PARTNERS ══════════════ */
async function renderCollegeMoUs(container) {
  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header">
        <h2 class="view-title">MoU Partner Registry</h2>
        <p class="view-subtitle">Manage industry partnerships for internship credit linkage and campus placement drives.</p>
      </div>

      <div style="display:grid;grid-template-columns:1fr 360px;gap:24px;" class="mou-grid">
        <!-- Registry table -->
        <div class="glass-card" style="padding:22px;">
          <h3 class="section-title"><i class="fa-solid fa-handshake ti"></i> Active Partnerships (${collegeMoUPartners.length})</h3>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Company</th><th>Domain</th><th>Signed</th><th>Open Slots</th><th>Contact</th></tr></thead>
              <tbody>
                ${collegeMoUPartners.map(m => `
                  <tr>
                    <td><strong>${m.name}</strong></td>
                    <td style="font-size:0.82rem;">${m.industry}</td>
                    <td style="font-size:0.8rem;white-space:nowrap;">${new Date(m.MoUSigned).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</td>
                    <td><span class="badge-status-glow">${m.activeInternships} listings</span></td>
                    <td style="font-size:0.8rem;color:var(--text-muted);">${m.contact || '—'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Add new MoU form -->
        <div class="glass-card" style="padding:22px;">
          <h3 class="section-title"><i class="fa-solid fa-file-signature ti"></i> Sign New MoU</h3>
          <form id="sign-mou-form" onsubmit="handleSignMoU(event)" style="display:flex;flex-direction:column;gap:13px;">
            <div class="form-group"><label class="form-label">Company Name</label><input type="text" class="form-input" id="mou-company" placeholder="e.g. Google India Pvt. Ltd." required /></div>
            <div class="form-group"><label class="form-label">Industry Domain</label><input type="text" class="form-input" id="mou-industry" placeholder="e.g. AI Research, VLSI Design" required /></div>
            <div class="form-group"><label class="form-label">Contact Person</label><input type="text" class="form-input" id="mou-contact" placeholder="e.g. Ramesh Kumar (HR Manager)" /></div>
            <div class="form-group"><label class="form-label">Signing Date</label><input type="date" class="form-input" id="mou-date" value="${new Date().toISOString().split('T')[0]}" required /></div>
            <button type="submit" class="btn-primary btn-full"><i class="fa-solid fa-signature"></i> Establish Alliance</button>
          </form>
        </div>
      </div>
    </div>
  `;
}

function handleSignMoU(e) {
  e.preventDefault();
  const name     = document.getElementById('mou-company')?.value?.trim();
  const industry = document.getElementById('mou-industry')?.value?.trim();
  const contact  = document.getElementById('mou-contact')?.value?.trim();
  const date     = document.getElementById('mou-date')?.value;
  if (!name || !industry) return;
  collegeMoUPartners.push({ name, industry, contact: contact || '—', MoUSigned: date, activeInternships: 0 });
  showToast(`MoU signed with ${name}! 📜`, 'success');
  loadCollegeTab('mous');
}
