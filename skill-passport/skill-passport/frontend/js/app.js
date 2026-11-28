/* ============================================================
   app.js — Core SPA Router, Auth Flow & State Coordinator
   ============================================================ */

// ── Global State ──
let currentUser = null;
let currentRole = null;
let activeTab   = null;

// ── Tab config per role ──
const ROLE_TABS = {
  student: [
    { id: 'passport',    label: 'My Passport',   icon: 'fa-passport' },
    { id: 'internships', label: 'Internships',    icon: 'fa-briefcase' },
    { id: 'logbook',     label: 'My Logbook',     icon: 'fa-book' },
    { id: 'skills',      label: 'Skill Hub',      icon: 'fa-graduation-cap' },
    { id: 'credits',     label: 'Credits & NEP',  icon: 'fa-chart-pie' },
  ],
  college: [
    { id: 'dashboard',         label: 'Dashboard',       icon: 'fa-chart-line' },
    { id: 'students',          label: 'Students',         icon: 'fa-user-graduate' },
    { id: 'logbook-approvals', label: 'Logbook Reviews',  icon: 'fa-circle-check' },
    { id: 'analytics',         label: 'Analytics',        icon: 'fa-chart-bar' },
    { id: 'mous',              label: 'MoU Partners',     icon: 'fa-handshake' },
  ],
  industry: [
    { id: 'talent-search',  label: 'Talent Search',   icon: 'fa-user-magnifying-glass' },
    { id: 'post-internship',label: 'Post Internship', icon: 'fa-circle-plus' },
    { id: 'applications',   label: 'Applications',    icon: 'fa-inbox' },
    { id: 'campus-connect', label: 'Campus Connect',  icon: 'fa-building-columns' },
  ],
};

