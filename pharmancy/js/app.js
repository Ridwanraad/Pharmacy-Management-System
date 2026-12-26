/* Pharmacy Management System — App Bootstrap, Router & Responsive Shell */
(function (global) {
  'use strict';

  const PMS = global.PMS = global.PMS || {};
  const U = PMS.utils;
  const UI = PMS.ui;
  const DB = PMS.db;
  const Auth = PMS.auth;

  const NAV_ITEMS = [
    { group: 'Overview', id: 'dashboard', label: 'Dashboard', icon: 'dashboard', roles: ['admin', 'salesman'], subtitle: 'Daily snapshot, stock value & alerts' },
    { group: 'Operations', id: 'pos', label: 'POS / Sales', icon: 'pos', roles: ['admin', 'salesman'], subtitle: 'FEFO checkout & printable invoice' },
    { group: 'Operations', id: 'medicines', label: 'Medicines', icon: 'medicines', roles: ['admin', 'salesman'], subtitle: 'Catalog, generic names & reorder levels' },
    { group: 'Operations', id: 'purchases', label: 'Purchase / Stock', icon: 'purchases', roles: ['admin'], subtitle: 'Supplier entries, batches & expiry' },
    { group: 'Operations', id: 'returns', label: 'Returns', icon: 'returns', roles: ['admin', 'salesman'], subtitle: 'Sales & purchase returns' },
    { group: 'Records', id: 'customers', label: 'Customers', icon: 'customers', roles: ['admin', 'salesman'], subtitle: 'Customer profiles, dues & payments' },
    { group: 'Records', id: 'suppliers', label: 'Suppliers', icon: 'suppliers', roles: ['admin'], subtitle: 'Supplier profiles, payables & history' },
    { group: 'Records', id: 'reports', label: 'Reports', icon: 'reports', roles: ['admin', 'salesman'], subtitle: 'Sales, profit, stock, expiry & due CSV exports' },
    { group: 'System', id: 'settings', label: 'Settings', icon: 'settings', roles: ['admin'], subtitle: 'Pharmacy info, users & JSON backups' }
  ];

  PMS.modules = PMS.modules || {};

  let currentView = 'dashboard';
  let backupBannerDismissed = false;
  let pharmacyInfo = null;

  function getEls() {
    return {
      bootScreen: document.getElementById('boot-screen'),
      authScreen: document.getElementById('auth-screen'),
      appShell: document.getElementById('app-shell'),
      sidebar: document.getElementById('sidebar'),
      sidebarBackdrop: document.getElementById('sidebar-backdrop'),
      sidebarNav: document.getElementById('sidebar-nav'),
      sidebarToggleBtn: document.getElementById('sidebar-toggle-btn'),
      sidebarCloseBtn: document.getElementById('sidebar-close-btn'),
      sidebarPharmacyName: document.getElementById('sidebar-pharmacy-name'),
      sidebarUserAvatar: document.getElementById('sidebar-user-avatar'),
      sidebarUserName: document.getElementById('sidebar-user-name'),
      sidebarUserRole: document.getElementById('sidebar-user-role'),
      logoutBtn: document.getElementById('logout-btn'),
      topbarTitle: document.getElementById('topbar-title'),
      topbarSubtitle: document.getElementById('topbar-subtitle'),
      topbarDate: document.getElementById('topbar-date'),
      topbarPosBtn: document.getElementById('topbar-pos-btn'),
      backupBanner: document.getElementById('backup-banner'),
      viewRoot: document.getElementById('view-root')
    };
  }

  function closeMobileSidebar() {
    const els = getEls();
    els.sidebar.classList.remove('is-open');
    els.sidebarBackdrop.classList.add('hidden');
    els.sidebarToggleBtn.setAttribute('aria-expanded', 'false');
  }

  function openMobileSidebar() {
    const els = getEls();
    els.sidebar.classList.add('is-open');
    els.sidebarBackdrop.classList.remove('hidden');
    els.sidebarToggleBtn.setAttribute('aria-expanded', 'true');
  }

  function getAllowedNavItems() {
    return NAV_ITEMS.filter(function (item) {
      return Auth.hasRole(item.roles);
    });
  }

  function isModuleImplemented(id) {
    return Boolean(PMS.modules[id] && typeof PMS.modules[id].render === 'function');
  }

  async function refreshBackupBanner() {
    const els = getEls();
    const user = Auth.getCurrentUser();
    if (!user || user.role !== 'admin' || backupBannerDismissed) {
      els.backupBanner.classList.add('hidden');
      return false;
    }

    try {
      const info = await DB.getPharmacyInfo();
      const backupMeta = await DB.getMeta('backup_status');
      const businessCount = await DB.getBusinessRecordCount();
      if (businessCount === 0) {
        els.backupBanner.classList.add('hidden');
        return false;
      }

      const reminderDays = Number(info.backupReminderDays) > 0 ? Number(info.backupReminderDays) : 7;
      const lastBackupAt = backupMeta ? backupMeta.lastBackupAt : null;
      let due = false;
      let message = '';

      if (!lastBackupAt) {
        due = true;
        message = 'Reminder: You have not exported a JSON backup yet.';
      } else {
        const lastDate = U.toLocalISODate(new Date(lastBackupAt));
        const ageDays = U.daysBetweenISO(lastDate, U.todayISO());
        if (ageDays >= reminderDays) {
          due = true;
          message = 'Reminder: Your last backup was ' + ageDays + ' day' + (ageDays === 1 ? '' : 's') + ' ago.';
        }
      }

      if (!due) {
        els.backupBanner.classList.add('hidden');
        return false;
      }

      els.backupBanner.innerHTML =
        '<div class="backup-banner-msg">' + U.icon('warning') + '<span>' + U.escapeHtml(message) + '</span></div>' +
        '<div class="backup-banner-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" id="banner-backup-btn">Go to Backups</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="banner-dismiss-btn">Dismiss</button>' +
        '</div>';
      els.backupBanner.classList.remove('hidden');

      els.backupBanner.querySelector('#banner-backup-btn').addEventListener('click', function () {
        navigate('settings');
      });
      els.backupBanner.querySelector('#banner-dismiss-btn').addEventListener('click', function () {
        backupBannerDismissed = true;
        els.backupBanner.classList.add('hidden');
      });
      return true;
    } catch (_) {
      els.backupBanner.classList.add('hidden');
      return false;
    }
  }

  function renderSidebar(backupDue) {
    const els = getEls();
    const allowed = getAllowedNavItems();
    const groups = [];
    const byGroup = {};

    allowed.forEach(function (item) {
      if (!byGroup[item.group]) {
        byGroup[item.group] = [];
        groups.push(item.group);
      }
      byGroup[item.group].push(item);
    });

    let html = '';
    groups.forEach(function (groupName) {
      html += '<div class="nav-group">';
      html += '<div class="nav-group-label">' + U.escapeHtml(groupName) + '</div>';
      byGroup[groupName].forEach(function (item) {
        const activeClass = item.id === currentView ? ' active' : '';
        const dot = (item.id === 'settings' && backupDue) ? '<span class="nav-dot" title="Backup due"></span>' : '';
        const pill = (!isModuleImplemented(item.id) && item.id !== 'dashboard') ? '<span class="nav-pill">Soon</span>' : '';
        html +=
          '<button type="button" class="nav-item' + activeClass + '" data-nav="' + U.escapeHtml(item.id) + '">' +
            U.icon(item.icon) +
            '<span class="nav-item-label">' + U.escapeHtml(item.label) + '</span>' +
            dot + pill +
          '</button>';
      });
      html += '</div>';
    });

    els.sidebarNav.innerHTML = html;
    els.sidebarNav.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigate(btn.getAttribute('data-nav'));
        closeMobileSidebar();
      });
    });
  }

  async function refreshHeaderChrome() {
    const els = getEls();
    pharmacyInfo = await DB.getPharmacyInfo();
    const user = Auth.getCurrentUser();
    els.sidebarPharmacyName.textContent = pharmacyInfo.name || 'PharmacyMS';
    if (user) {
      const initial = (user.displayName || user.username || 'U').charAt(0).toUpperCase();
      els.sidebarUserAvatar.textContent = initial;
      els.sidebarUserName.textContent = user.displayName || user.username;
      els.sidebarUserRole.textContent = user.role === 'admin' ? 'Admin' : 'Salesman';
      els.sidebarUserRole.className = 'role-badge ' + (user.role === 'admin' ? 'role-admin' : 'role-salesman');
    }
    els.topbarDate.textContent = U.formatDisplayDate(U.todayISO());
  }

  async function renderModulePlaceholder(container, item) {
    const user = Auth.getCurrentUser();
    const userCount = await DB.countUsers();
    const pharm = await DB.getPharmacyInfo();

    if (item.id === 'dashboard') {
      const allUsers = user.role === 'admin' ? await DB.getAll('users') : [];
      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">Welcome, ' + U.escapeHtml(user.displayName) + '</h2>' +
            '<p class="page-desc">Module 1 (Foundation, IndexedDB Schema &amp; Authentication) is ready and verified.</p>' +
          '</div>' +
          '<div class="page-actions">' +
            '<span class="badge badge-primary">' + U.escapeHtml(user.role === 'admin' ? 'Admin Role' : 'Salesman Role') + '</span>' +
            '<span class="badge badge-success">Offline IndexedDB Active</span>' +
          '</div>' +
        '</div>' +
        '<div class="kpi-grid">' +
          '<div class="kpi-card">' +
            '<div class="kpi-label">Pharmacy</div>' +
            '<div class="kpi-value" style="font-size:19px;">' + U.escapeHtml(pharm.name) + '</div>' +
            '<div class="kpi-meta">Currency: BDT (&#2547;) &bull; Integer Paisa</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-label">Database</div>' +
            '<div class="kpi-value" style="font-size:19px;">' + U.escapeHtml(DB.DB_NAME) + '</div>' +
            '<div class="kpi-meta">Schema v' + DB.DB_VERSION + ' &bull; ' + DB.ALL_STORES.length + ' object stores</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-label">Registered Accounts</div>' +
            '<div class="kpi-value">' + userCount + '</div>' +
            '<div class="kpi-meta">' + (user.role === 'admin' ? allUsers.filter(function (u) { return u.active !== false; }).length + ' active' : 'Role-based access enabled') + '</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-label">Password Protection</div>' +
            '<div class="kpi-value" style="font-size:18px;">PBKDF2-SHA256</div>' +
            '<div class="kpi-meta">Salted hash (never plaintext)</div>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h3 class="card-title">Foundation &amp; Module 1 Status</h3>' +
              '<p class="card-subtitle">Module 2 (Dashboard KPIs, Alerts &amp; Sample Data) will replace this screen after your approval.</p>' +
            '</div>' +
          '</div>' +
          '<div class="card-body">' +
            '<ul class="status-checklist">' +
              '<li>' + U.icon('checkCircle') + '<span>Classic scripts only (runs directly via <code>file://</code> with zero CDN or backend)</span></li>' +
              '<li>' + U.icon('checkCircle') + '<span>Separate <code>js/db.js</code> layer initialized with all 12 IndexedDB stores &amp; indexes</span></li>' +
              '<li>' + U.icon('checkCircle') + '<span>First-run Admin setup &amp; salted password verification working</span></li>' +
              '<li>' + U.icon('checkCircle') + '<span>Role-based sidebar navigation active (' + getAllowedNavItems().length + ' modules visible to ' + U.escapeHtml(user.role) + ')</span></li>' +
              '<li>' + U.icon('checkCircle') + '<span>Built-in default Walk-in Customer ensured for POS checkout</span></li>' +
            '</ul>' +
          '</div>' +
        '</div>';
      return;
    }

    container.innerHTML =
      '<div class="card">' +
        '<div class="empty-state">' +
          '<div class="empty-state-icon">' + U.icon(item.icon) + '</div>' +
          '<h3>' + U.escapeHtml(item.label) + '</h3>' +
          '<p>This module is scheduled next in the step-by-step build plan and will be implemented and browser-tested individually.</p>' +
          '<button type="button" class="btn btn-secondary btn-sm mt-2" id="back-to-dashboard-btn">Back to Dashboard</button>' +
        '</div>' +
      '</div>';

    container.querySelector('#back-to-dashboard-btn').addEventListener('click', function () {
      navigate('dashboard');
    });
  }

  async function navigate(viewId) {
    const allowed = getAllowedNavItems();
    const target = allowed.find(function (item) { return item.id === viewId; });
    if (!target) {
      if (viewId !== 'dashboard') {
        UI.toast('You do not have permission to open that module.', 'warning');
      }
      if (allowed.length > 0 && viewId !== allowed[0].id) {
        return navigate(allowed[0].id);
      }
      return;
    }

    currentView = target.id;
    const els = getEls();
    els.topbarTitle.textContent = target.label;
    els.topbarSubtitle.textContent = target.subtitle;

    const backupDue = await refreshBackupBanner();
    renderSidebar(backupDue);

    els.viewRoot.innerHTML = '';
    try {
      if (isModuleImplemented(target.id)) {
        await PMS.modules[target.id].render(els.viewRoot, { navigate: navigate, refreshChrome: refreshHeaderChrome });
      } else {
        await renderModulePlaceholder(els.viewRoot, target);
      }
    } catch (err) {
      console.error('Failed to render view:', target.id, err);
      els.viewRoot.innerHTML =
        '<div class="alert alert-danger">' +
          U.icon('alertCircle') +
          '<div><strong>Failed to load ' + U.escapeHtml(target.label) + '.</strong> ' + U.escapeHtml(err && err.message ? err.message : 'Unexpected error.') + '</div>' +
        '</div>';
    }
  }

  async function enterApp() {
    const els = getEls();
    els.bootScreen.classList.add('hidden');
    els.authScreen.classList.add('hidden');
    els.authScreen.innerHTML = '';
    els.appShell.classList.remove('hidden');
    backupBannerDismissed = false;
    await refreshHeaderChrome();
    await navigate('dashboard');
  }

  async function showAuthFlow() {
    const els = getEls();
    els.bootScreen.classList.add('hidden');
    els.appShell.classList.add('hidden');
    els.authScreen.classList.remove('hidden');

    const userCount = await DB.countUsers();
    const info = await DB.getPharmacyInfo();

    if (userCount === 0) {
      Auth.renderFirstRunSetup(els.authScreen, info, async function () {
        await enterApp();
      });
    } else {
      Auth.renderLogin(els.authScreen, info, async function () {
        await enterApp();
      });
    }
  }

  function bindShellEvents() {
    const els = getEls();
    els.sidebarToggleBtn.addEventListener('click', openMobileSidebar);
    els.sidebarCloseBtn.addEventListener('click', closeMobileSidebar);
    els.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    els.logoutBtn.addEventListener('click', async function () {
      const ok = await UI.confirmDialog({
        title: 'Sign Out',
        message: 'Are you sure you want to sign out of PharmacyMS?',
        confirmText: 'Sign Out'
      });
      if (ok) {
        await Auth.logout();
      }
    });

    els.topbarPosBtn.addEventListener('click', function () {
      navigate('pos');
    });
  }

  function showFatalBootError(err) {
    const boot = document.getElementById('boot-screen');
    if (!boot) return;
    boot.innerHTML =
      '<div class="boot-card" style="max-width:460px;text-align:center;">' +
        '<div class="alert alert-danger" style="text-align:left;">' +
          U.icon('alertCircle') +
          '<div><strong>Database failed to initialize.</strong><br>' + U.escapeHtml(err && err.message ? err.message : String(err)) + '</div>' +
        '</div>' +
        '<p class="text-muted mt-2" style="font-size:12.5px;">Make sure browser storage / IndexedDB is enabled (not disabled by strict privacy mode) and reload the page.</p>' +
        '<button type="button" class="btn btn-primary btn-sm mt-3" onclick="location.reload()">Retry</button>' +
      '</div>';
  }

  async function boot() {
    bindShellEvents();
    try {
      await DB.init();
      const restored = await Auth.restoreSession();
      if (restored) {
        await enterApp();
      } else {
        await showAuthFlow();
      }
    } catch (err) {
      console.error('Boot error:', err);
      showFatalBootError(err);
    }
  }

  PMS.app = {
    navigate: navigate,
    showAuthFlow: showAuthFlow,
    enterApp: enterApp,
    refreshHeaderChrome: refreshHeaderChrome,
    refreshBackupBanner: refreshBackupBanner
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
