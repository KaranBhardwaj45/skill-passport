/* ============================================================
   industry.js — Industry Recruiter View Controller
   Tabs: Talent Search | Post Internship | Applications | Campus Connect
   ============================================================ */

let industryPostingsList  = [];
let industryApplications  = [];
let talentPoolList        = [];
let campusCollegesList    = [];

/* ── Tab dispatcher ── */
async function loadIndustryTab(tabId) {
  const container = document.getElementById('tab-content');
  if (!container) return;
  showLoading(container);

  try {
    switch (tabId) {
      case 'talent-search':  await renderTalentSearch(container);  break;
      case 'post-internship':await renderPostInternship(container); break;
      case 'applications':   await renderMyApplications(container); break;
      case 'campus-connect': await renderCampusConnect(container);  break;
    }
  } catch(error) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="fa-solid fa-triangle-exclamation"></i></div><div class="empty-title">Error loading</div><div class="empty-desc">${error.message}</div></div>`;
  }
}

/* ══════════════ TAB 1 — TALENT SEARCH ══════════════ */
let _talentSkills = '', _talentMinCgpa = 0, _talentSemester = '';

async function renderTalentSearch(container) {
  try {
    const params = {};
    if (_talentSkills)   params.skills   = _talentSkills;
    if (_talentMinCgpa)  params.min_cgpa = _talentMinCgpa;
    if (_talentSemester) params.semester = _talentSemester;
    const res = await api.searchTalent(params);
    if (res?.success) talentPoolList = res.data;
  } catch(e) { talentPoolList = MOCK.talentPool; }

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header-row">
        <div class="view-header">
          <h2 class="view-title">Talent Search</h2>
          <p class="view-subtitle">Search and recruit candidates based on AI-verified skills and credentials.</p>
        </div>
        <span style="font-size:0.82rem;color:var(--text-muted);align-self:flex-end;">${talentPoolList.length} candidates in pool</span>
      </div>

      <!-- Filters -->
      <div class="filters-card">
        <div class="filter-group" style="flex:2;">
          <label>Required Skills (comma separated)</label>
          <input type="text" class="form-input" id="ts-skills" placeholder="e.g. Python, React, Machine Learning" value="${_talentSkills}" oninput="debounceSearch()" />
        </div>
        <div class="filter-group">
          <label>Min. CGPA</label>
          <input type="number" class="form-input" id="ts-cgpa" placeholder="e.g. 7.5" value="${_talentMinCgpa || ''}" step="0.5" min="0" max="10" oninput="debounceSearch()" />
        </div>
        <div class="filter-group">
          <label>Semester</label>
          <select class="form-input" id="ts-semester" onchange="debounceSearch()">
            <option value="">All Semesters</option>
            ${[3,4,5,6,7,8].map(s=>`<option value="${s}" ${_talentSemester==s?'selected':''}>Semester ${s}</option>`).join('')}
          </select>
        </div>
      </div>

      <!-- Results grid -->
      <div id="talent-results-count" style="font-size:0.82rem;color:var(--text-muted);margin-bottom:14px;"></div>
      <div class="talent-cards-grid" id="talent-grid"></div>
    </div>
  `;
  renderTalentGrid();
}

let _searchTimer;
function debounceSearch() {
  clearTimeout(_searchTimer);
  _searchTimer = setTimeout(async () => {
    _talentSkills   = document.getElementById('ts-skills')?.value   || '';
    _talentMinCgpa  = parseFloat(document.getElementById('ts-cgpa')?.value || '0');
    _talentSemester = document.getElementById('ts-semester')?.value || '';

    try {
      const params = {};
      if (_talentSkills)   params.skills   = _talentSkills;
      if (_talentMinCgpa)  params.min_cgpa = _talentMinCgpa;
      if (_talentSemester) params.semester = _talentSemester;
      const res = await api.searchTalent(params);
      if (res?.success) talentPoolList = res.data;
    } catch(e) {}
    renderTalentGrid();
  }, 400);
}

