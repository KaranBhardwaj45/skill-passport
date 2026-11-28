/* ============================================================
   components.js — Reusable UI Components for SkillPassport
   Toast, Modal, Badges, Charts, Progress Rings, Cards
   ============================================================ */

/* ══════════════════════════════════════
   TOAST NOTIFICATIONS
══════════════════════════════════════ */
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
  const icon = icons[type] || icons.info;

  toast.innerHTML = `
    <i class="fa-solid ${icon}" style="font-size:1rem;flex-shrink:0;margin-top:2px;"></i>
    <span class="toast-message">${message}</span>
  `;

  container.appendChild(toast);
  requestAnimationFrame(() => { requestAnimationFrame(() => { toast.classList.add('show'); }); });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4200);
}

/* ══════════════════════════════════════
   LOADING
══════════════════════════════════════ */
function showLoading(container) {
  if (!container) return;
  container.innerHTML = `
    <div class="spinner-container" style="min-height:300px;">
      <div class="spinner"></div>
      <p class="spinner-text">Loading data...</p>
    </div>
  `;
}

/* ══════════════════════════════════════
   GLOBAL MODAL
══════════════════════════════════════ */
function showModal(title, contentHtml, actions = []) {
  const overlay  = document.getElementById('global-modal-overlay');
  const titleEl  = document.getElementById('global-modal-title');
  const bodyEl   = document.getElementById('global-modal-body');
  const footerEl = document.getElementById('global-modal-footer');
  if (!overlay || !titleEl || !bodyEl || !footerEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = contentHtml;
  footerEl.innerHTML = '';

  const btns = actions.length > 0 ? actions : [{ text: 'Close', class: 'btn-ghost', closeAfter: true }];
  btns.forEach(action => {
    const btn = document.createElement('button');
    btn.className = action.class || 'btn-ghost';
    btn.innerHTML = action.text;
    btn.onclick = () => {
      if (action.onClick) action.onClick();
      if (action.closeAfter !== false) closeModal();
    };
    footerEl.appendChild(btn);
  });

  overlay.style.display = 'flex';
  requestAnimationFrame(() => overlay.classList.add('active'));
}

function closeModal() {
  const overlay = document.getElementById('global-modal-overlay');
  if (!overlay) return;
  overlay.classList.remove('active');
  setTimeout(() => { overlay.style.display = 'none'; }, 280);
}

/* Setup modal close listeners */
document.addEventListener('DOMContentLoaded', () => {
  const closeBtn = document.getElementById('close-global-modal');
  if (closeBtn) closeBtn.onclick = closeModal;

  const overlay = document.getElementById('global-modal-overlay');
  if (overlay) {
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
});

/* ══════════════════════════════════════
   SKILL ICON HELPER
══════════════════════════════════════ */
function getSkillIcon(name) {
  if (!name) return 'fa-award';
  const n = name.toLowerCase();
  if (n.includes('python'))                     return 'fa-brands fa-python';
  if (n.includes('javascript') || n === 'js' || n.includes('typescript')) return 'fa-brands fa-js';
  if (n.includes('java') && !n.includes('script')) return 'fa-brands fa-java';
  if (n.includes('react'))                       return 'fa-brands fa-react';
  if (n.includes('node'))                        return 'fa-brands fa-node-js';
  if (n.includes('html') || n.includes('css'))   return 'fa-brands fa-html5';
  if (n.includes('php'))                         return 'fa-brands fa-php';
  if (n.includes('swift') || n.includes('ios'))  return 'fa-brands fa-apple';
  if (n.includes('android') || n.includes('flutter')) return 'fa-brands fa-android';
  if (n.includes('aws') || n.includes('cloud'))  return 'fa-brands fa-aws';
  if (n.includes('docker') || n.includes('kube')) return 'fa-brands fa-docker';
  if (n.includes('git'))                          return 'fa-brands fa-git-alt';
  if (n.includes('ml') || n.includes('machine learning') || n.includes('tensorflow') || n.includes('pytorch') || n.includes('ai')) return 'fa-solid fa-brain';
  if (n.includes('sql') || n.includes('database') || n.includes('postgres') || n.includes('mongo')) return 'fa-solid fa-database';
  if (n.includes('design') || n.includes('figma') || n.includes('ui/ux') || n.includes('ux')) return 'fa-solid fa-palette';
  if (n.includes('tableau') || n.includes('power bi') || n.includes('analytics') || n.includes('data')) return 'fa-solid fa-chart-bar';
  if (n.includes('arduino') || n.includes('iot') || n.includes('embedded') || n.includes('matlab')) return 'fa-solid fa-microchip';
  if (n.includes('r programming') || n.includes('statistics')) return 'fa-solid fa-chart-line';
  if (n.includes('comm') || n.includes('present'))       return 'fa-solid fa-comments';
  if (n.includes('lead') || n.includes('management'))    return 'fa-solid fa-users';
  if (n.includes('problem') || n.includes('critical'))   return 'fa-solid fa-lightbulb';
  if (n.includes('security') || n.includes('cyber'))     return 'fa-solid fa-shield-halved';
  if (n.includes('finance') || n.includes('business'))   return 'fa-solid fa-chart-pie';
  if (n.includes('marketing'))                            return 'fa-solid fa-bullhorn';
  return 'fa-solid fa-code';
}

/* ══════════════════════════════════════
   SKILL BADGE CARD
══════════════════════════════════════ */
function renderSkillBadge(skill) {
  const verified = skill.verified;
  const levelColors = { advanced: 'var(--gold)', intermediate: 'var(--primary-light)', beginner: 'var(--text-muted)' };
  const levelColor = levelColors[skill.level] || 'var(--text-muted)';

  return `
    <div class="skill-badge-card ${verified ? 'badge-verified' : 'badge-pending'} ${verified ? 'badge-pop' : ''}">
      <div class="skill-badge-icon">
        <i class="${getSkillIcon(skill.name)}"></i>
      </div>
      <div class="skill-badge-info">
        <span class="skill-badge-name">${skill.name}</span>
        <span class="skill-badge-status">
          ${verified
            ? `<i class="fa-solid fa-circle-check"></i> Verified · ${skill.verified_by || 'AI Test'}`
            : `<i class="fa-regular fa-clock"></i> Unverified`}
        </span>
      </div>
      ${verified ? `<span class="badge-score" title="Verified by AI Assessment"><i class="fa-solid fa-award" style="font-size:0.7rem;margin-right:3px;"></i>${skill.level || 'intermediate'}</span>` :
        `<button class="btn-primary btn-xs" onclick="startSkillQuiz('${skill.name}')"><i class="fa-solid fa-graduation-cap"></i> Test</button>`}
    </div>
  `;
}

/* ══════════════════════════════════════
   STAT CARD
══════════════════════════════════════ */
function renderStatCard(icon, value, label, color = 'primary', change = null) {
  const changeHtml = change
    ? `<div class="stat-change ${change.dir}"><i class="fa-solid fa-arrow-${change.dir}"></i> ${change.text}</div>`
    : '';
  return `
    <div class="stat-card glass-card-sm animate-fadeInUp">
      <div class="stat-icon-wrap bg-${color}">
        <i class="fa-solid ${icon}"></i>
      </div>
      <div class="stat-content">
        <div class="stat-value">${value}</div>
        <div class="stat-label">${label}</div>
        ${changeHtml}
      </div>
    </div>
  `;
}

/* ══════════════════════════════════════
   PROGRESS RING (SVG)
══════════════════════════════════════ */
function renderProgressRing(percent, size = 100, color = 'var(--primary)') {
  const r = (size - 14) / 2;
  const circ = r * 2 * Math.PI;
  const offset = circ - (Math.min(percent, 100) / 100) * circ;

  return `
    <div class="progress-ring-wrap" style="width:${size}px;height:${size}px;">
      <svg class="progress-ring" width="${size}" height="${size}" aria-label="${percent}% complete">
        <circle class="progress-ring-bg" stroke="rgba(255,255,255,0.06)" stroke-width="7" fill="none"
          r="${r}" cx="${size/2}" cy="${size/2}"/>
        <circle class="progress-ring-circle" stroke="${color}" stroke-width="7" fill="none"
          stroke-linecap="round"
          r="${r}" cx="${size/2}" cy="${size/2}"
          style="stroke-dasharray:${circ} ${circ};stroke-dashoffset:${offset};transition:stroke-dashoffset 1.2s ease;"/>
      </svg>
      <div class="progress-ring-value">${percent}%</div>
    </div>
  `;
}

/* ══════════════════════════════════════
   STATUS CHIP
══════════════════════════════════════ */
function renderStatusChip(status) {
  if (!status) return '';
  const s = status.toLowerCase().trim();
  const icons = {
    applied: 'fa-paper-plane', shortlisted: 'fa-list-check', interview: 'fa-comments',
    offered: 'fa-gift', completed: 'fa-circle-check', rejected: 'fa-circle-xmark',
    pending: 'fa-clock', approved: 'fa-check-circle', active: 'fa-circle-dot', closed: 'fa-circle-minus',
  };
  const icon = icons[s] || 'fa-dot-circle';
  const label = s.charAt(0).toUpperCase() + s.slice(1);
  return `<span class="status-chip status-${s}"><i class="fa-solid ${icon}"></i> ${label}</span>`;
}

/* ══════════════════════════════════════
   INTERNSHIP CARD
══════════════════════════════════════ */
function renderInternshipCard(item, onApplyFn = null, isApplied = false) {
  let skills = [];
  try {
    skills = Array.isArray(item.skills_required) ? item.skills_required : JSON.parse(item.skills_required || '[]');
  } catch { skills = []; }

  const typeIcons = { remote: 'fa-house-laptop', hybrid: 'fa-building-circle-arrow-right', onsite: 'fa-building' };
  const typeIcon = typeIcons[item.type] || 'fa-briefcase';

  const deadlineDate = item.deadline ? new Date(item.deadline) : null;
  const daysLeft = deadlineDate ? Math.ceil((deadlineDate - new Date()) / (1000*60*60*24)) : null;
  const deadlineLabel = daysLeft !== null ? (daysLeft > 0 ? `${daysLeft}d left` : 'Closed') : '';
  const deadlineColor = daysLeft !== null && daysLeft <= 5 ? 'var(--accent)' : 'var(--text-muted)';

  const skillsHtml = skills.slice(0, 4).map(sk => `<span class="internship-skill-tag">${sk}</span>`).join('') +
    (skills.length > 4 ? `<span class="internship-skill-tag">+${skills.length - 4}</span>` : '');

  const actionBtn = isApplied
    ? `<button class="btn-ghost btn-sm" disabled style="opacity:0.6;cursor:not-allowed;"><i class="fa-solid fa-check"></i> Applied</button>`
    : (onApplyFn
      ? `<button class="btn-primary btn-sm" onclick="${onApplyFn}(${item.id})"><i class="fa-solid fa-paper-plane"></i> Apply Now</button>`
      : `<button class="btn-ghost btn-sm"><i class="fa-solid fa-eye"></i> View</button>`);

  return `
    <div class="internship-card animate-fadeInUp">
      <div class="intern-card-header">
        <div class="company-logo-avatar">
          <i class="fa-solid fa-briefcase"></i>
        </div>
        <div class="intern-card-titles">
          <h4 class="internship-title">${item.title}</h4>
          <span class="company-name"><i class="fa-solid fa-building" style="font-size:0.7rem;margin-right:4px;color:var(--primary-light);"></i>${item.company_name}</span>
        </div>
      </div>
      <div class="intern-details">
        <span><i class="fa-solid fa-location-dot"></i> ${item.location}</span>
        <span><i class="fa-solid ${typeIcon}"></i> ${item.type}</span>
        <span><i class="fa-solid fa-clock"></i> ${item.duration_weeks || '?'} weeks</span>
        ${deadlineLabel ? `<span style="color:${deadlineColor};"><i class="fa-regular fa-calendar-xmark"></i> ${deadlineLabel}</span>` : ''}
      </div>
      <p class="intern-desc">${(item.description || '').substring(0, 120)}${item.description && item.description.length > 120 ? '...' : ''}</p>
      <div class="internship-skills">${skillsHtml}</div>
      <div class="intern-card-footer">
        <span class="stipend-badge"><i class="fa-solid fa-wallet" style="font-size:0.8rem;margin-right:4px;"></i>${item.stipend || 'Unpaid'}</span>
        ${actionBtn}
      </div>
    </div>
  `;
}

/* ══════════════════════════════════════
   APPLICATION ROW
══════════════════════════════════════ */
function renderApplicationRow(app) {
  const internship = app.internship || {};
  return `
    <tr class="animate-fadeInUp">
      <td>
        <div class="td-main">${internship.title || 'Internship'}</div>
        <div class="td-sub">${internship.company_name || ''}</div>
      </td>
      <td style="white-space:nowrap;">${app.applied_date ? new Date(app.applied_date).toLocaleDateString('en-IN') : '—'}</td>
      <td>${renderStatusChip(app.status)}</td>
      <td>
        ${app.status === 'offered'
          ? `<button class="btn-secondary btn-xs" onclick="acceptOffer(${app.id})"><i class="fa-solid fa-check-double"></i> Accept</button>`
          : '—'}
      </td>
    </tr>
  `;
}

/* ══════════════════════════════════════
   LOGBOOK ENTRY CARD
══════════════════════════════════════ */
function renderLogbookEntry(entry) {
  const approved = entry.faculty_approved;
  const rejected = entry.approved_by === 'REJECTED';
  let cardClass = 'logbook-pending';
  let statusLabel = `<i class="fa-regular fa-clock"></i> Awaiting faculty sign-off`;
  if (approved) {
    cardClass = 'logbook-approved';
    statusLabel = `<i class="fa-solid fa-circle-check"></i> Approved by ${entry.approved_by || 'Faculty'}`;
  } else if (rejected) {
    cardClass = 'logbook-rejected';
    statusLabel = `<i class="fa-solid fa-circle-xmark"></i> Flagged for revision`;
  }

  return `
    <div class="logbook-card ${cardClass} animate-fadeInUp">
      <div class="logbook-header">
        <span class="logbook-date"><i class="fa-regular fa-calendar"></i> ${entry.date ? new Date(entry.date+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—'}</span>
        <span class="logbook-hours"><i class="fa-regular fa-clock"></i> ${entry.hours_worked || 0} hrs</span>
      </div>
      <h4 class="logbook-title">${entry.title}</h4>
      <p class="logbook-desc">${entry.description}</p>
      <div class="logbook-footer">
        <span class="logbook-status-label">${statusLabel}</span>
      </div>
    </div>
  `;
}

/* ══════════════════════════════════════
   BAR CHART (Canvas)
══════════════════════════════════════ */
function drawBarChart(canvasId, labels, data, color = 'var(--primary)') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  // Use Chart.js if available
  if (typeof Chart !== 'undefined') {
    const existingChart = Chart.getChart(canvasId);
    if (existingChart) existingChart.destroy();

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: labels.map((_, i) => {
            const colors = ['rgba(124,115,255,0.7)','rgba(0,229,184,0.7)','rgba(255,107,138,0.7)','rgba(255,217,90,0.7)','rgba(199,125,255,0.7)','rgba(56,189,248,0.7)','rgba(34,197,94,0.7)','rgba(245,158,11,0.7)'];
            return colors[i % colors.length];
          }),
          borderColor: labels.map((_, i) => {
            const colors = ['rgba(124,115,255,1)','rgba(0,229,184,1)','rgba(255,107,138,1)','rgba(255,217,90,1)','rgba(199,125,255,1)','rgba(56,189,248,1)','rgba(34,197,94,1)','rgba(245,158,11,1)'];
            return colors[i % colors.length];
          }),
          borderWidth: 1, borderRadius: 6, borderSkipped: false,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(11,15,30,0.95)',
            borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
            titleColor: '#e8eaf6', bodyColor: 'rgba(232,234,246,0.7)',
            padding: 10,
          }
        },
        scales: {
          x: {
            ticks: { color: 'rgba(232,234,246,0.5)', font: { family: 'Outfit', size: 11 } },
            grid: { color: 'rgba(255,255,255,0.04)' }
          },
          y: {
            ticks: { color: 'rgba(232,234,246,0.5)', font: { family: 'Outfit', size: 11 } },
            grid: { color: 'rgba(255,255,255,0.04)' },
            beginAtZero: true,
          }
        }
      }
    });
    return;
  }

  // Fallback: manual canvas drawing
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const w = canvas.width, h = canvas.height, pad = 44;
  const maxVal = Math.max(...data, 1);
  const chartW = w - pad * 2, chartH = h - pad * 2;
  const barW = (chartW / data.length) * 0.55;
  const gap  = (chartW / data.length) * 0.45;

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i <= 4; i++) {
    const y = pad + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - pad, y); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '10px Outfit'; ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxVal * (1 - i/4)), pad - 4, y + 4);
  }

  data.forEach((val, i) => {
    const barH = (val / maxVal) * chartH;
    const x = pad + i * (barW + gap) + gap / 2;
    const y = h - pad - barH;
    const grad = ctx.createLinearGradient(x, y, x, h - pad);
    grad.addColorStop(0, 'rgba(124,115,255,0.85)');
    grad.addColorStop(1, 'rgba(124,115,255,0.1)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(x, y, barW, barH, [5,5,0,0]); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '10px Outfit'; ctx.textAlign = 'center';
    let lbl = labels[i] || '';
    if (lbl.length > 9) lbl = lbl.substring(0,8) + '..';
    ctx.fillText(lbl, x + barW/2, h - pad + 14);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Outfit';
    ctx.fillText(val, x + barW/2, y - 5);
  });
}