/* ─────────────────────────────────────────────────────────────
   SHOW / HIDE helpers — use only inline style, no CSS classes
───────────────────────────────────────────────────────────── */
function show(id, displayType) {
  const el = document.getElementById(id);
  if (el) el.style.display = displayType || 'block';
}
function hide(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

/* ─────────────────────────────────────────────────────────────
   INIT
───────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  checkApiStatus();

  const token = localStorage.getItem('sp_token');
  const user  = api.getStoredUser();

  if (token && user && user.role) {
    // Already logged in — restore session
    currentUser = user;
    currentRole = user.role;
    showApp();
  } else {
    // Not logged in — show auth screen
    showAuthScreen();
  }
});

/* ─────────────────────────────────────────────────────────────
   API STATUS DOT
───────────────────────────────────────────────────────────── */
async function checkApiStatus() {
  const dot = document.getElementById('api-status-dot');
  if (!dot) return;
  try {
    await api.healthCheck();
    dot.className = 'api-status-dot online';
    dot.title = 'Backend: Online ✅';
  } catch {
    dot.className = 'api-status-dot offline';
    dot.title = 'Backend: Offline — Demo mode active';
  }
}

/* ─────────────────────────────────────────────────────────────
   SHOW AUTH SCREEN
───────────────────────────────────────────────────────────── */
function showAuthScreen() {
  show('auth-screen', 'flex');
  hide('app-content');
  hide('user-pill');
  hide('logout-btn');
  hide('mobile-user-info');

  const navTabs = document.getElementById('navbar-tabs');
  if (navTabs) navTabs.innerHTML = '';

  const mobileTabs = document.getElementById('mobile-tabs-container');
  if (mobileTabs) mobileTabs.innerHTML = '';
}

/* ─────────────────────────────────────────────────────────────
   SHOW APP (after successful login)
───────────────────────────────────────────────────────────── */
function showApp() {
  hide('auth-screen');
  show('app-content', 'block');

  // Navbar user pill
  show('user-pill', 'flex');
  show('logout-btn', 'inline-flex');

  const displayName = currentUser.name || currentUser.email || 'User';
  const initials = displayName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  setText('user-avatar-sm', initials);
  setText('user-name-sm', displayName.split(' ')[0]);

  const badgeEl = document.getElementById('role-badge-nav');
  if (badgeEl) {
    badgeEl.textContent = currentRole.toUpperCase();
    badgeEl.className = `role-badge ${currentRole}`;
  }

  // Mobile drawer user info
  show('mobile-user-info', 'block');
  setText('mobile-avatar', initials);
  setText('mobile-name', displayName);
  setText('mobile-email', currentUser.email || '');

  // Build nav tabs and load first tab
  buildNavTabs();
  const firstTab = ROLE_TABS[currentRole]?.[0]?.id;
  if (firstTab) switchTab(firstTab);
}

/* ─────────────────────────────────────────────────────────────
   BUILD NAV TABS
───────────────────────────────────────────────────────────── */
function buildNavTabs() {
  const tabs = ROLE_TABS[currentRole];
  if (!tabs) return;

  const desktop = document.getElementById('navbar-tabs');
  if (desktop) {
    desktop.innerHTML = tabs.map(t => `
      <button class="nav-tab" id="tab-btn-${t.id}" onclick="switchTab('${t.id}')">
        <i class="fa-solid ${t.icon}"></i> <span>${t.label}</span>
      </button>`).join('');
  }

  const mobile = document.getElementById('mobile-tabs-container');
  if (mobile) {
    mobile.innerHTML = tabs.map(t => `
      <button class="mobile-drawer-item" id="mob-tab-${t.id}" onclick="switchTab('${t.id}');closeMobileDrawer();">
        <i class="fa-solid ${t.icon}"></i> ${t.label}
      </button>`).join('');
  }
}

/* ─────────────────────────────────────────────────────────────
   SWITCH TAB
───────────────────────────────────────────────────────────── */
function switchTab(tabId) {
  activeTab = tabId;

  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.mobile-drawer-item').forEach(t => t.classList.remove('active'));

  const d = document.getElementById(`tab-btn-${tabId}`);
  const m = document.getElementById(`mob-tab-${tabId}`);
  if (d) d.classList.add('active');
  if (m) m.classList.add('active');

  if      (currentRole === 'student')  loadStudentTab(tabId);
  else if (currentRole === 'college')  loadCollegeTab(tabId);
  else if (currentRole === 'industry') loadIndustryTab(tabId);
}

/* ─────────────────────────────────────────────────────────────
   MOBILE DRAWER
───────────────────────────────────────────────────────────── */
function closeMobileDrawer() {
  const drawer  = document.getElementById('mobile-drawer');
  const overlay = document.getElementById('drawer-overlay');
  if (drawer)  drawer.classList.remove('active');
  if (overlay) overlay.classList.remove('active');
}

/* ─────────────────────────────────────────────────────────────
   LOGOUT
───────────────────────────────────────────────────────────── */
function doLogout() {
  api.clearToken();
  currentUser = null;
  currentRole = null;
  activeTab   = null;

  // Reset all module-level caches
  if (typeof studentPassportData !== 'undefined') {
    studentPassportData = null;
    studentSkillsList   = [];
    studentApplications = [];
    studentLogbook      = { entries: [], total_hours: 0, required_hours: 200 };
    studentCredits      = {};
    allInternshipsList  = [];
  }
  if (typeof collegeDashboardData !== 'undefined') {
    collegeDashboardData = null;
    collegeStudentsList  = [];
    pendingLogbookList   = [];
  }
  if (typeof industryPostingsList !== 'undefined') {
    industryPostingsList = [];
    industryApplications = [];
    talentPoolList       = [];
  }

  showToast('Signed out successfully.', 'info');
  showAuthScreen();
}

/* ─────────────────────────────────────────────────────────────
   REGISTER — DYNAMIC FIELDS
───────────────────────────────────────────────────────────── */
function renderRegisterDynamicFields() {
  const container = document.getElementById('reg-dynamic-fields');
  if (!container) return;
  const role = document.querySelector('input[name="reg-role"]:checked')?.value || 'student';

  if (role === 'student') {
    container.innerHTML = `
      <div class="form-group">
        <label class="form-label"><i class="fa-solid fa-user"></i> Full Name</label>
        <input type="text" class="form-input" id="reg-name" placeholder="Your full name" required />
      </div>
      <div class="form-group-row">
        <div class="form-group">
          <label class="form-label">College</label>
          <input type="text" class="form-input" id="reg-college" placeholder="IIT Delhi" />
        </div>
        <div class="form-group">
          <label class="form-label">Branch</label>
          <input type="text" class="form-input" id="reg-branch" placeholder="CSE" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Roll Number</label>
        <input type="text" class="form-input" id="reg-roll" placeholder="CS23B005" />
      </div>`;
  } else if (role === 'college') {
    container.innerHTML = `
      <div class="form-group">
        <label class="form-label">Institution Name</label>
        <input type="text" class="form-input" id="reg-college-name" placeholder="IIT Delhi" required />
      </div>
      <div class="form-group">
        <label class="form-label">City / Location</label>
        <input type="text" class="form-input" id="reg-college-loc" placeholder="New Delhi" />
      </div>`;
  } else if (role === 'industry') {
    container.innerHTML = `
      <div class="form-group">
        <label class="form-label">Company Name</label>
        <input type="text" class="form-input" id="reg-company" placeholder="TechCorp India Pvt. Ltd." required />
      </div>
      <div class="form-group">
        <label class="form-label">Headquarters</label>
        <input type="text" class="form-input" id="reg-company-loc" placeholder="Mumbai" />
      </div>`;
  }
}

/* ─────────────────────────────────────────────────────────────
   FORGOT PASSWORD MODAL
───────────────────────────────────────────────────────────── */
function openForgotPasswordModal() {
  // Pre-fill with whatever email is already typed in login form
  const emailInForm = document.getElementById('login-email')?.value?.trim() || '';

  showModal('Reset Password', `
    <div style="display:flex;flex-direction:column;gap:14px;">
      <p style="font-size:0.88rem;color:var(--text-muted);line-height:1.6;">
        Enter your registered email and a new password to reset your account access.
      </p>
      <div class="form-group">
        <label class="form-label"><i class="fa-solid fa-envelope"></i> Registered Email</label>
        <input type="email" class="form-input" id="fp-email"
          value="${emailInForm}" placeholder="k4karan2468@gmail.com" autocomplete="email" />
      </div>
      <div class="form-group">
        <label class="form-label"><i class="fa-solid fa-lock"></i> New Password</label>
        <div class="input-password-wrap">
          <input type="password" class="form-input" id="fp-new-pass"
            placeholder="Min. 6 characters" autocomplete="new-password" />
          <button type="button" class="toggle-pass-btn" data-target="fp-new-pass">
            <i class="fa-regular fa-eye"></i>
          </button>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label"><i class="fa-solid fa-lock-open"></i> Confirm New Password</label>
        <input type="password" class="form-input" id="fp-confirm-pass"
          placeholder="Repeat password" autocomplete="new-password" />
      </div>
    </div>
  `, [
    { text: 'Cancel', class: 'btn-ghost', closeAfter: true },
    {
      text: '<i class="fa-solid fa-key"></i> Reset Password',
      class: 'btn-primary',
      closeAfter: false,
      onClick: submitPasswordReset,
    },
  ]);

  // Attach toggle handler for the new password field inside the modal
  setTimeout(() => {
    const btn = document.querySelector('.toggle-pass-btn[data-target="fp-new-pass"]');
    if (btn) {
      btn.addEventListener('click', () => {
        const inp = document.getElementById('fp-new-pass');
        if (!inp) return;
        const hidden = inp.type === 'password';
        inp.type = hidden ? 'text' : 'password';
        btn.innerHTML = hidden
          ? '<i class="fa-regular fa-eye-slash"></i>'
          : '<i class="fa-regular fa-eye"></i>';
      });
    }
  }, 50);
}

async function submitPasswordReset() {
  const email   = document.getElementById('fp-email')?.value?.trim();
  const newPass = document.getElementById('fp-new-pass')?.value;
  const confirm = document.getElementById('fp-confirm-pass')?.value;

  if (!email)   { showToast('Please enter your email.', 'error');    return; }
  if (!newPass) { showToast('Please enter a new password.', 'error'); return; }
  if (newPass.length < 6) { showToast('Password must be at least 6 characters.', 'error'); return; }
  if (newPass !== confirm) { showToast('Passwords do not match.', 'error'); return; }

  // Disable the button
  const btn = document.querySelector('#global-modal-footer .btn-primary');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Resetting...'; }

  try {
    const res = await api.resetPassword(email, newPass);
    if (res && res.success) {
      showToast('Password reset successful! You can now sign in.', 'success');
      closeModal();
      // Pre-fill login form with email
      const loginEmailEl = document.getElementById('login-email');
      if (loginEmailEl) loginEmailEl.value = email;
      const loginPassEl = document.getElementById('login-password');
      if (loginPassEl) { loginPassEl.value = ''; loginPassEl.focus(); }
    } else {
      showToast(res?.message || 'Reset failed.', 'error');
    }
  } catch (err) {
    if (err.message === 'NETWORK_ERROR') {
      showToast('Backend is offline. Start: python backend/run.py', 'error');
    } else {
      showToast(err.message || 'Reset failed.', 'error');
    }
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-key"></i> Reset Password'; }
  }
}

/* ─────────────────────────────────────────────────────────────
   DEMO / OFFLINE LOGIN
───────────────────────────────────────────────────────────── */
function demoLogin(email, password) {
  let user = null;
  const e = email.toLowerCase();

  if (e.includes('student'))  user = { ...MOCK.student };
  else if (e.includes('college'))  user = { ...MOCK.college };
  else if (e.includes('industry')) user = { ...MOCK.industry };
  else {
    showToast('Unknown demo account. Try student1@demo.com / demo123', 'error');
    return;
  }

  api.setToken('mock_offline_token_jwt');
  api.storeUser(user);
  currentUser = user;
  currentRole = user.role;
  showToast(`Demo: Logged in as ${user.name} (${user.role})`, 'success');
  showApp();
}

/* ─────────────────────────────────────────────────────────────
   ALL EVENT LISTENERS
───────────────────────────────────────────────────────────── */
function setupEventListeners() {

  /* ── Auth tab toggle (Sign In / Register) ── */
  document.querySelectorAll('.auth-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.getAttribute('data-tab');
      const loginForm = document.getElementById('login-form');
      const regForm   = document.getElementById('register-form');
      if (loginForm) loginForm.style.display = (tab === 'login') ? 'flex' : 'none';
      if (regForm)   regForm.style.display   = (tab === 'register') ? 'flex' : 'none';
      if (tab === 'register') renderRegisterDynamicFields();
    });
  });

  /* ── Role selector in register ── */
  document.querySelectorAll('.role-option').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.role-option').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      const radio = opt.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
      renderRegisterDynamicFields();
    });
  });

  /* ── Password show/hide toggles ── */
  document.querySelectorAll('.toggle-pass-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.target);
      if (!inp) return;
      const isHidden = inp.type === 'password';
      inp.type = isHidden ? 'text' : 'password';
      btn.innerHTML = isHidden
        ? '<i class="fa-regular fa-eye-slash"></i>'
        : '<i class="fa-regular fa-eye"></i>';
    });
  });

  /* ── LOGIN FORM SUBMIT ── */
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email    = (document.getElementById('login-email')?.value || '').trim();
      const password = document.getElementById('login-password')?.value || '';
      const submitBtn = document.getElementById('login-submit-btn');

      if (!email || !password) {
        showToast('Please enter email and password.', 'error');
        return;
      }

      // Disable button while loading
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';
      }

      try {
        const res = await api.login(email, password);

        if (res && res.success) {
          // Store token and user
          api.setToken(res.data.token);

          // Build user object with name from profile
          const userObj = {
            ...res.data.user,
            name: res.data.profile?.name
                  || res.data.profile?.college_name
                  || res.data.profile?.company_name
                  || res.data.user.email,
          };
          api.storeUser(userObj);
          currentUser = userObj;
          currentRole = res.data.user.role;

          showToast(`Welcome back, ${userObj.name.split(' ')[0]}! 👋`, 'success');
          showApp();
        } else {
          showToast(res?.message || 'Login failed. Please try again.', 'error');
        }

      } catch (err) {
        if (err.message === 'NETWORK_ERROR') {
          // Backend is not running — try demo fallback
          const demoEmails = [
            'student1@demo.com','student2@demo.com','student3@demo.com',
            'student4@demo.com','student5@demo.com',
            'college@demo.com',
            'industry@demo.com','industry2@demo.com','industry3@demo.com',
          ];
          if (demoEmails.includes(email.toLowerCase()) && password === 'demo123') {
            showToast('Backend offline — loading demo mode...', 'info');
            demoLogin(email, password);
          } else {
            showToast(
              'Cannot reach backend server.\n' +
              'Run: cd backend && python run.py\n' +
              'Or click ⚡ Demo button to try demo accounts.',
              'error'
            );
          }
        } else {
          showToast(err.message || 'Login failed. Please check credentials.', 'error');
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<i class="fa-solid fa-arrow-right-to-bracket"></i> Sign In';
        }
      }
    });
  }

  /* ── REGISTER FORM SUBMIT ── */
  const regForm = document.getElementById('register-form');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email    = (document.getElementById('reg-email')?.value || '').trim();
      const password = document.getElementById('reg-password')?.value || '';
      const role     = document.querySelector('input[name="reg-role"]:checked')?.value || 'student';
      const submitBtn = document.getElementById('reg-submit-btn');

      if (!email) { showToast('Email is required.', 'error'); return; }
      if (password.length < 6) { showToast('Password must be at least 6 characters.', 'error'); return; }

      const data = { email, password, role };

      if (role === 'student') {
        data.name    = document.getElementById('reg-name')?.value?.trim() || '';
        data.college = document.getElementById('reg-college')?.value?.trim() || '';
        data.branch  = document.getElementById('reg-branch')?.value?.trim() || '';
        data.roll_no = document.getElementById('reg-roll')?.value?.trim() || '';
        if (!data.name) { showToast('Full name is required.', 'error'); return; }
      } else if (role === 'college') {
        data.college_name = document.getElementById('reg-college-name')?.value?.trim() || '';
        data.location     = document.getElementById('reg-college-loc')?.value?.trim() || '';
        if (!data.college_name) { showToast('Institution name is required.', 'error'); return; }
      } else if (role === 'industry') {
        data.company_name = document.getElementById('reg-company')?.value?.trim() || '';
        data.location     = document.getElementById('reg-company-loc')?.value?.trim() || '';
        if (!data.company_name) { showToast('Company name is required.', 'error'); return; }
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating...';
      }

      try {
        const res = await api.register(data);
        if (res && res.success) {
          showToast('Account created! Please sign in.', 'success');
          // Switch to login tab and pre-fill email
          document.querySelector('.auth-tab[data-tab="login"]')?.click();
          const emailInput = document.getElementById('login-email');
          if (emailInput) emailInput.value = email;
        } else {
          showToast(res?.message || 'Registration failed.', 'error');
        }
      } catch (err) {
        if (err.message === 'NETWORK_ERROR') {
          showToast('Backend is offline. Start it with: python backend/run.py', 'error');
        } else {
          showToast(err.message || 'Registration failed.', 'error');
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<i class="fa-solid fa-user-plus"></i> Create Account';
        }
      }
    });
  }

  /* ── LOGOUT buttons ── */
  document.getElementById('logout-btn')?.addEventListener('click', doLogout);
  document.getElementById('mobile-logout-btn')?.addEventListener('click', () => {
    closeMobileDrawer();
    doLogout();
  });

  /* ── DEMO FAB toggle ── */
  const fabBtn  = document.getElementById('demo-fab-toggle');
  const fabMenu = document.getElementById('demo-fab-menu');
  if (fabBtn && fabMenu) {
    fabBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = fabMenu.style.display === 'flex';
      fabMenu.style.display = isOpen ? 'none' : 'flex';
    });
    // Close when clicking elsewhere
    document.addEventListener('click', () => {
      if (fabMenu) fabMenu.style.display = 'none';
    });
    fabMenu.addEventListener('click', e => e.stopPropagation());
  }

  /* ── DEMO quick-login buttons ── */
  document.querySelectorAll('.demo-role-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const email = btn.dataset.email;
      const pass  = btn.dataset.pass;
      if (fabMenu) fabMenu.style.display = 'none';

      // Try real login first, fall back to demo mode
      api.login(email, pass)
        .then(res => {
          if (res && res.success) {
            api.setToken(res.data.token);
            const userObj = {
              ...res.data.user,
              name: res.data.profile?.name
                    || res.data.profile?.college_name
                    || res.data.profile?.company_name
                    || res.data.user.email,
            };
            api.storeUser(userObj);
            currentUser = userObj;
            currentRole = res.data.user.role;
            showToast(`Logged in as ${userObj.name.split(' ')[0]} 👋`, 'success');
            showApp();
          }
        })
        .catch(() => {
          // Backend offline — use demo mock data
          demoLogin(email, pass);
        });
    });
  });

  /* ── MOBILE HAMBURGER ── */
  const hamb    = document.getElementById('hamburger-btn');
  const drawer  = document.getElementById('mobile-drawer');
  const overlay = document.getElementById('drawer-overlay');
  const closeD  = document.getElementById('close-drawer');

  const toggleDrawer = () => {
    if (!drawer || !overlay) return;
    const open = drawer.classList.toggle('active');
    overlay.classList.toggle('active', open);
    if (hamb) hamb.setAttribute('aria-expanded', String(open));
  };

  if (hamb)    hamb.addEventListener('click', toggleDrawer);
  if (overlay) overlay.addEventListener('click', toggleDrawer);
  if (closeD)  closeD.addEventListener('click', toggleDrawer);
}