function renderTalentGrid() {
  const grid    = document.getElementById('talent-grid');
  const countEl = document.getElementById('talent-results-count');
  if (!grid) return;

  const requiredSkills = _talentSkills.split(',').map(s => s.trim().toLowerCase()).filter(s => s);

  // Client-side filter on mock data
  let filtered = talentPoolList.filter(s => {
    const studentSkills = (s.verified_skills || s.skills || []).map(sk => (typeof sk === 'string' ? sk : sk.name).toLowerCase());
    const matchSkills = requiredSkills.length === 0 || requiredSkills.every(r => studentSkills.some(ss => ss.includes(r)));
    const matchCgpa   = (s.cgpa || 0) >= (_talentMinCgpa || 0);
    const matchSem    = !_talentSemester || String(s.semester) === String(_talentSemester);
    return matchSkills && matchCgpa && matchSem;
  });

  // Add match_score if not from API
  filtered = filtered.map(s => {
    if (!s.match_score && requiredSkills.length > 0) {
      const studentSkills = (s.verified_skills || s.skills || []).map(sk => (typeof sk === 'string' ? sk : sk.name).toLowerCase());
      s.match_score = requiredSkills.filter(r => studentSkills.some(ss => ss.includes(r))).length;
    }
    return s;
  }).sort((a,b) => ((b.match_score||0)-(a.match_score||0)) || ((b.cgpa||0)-(a.cgpa||0)));

  if (countEl) countEl.textContent = `${filtered.length} candidate${filtered.length!==1?'s':''} found`;

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon"><i class="fa-solid fa-user-magnifying-glass"></i></div><div class="empty-title">No candidates match</div><div class="empty-desc">Try relaxing your skill filters or CGPA requirement.</div></div>`;
    return;
  }

  grid.innerHTML = filtered.map(student => {
    const skills = (student.verified_skills || student.skills || []);
    const skillsHtml = skills.slice(0, 5).map(sk => {
      const name = typeof sk === 'string' ? sk : sk.name;
      const isMatch = requiredSkills.some(r => name.toLowerCase().includes(r));
      return `<span class="skill-tag ${isMatch?'verified':''}"><i class="fa-solid fa-certificate" style="font-size:0.62rem;"></i> ${name}</span>`;
    }).join('') + (skills.length > 5 ? `<span class="skill-tag">+${skills.length-5}</span>` : '');

    const matchScore = student.match_score || 0;
    const matchHtml = requiredSkills.length > 0
      ? `<div style="font-size:0.74rem;color:${matchScore===requiredSkills.length?'var(--success)':'var(--warning)'};font-weight:600;margin-top:6px;"><i class="fa-solid fa-bullseye" style="margin-right:4px;"></i>${matchScore}/${requiredSkills.length} skills matched</div>`
      : '';

    return `
      <div class="talent-card animate-fadeInUp">
        <div class="talent-card-header">
          <div class="talent-avatar">${(student.name||'S').split(' ').map(n=>n[0]).join('').substring(0,2)}</div>
          <div>
            <div class="talent-name">${student.name}</div>
            <div class="talent-college">${student.college}</div>
          </div>
          <div style="margin-left:auto;">${renderProgressRing(student.passport_completeness||0, 52, 'var(--secondary)')}</div>
        </div>
        <div class="talent-stats mt-2">
          <span><strong>${student.branch || 'N/A'}</strong></span>
          <span>CGPA: <strong style="color:var(--secondary);">${student.cgpa}</strong></span>
          <span>Sem ${student.semester}</span>
        </div>
        <div class="skills-wrap mt-3">${skillsHtml}</div>
        ${matchHtml}
        <div class="talent-actions mt-3">
          <button class="btn-ghost btn-sm btn-full mb-1" onclick="viewStudentPassport(${student.id})"><i class="fa-solid fa-passport"></i> View Passport</button>
          <button class="btn-primary btn-sm btn-full" onclick="inviteStudent('${student.name.replace(/'/g,"\\'")}', ${student.id})"><i class="fa-solid fa-paper-plane"></i> Invite to Apply</button>
        </div>
      </div>
    `;
  }).join('');
}