/* ══════════════════════════════════════
   DONUT CHART (Canvas / Chart.js)
══════════════════════════════════════ */
function drawDonutChart(canvasId, labels, data, colors = ['#7c73ff','#00e5b8','#ff6b8a','#ffd95a','#c77dff']) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  if (typeof Chart !== 'undefined') {
    const existingChart = Chart.getChart(canvasId);
    if (existingChart) existingChart.destroy();

    new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{ data, backgroundColor: colors, borderColor: '#0b0f1e', borderWidth: 3, hoverBorderWidth: 2 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '65%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: 'rgba(232,234,246,0.7)', font: { family: 'Outfit', size: 11 }, padding: 14,
              usePointStyle: true, pointStyleWidth: 8,
            }
          },
          tooltip: {
            backgroundColor: 'rgba(11,15,30,0.95)',
            borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
            titleColor: '#e8eaf6', bodyColor: 'rgba(232,234,246,0.7)', padding: 10,
          }
        }
      }
    });
  }
}

/* ══════════════════════════════════════
   QR CODE MODAL
══════════════════════════════════════ */
function showQRModal(payload) {
  const verifyUrl = payload.verify_url || `https://skillpassport.in/verify/${payload.unique_id || 'SP-00001'}`;
  const qrHtml = `
    <div class="qr-modal-body">
      <div id="qr-canvas-holder" class="qr-canvas-holder"></div>
      <div class="qr-details">
        <h4 class="qr-student-name">${payload.name || 'Student'}</h4>
        <p class="qr-student-details">${payload.college || ''} · ${payload.branch || ''}</p>
        <div class="qr-stats-badges">
          <span class="qr-stat-badge"><i class="fa-solid fa-award"></i> ${payload.verified_count || 0} Verified Skills</span>
          <span class="qr-stat-badge" style="background:var(--gold-glow);color:var(--gold);border-color:rgba(255,217,90,0.3);">
            <i class="fa-solid fa-star"></i> ${payload.passport_score || 0}% Complete
          </span>
        </div>
        <p class="qr-verification-msg"><i class="fa-solid fa-shield-halved"></i> NEP 2020-Compliant · College-Verified</p>
      </div>
      <div class="qr-link-copy">
        <input type="text" class="form-input" id="qr-share-url" value="${verifyUrl}" readonly />
        <button class="btn-primary btn-sm" id="copy-qr-url-btn"><i class="fa-solid fa-copy"></i></button>
      </div>
    </div>
  `;

  showModal('Verified Skill Passport QR Code', qrHtml, [
    { text: '<i class="fa-solid fa-download"></i> Download', class: 'btn-secondary', onClick: () => downloadQR(), closeAfter: false },
    { text: 'Close', class: 'btn-ghost', closeAfter: true }
  ]);

  setTimeout(() => {
    const container = document.getElementById('qr-canvas-holder');
    if (container && typeof QRCode !== 'undefined') {
      new QRCode(container, {
        text: JSON.stringify({
          id: payload.unique_id, name: payload.name, college: payload.college,
          branch: payload.branch, verified_skills: payload.verified_skills || [],
          score: payload.passport_score, issued_at: new Date().toISOString(),
        }),
        width: 180, height: 180,
        colorDark: '#0a0e1a', colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H,
      });
    }

    const copyBtn = document.getElementById('copy-qr-url-btn');
    const inputUrl = document.getElementById('qr-share-url');
    if (copyBtn && inputUrl) {
      copyBtn.onclick = () => {
        navigator.clipboard.writeText(inputUrl.value).then(() => {
          showToast('Passport verification link copied! 🔗', 'success');
        }).catch(() => { inputUrl.select(); document.execCommand('copy'); showToast('Copied!', 'success'); });
      };
    }
  }, 120);
}

function downloadQR() {
  const qrCanvas = document.querySelector('#qr-canvas-holder canvas');
  if (qrCanvas) {
    const link = document.createElement('a');
    link.download = 'skill-passport-qr.png';
    link.href = qrCanvas.toDataURL('image/png');
    link.click();
    showToast('QR code downloaded!', 'success');
  } else {
    showToast('QR not ready yet.', 'warning');
  }
}