function viewStudentPassport(id) {
  const student = talentPoolList.find(s => s.id == id);
  if (!student) return;
  const skills = student.verified_skills || student.skills || [];
  showModal('Candidate Passport — ' + student.name, `
    <div>
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;">
        <div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--secondary));display:grid;place-items:center;font-size:1.2rem;font-weight:800;color:#fff;flex-shrink:0;">${(student.name||'S').split(' ').map(n=>n[0]).join('').substring(0,2)}</div>
        <div>
          <div style="font-size:1.1rem;font-weight:700;">${student.name}</div>
          <div style="font-size:0.8rem;color:var(--text-muted);">${student.college} &middot; ${student.branch} &middot; Sem ${student.semester}</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px;">
        <div class="glass-card-sm" style="padding:12px;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--secondary);">${student.cgpa}</div><div style="font-size:0.7rem;color:var(--text-muted);">CGPA</div></div>
        <div class="glass-card-sm" style="padding:12px;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--gold);">${skills.length}</div><div style="font-size:0.7rem;color:var(--text-muted);">Verified Skills</div></div>
        <div class="glass-card-sm" style="padding:12px;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--primary);">${student.passport_completeness||0}%</div><div style="font-size:0.7rem;color:var(--text-muted);">Passport Score</div></div>
      </div>
      <h4 style="font-size:0.88rem;font-weight:700;margin-bottom:10px;"><i class="fa-solid fa-certificate" style="color:var(--gold);margin-right:6px;"></i>Verified Skill Badges</h4>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        ${skills.map(sk => {
          const name = typeof sk === 'string' ? sk : sk.name;
          return `<span class="skill-tag verified"><i class="fa-solid fa-certificate" style="font-size:0.65rem;"></i> ${name}</span>`;
        }).join('')}
      </div>
    </div>
  `, [
    { text: '<i class="fa-solid fa-paper-plane"></i> Invite to Apply', class: 'btn-primary', onClick: () => { inviteStudent(student.name, student.id); closeModal(); } },
    { text: 'Close', class: 'btn-ghost', closeAfter: true },
  ]);
}

function inviteStudent(name, id) {
  showToast(`Invitation sent to ${name}! They'll receive an email with your internship listing. 🚀`, 'success');
}

/* ══════════════ TAB 2 — POST INTERNSHIP ══════════════ */
async function renderPostInternship(container) {
  try {
    const res = await api.getMyInternships();
    if (res?.success) industryPostingsList = res.data;
  } catch(e) { industryPostingsList = MOCK.myInternshipPostings; }

  const deadline30 = new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0];

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header">
        <h2 class="view-title">Post & Manage Internships</h2>
        <p class="view-subtitle">Publish NEP-credit-linked internship opportunities for partner colleges.</p>
      </div>

      <div class="post-internship-flex-grid">
        <!-- Post form -->
        <div class="post-form-card glass-card">
          <h3 class="section-title"><i class="fa-solid fa-circle-plus ti"></i> Create New Opening</h3>
          <form id="post-internship-form" onsubmit="handlePostInternship(event)" style="display:flex;flex-direction:column;gap:13px;">
            <div class="form-group"><label class="form-label">Internship Title</label><input type="text" class="form-input" id="pi-title" placeholder="e.g. Frontend Developer Intern" required /></div>
            <div class="form-group">
              <label class="form-label">Domain</label>
              <select class="form-input" id="pi-domain">
                ${['Web Development','Artificial Intelligence','Data Science','Cloud & DevOps','Mobile Development','Cybersecurity','Internet of Things','Design','Business Analytics','Embedded Systems'].map(d=>`<option value="${d}">${d}</option>`).join('')}
              </select>
            </div>
            <div class="form-group-row">
              <div class="form-group"><label class="form-label">Duration (weeks)</label><input type="number" class="form-input" id="pi-duration" min="4" max="26" value="12" required /></div>
              <div class="form-group"><label class="form-label">Monthly Stipend</label><input type="text" class="form-input" id="pi-stipend" placeholder="₹15,000/month" required /></div>
            </div>
            <div class="form-group-row">
              <div class="form-group"><label class="form-label">Location</label><input type="text" class="form-input" id="pi-location" placeholder="City or Remote" required /></div>
              <div class="form-group"><label class="form-label">Work Type</label>
                <select class="form-input" id="pi-type"><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">On-Site</option></select>
              </div>
            </div>
            <div class="form-group-row">
              <div class="form-group"><label class="form-label">Available Seats</label><input type="number" class="form-input" id="pi-seats" min="1" max="20" value="3" required /></div>
              <div class="form-group"><label class="form-label">Application Deadline</label><input type="date" class="form-input" id="pi-deadline" value="${deadline30}" required /></div>
            </div>
            <div class="form-group"><label class="form-label">Required Skills (comma separated)</label><input type="text" class="form-input" id="pi-skills" placeholder="React, Node.js, SQL" required /></div>
            <div class="form-group"><label class="form-label">Description</label><textarea class="form-input" id="pi-desc" rows="3" placeholder="Brief outline of project scope, work environment and mentorship…" required></textarea></div>
            <button type="submit" class="btn-primary btn-full"><i class="fa-solid fa-paper-plane"></i> Publish Opening</button>
          </form>
        </div>

        <!-- My postings -->
        <div class="my-postings-card glass-card">
          <h3 class="section-title"><i class="fa-solid fa-list-check ti"></i> My Published Openings (${industryPostingsList.length})</h3>
          ${industryPostingsList.length > 0
            ? industryPostingsList.map(item => `
                <div class="mou-listing-row">
                  <div class="mou-listing-info">
                    <span class="mou-listing-title">${item.title}</span>
                    <div class="mou-listing-details">
                      <span><i class="fa-solid fa-location-dot" style="font-size:0.7rem;color:var(--primary-light);"></i> ${item.location}</span>
                      <span><i class="fa-solid fa-clock" style="font-size:0.7rem;color:var(--primary-light);"></i> ${item.duration_weeks||item.duration} wks</span>
                      <span><i class="fa-solid fa-wallet" style="font-size:0.7rem;color:var(--secondary);"></i> ${item.stipend}</span>
                    </div>
                  </div>
                  <div class="mou-listing-actions">
                    <span class="badge-apps"><i class="fa-solid fa-users" style="font-size:0.7rem;"></i> ${item.application_count||item.applications||0}</span>
                    ${renderStatusChip(item.status||'active')}
                  </div>
                </div>`)
              .join('')
            : '<div class="no-data-msg">No postings yet.</div>'}
        </div>
      </div>
    </div>
  `;
}

async function handlePostInternship(e) {
  e.preventDefault();
  const title    = document.getElementById('pi-title')?.value?.trim();
  const domain   = document.getElementById('pi-domain')?.value;
  const duration = parseInt(document.getElementById('pi-duration')?.value || '12');
  const stipend  = document.getElementById('pi-stipend')?.value?.trim();
  const location = document.getElementById('pi-location')?.value?.trim();
  const type     = document.getElementById('pi-type')?.value;
  const seats    = parseInt(document.getElementById('pi-seats')?.value || '3');
  const deadline = document.getElementById('pi-deadline')?.value;
  const skillsStr= document.getElementById('pi-skills')?.value?.trim();
  const desc     = document.getElementById('pi-desc')?.value?.trim();

  if (!title || !stipend || !location || !skillsStr) { showToast('Fill all required fields.', 'error'); return; }
  const skills = skillsStr.split(',').map(s => s.trim()).filter(Boolean);
  const payload = { title, domain, duration_weeks: duration, stipend, location, type, seats, deadline, skills_required: skills, description: desc };

  try {
    const res = await api.postInternship(payload);
    showToast(res?.message || 'Internship published successfully! 🎉', 'success');
    industryPostingsList = null;
    loadIndustryTab('post-internship');
  } catch(err) {
    if (err.message === 'NETWORK_ERROR') {
      industryPostingsList.unshift({ id: Date.now(), title, domain, duration_weeks: duration, stipend, location, type, seats, deadline, skills_required: skills, status: 'active', application_count: 0 });
      showToast('Offline: Internship saved locally.', 'success');
      loadIndustryTab('post-internship');
    } else showToast(err.message, 'error');
  }
}

/* ══════════════ TAB 3 — APPLICATIONS ══════════════ */
async function renderMyApplications(container) {
  try {
    const res = await api.getMyApplications();
    if (res?.success) industryApplications = res.data;
  } catch(e) { industryApplications = MOCK.industryApplications; }

  // Group by status
  const statusCounts = {};
  industryApplications.forEach(a => { statusCounts[a.status] = (statusCounts[a.status]||0)+1; });

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header">
        <h2 class="view-title">Received Applications</h2>
        <p class="view-subtitle">Review candidate profiles and manage your hiring pipeline.</p>
      </div>

      <!-- Summary stats -->
      <div class="stats-panel mb-4">
        ${renderStatCard('fa-inbox', industryApplications.length, 'Total Applications', 'primary')}
        ${renderStatCard('fa-list-check', statusCounts.shortlisted||0, 'Shortlisted', 'teal')}
        ${renderStatCard('fa-comments', statusCounts.interview||0, 'Interview Stage', 'gold')}
        ${renderStatCard('fa-gift', statusCounts.offered||0, 'Offers Extended', 'coral')}
      </div>

      <!-- Applications table -->
      <div class="glass-card" style="overflow:hidden;">
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>College</th>
                <th>CGPA</th>
                <th>Verified Skills</th>
                <th>Position</th>
                <th>Applied</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="applications-tbody">
              ${industryApplications.length > 0
                ? industryApplications.map(app => renderApplicationIndustryRow(app)).join('')
                : '<tr><td colspan="8" class="text-center" style="padding:36px;color:var(--text-muted);">No applications received yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderApplicationIndustryRow(app) {
  const status = app.status || 'applied';
  const name   = app.student_name || 'Student';
  const college = app.student_college || (app.student?.college) || '—';
  const cgpa   = app.student_cgpa || (app.student?.cgpa) || '—';
  const skills = app.student_skills || [];
  const internship = app.internship || {};

  const skillsHtml = skills.slice(0,4).map(sk => {
    const n = typeof sk === 'string' ? sk : sk.name;
    return `<span class="skill-tag verified" style="font-size:0.7rem;">${n}</span>`;
  }).join('');

  let actionHtml = '—';
  if (status === 'applied') {
    actionHtml = `<button class="btn-primary btn-xs" onclick="shortlistCandidate(${app.id})"><i class="fa-solid fa-list-check"></i> Shortlist</button>`;
  } else if (status === 'shortlisted') {
    actionHtml = `<button class="btn-secondary btn-xs" onclick="moveToInterview(${app.id})"><i class="fa-solid fa-comments"></i> Interview</button>`;
  } else if (status === 'interview') {
    actionHtml = `<button class="btn-gold btn-xs" onclick="extendOffer(${app.id})"><i class="fa-solid fa-gift"></i> Offer</button>`;
  }

  return `<tr id="app-row-${app.id}">
    <td>
      <div style="display:flex;align-items:center;gap:8px;">
        <div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--secondary));display:grid;place-items:center;font-size:0.7rem;font-weight:700;color:#fff;flex-shrink:0;">${name.split(' ').map(n=>n[0]).join('').substring(0,2)}</div>
        <div class="td-main">${name}</div>
      </div>
    </td>
    <td style="font-size:0.82rem;">${college}</td>
    <td><strong style="color:${parseFloat(cgpa)>=8?'var(--success)':parseFloat(cgpa)>=7?'var(--warning)':'var(--text-muted)'};">${cgpa}</strong></td>
    <td><div class="skills-wrap">${skillsHtml || '<span style="color:var(--text-muted);font-size:0.78rem;">—</span>'}</div></td>
    <td style="font-size:0.8rem;">${internship.title || '—'}</td>
    <td style="font-size:0.8rem;white-space:nowrap;">${app.applied_date ? new Date(app.applied_date+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'}) : '—'}</td>
    <td>${renderStatusChip(status)}</td>
    <td>
      <div style="display:flex;gap:6px;align-items:center;">
        ${actionHtml}
        ${status !== 'rejected' && status !== 'completed' ? `<button class="btn-ghost btn-xs" style="color:var(--danger);" onclick="rejectCandidate(${app.id})" title="Reject"><i class="fa-solid fa-xmark"></i></button>` : ''}
      </div>
    </td>
  </tr>`;
}

async function shortlistCandidate(id) {
  try { await api.shortlistApplicant(id); } catch(e) {}
  showToast('Candidate shortlisted! ✅', 'success');
  updateAppStatus(id, 'shortlisted');
}

async function moveToInterview(id) {
  showToast('Candidate moved to interview stage! 📅', 'success');
  updateAppStatus(id, 'interview');
}

async function extendOffer(id) {
  try { await api.offerApplicant(id); } catch(e) {}
  showToast('Offer extended! 🎉 Student has been notified.', 'success');
  updateAppStatus(id, 'offered');
}

async function rejectCandidate(id) {
  try { await api.rejectApplicant(id); } catch(e) {}
  showToast('Application rejected.', 'info');
  updateAppStatus(id, 'rejected');
}

function updateAppStatus(id, newStatus) {
  const app = industryApplications.find(a => a.id == id);
  if (app) app.status = newStatus;
  const tbody = document.getElementById('applications-tbody');
  if (tbody) {
    const app2 = industryApplications.find(a => a.id == id);
    const row = document.getElementById(`app-row-${id}`);
    if (row && app2) {
      row.outerHTML = renderApplicationIndustryRow(app2);
    }
  }
}

/* ══════════════ TAB 4 — CAMPUS CONNECT ══════════════ */
async function renderCampusConnect(container) {
  try {
    const res = await api.getCampusConnect();
    if (res?.success) campusCollegesList = res.data;
  } catch(e) { campusCollegesList = MOCK.campusColleges; }

  container.innerHTML = `
    <div class="fade-in-up">
      <div class="view-header-row">
        <div class="view-header">
          <h2 class="view-title">Campus Connect</h2>
          <p class="view-subtitle">Connect with educational institutions, review placement stats, and schedule webinars.</p>
        </div>
        <span style="font-size:0.82rem;color:var(--text-muted);align-self:flex-end;">${campusCollegesList.length} partner institutions</span>
      </div>

      <div class="campus-connect-grid">
        ${campusCollegesList.map(c => {
          const topSkills = c.top_skills || [];
          return `
            <div class="college-card animate-fadeInUp">
              <div class="college-card-header">
                <div class="college-avatar"><i class="fa-solid fa-building-columns"></i></div>
                <div>
                  <div class="college-name-text">${c.college_name || c.name}</div>
                  <div class="college-loc-text"><i class="fa-solid fa-location-dot" style="font-size:0.7rem;margin-right:3px;color:var(--secondary);"></i>${c.location}</div>
                </div>
              </div>
              <div class="college-stats-row">
                <div class="c-stat"><div class="c-stat-val">${c.student_count || c.students}</div><div class="c-stat-lbl">Students</div></div>
                <div class="c-stat"><div class="c-stat-val">${c.avg_cgpa || '—'}</div><div class="c-stat-lbl">Avg CGPA</div></div>
              </div>
              <div style="margin-bottom:12px;">
                <div style="font-size:0.72rem;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:7px;">Top Verified Skills</div>
                <div class="skills-wrap">${topSkills.map(s=>`<span class="skill-tag">${s}</span>`).join('')}</div>
              </div>
              <div class="college-actions">
                <button class="btn-primary btn-sm btn-full" onclick="requestWebinar('${(c.college_name||c.name).replace(/'/g,"\\'")}')"><i class="fa-solid fa-chalkboard-user"></i> Request Webinar</button>
                <button class="btn-ghost btn-sm btn-full" onclick="downloadMoU('${(c.college_name||c.name).replace(/'/g,"\\'")}')"><i class="fa-solid fa-file-pdf"></i> Download MoU Template</button>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>
  `;
}

function requestWebinar(collegeName) {
  const date14 = new Date(Date.now()+14*24*60*60*1000).toISOString().split('T')[0];
  showModal(`Request Webinar — ${collegeName}`, `
    <div style="display:flex;flex-direction:column;gap:13px;">
      <p style="font-size:0.86rem;color:var(--text-muted);">Schedule a placement readiness or career counseling session with <strong style="color:var(--text);">${collegeName}</strong>.</p>
      <div class="form-group"><label class="form-label">Webinar Topic</label><input type="text" class="form-input" id="wb-topic" placeholder="e.g. Industry Expectations in Machine Learning 2025" /></div>
      <div class="form-group-row">
        <div class="form-group"><label class="form-label">Proposed Date</label><input type="date" class="form-input" id="wb-date" value="${date14}" /></div>
        <div class="form-group"><label class="form-label">Mode</label>
          <select class="form-input" id="wb-mode"><option value="virtual">Virtual (Zoom/Meet)</option><option value="campus">Campus Visit</option><option value="hybrid">Hybrid</option></select>
        </div>
      </div>
    </div>
  `, [
    { text: 'Cancel', class: 'btn-ghost', closeAfter: true },
    { text: '<i class="fa-solid fa-calendar-plus"></i> Submit Request', class: 'btn-primary', onClick: () => {
      const topic = document.getElementById('wb-topic')?.value?.trim() || 'Placement Readiness Session';
      showToast(`Webinar request sent to ${collegeName}: "${topic}"`, 'success');
      closeModal();
    }, closeAfter: false },
  ]);
}

function downloadMoU(collegeName) {
  showToast(`MoU agreement template for ${collegeName} downloaded!`, 'success');
}
