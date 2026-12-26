/* Pharmacy Management System — Module 1: Authentication, First-Run Setup & Role Guards */
(function (global) {
  'use strict';

  const PMS = global.PMS = global.PMS || {};
  const U = PMS.utils;
  const UI = PMS.ui;
  const DB = PMS.db;

  const SESSION_KEY = 'pms_active_session_v1';
  let currentUser = null;

  function saveSession(user) {
    currentUser = user;
    try {
      if (user) {
        global.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
      } else {
        global.sessionStorage.removeItem(SESSION_KEY);
      }
    } catch (_) {
      // sessionStorage may be restricted on some file:// policies; in-memory session still works
    }
  }

  function loadSessionUserId() {
    try {
      const raw = global.sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed.userId === 'number' ? parsed.userId : null;
    } catch (_) {
      return null;
    }
  }

  async function restoreSession() {
    const userId = loadSessionUserId();
    if (!userId) return null;
    try {
      const user = await DB.getUserByIdSafe(userId);
      if (user && user.active) {
        currentUser = user;
        return user;
      }
    } catch (_) {}
    saveSession(null);
    return null;
  }

  function getCurrentUser() {
    return currentUser;
  }

  function isAdmin() {
    return Boolean(currentUser && currentUser.role === 'admin');
  }

  function hasRole(allowedRoles) {
    if (!currentUser) return false;
    if (!allowedRoles || allowedRoles.length === 0) return true;
    return allowedRoles.indexOf(currentUser.role) !== -1;
  }

  function requireRole(allowedRoles, actionLabel) {
    if (!currentUser) {
      UI.toast('Please sign in to continue.', 'warning');
      return false;
    }
    if (!hasRole(allowedRoles)) {
      UI.toast('Access denied: Admin permission required' + (actionLabel ? ' for ' + actionLabel : '') + '.', 'danger');
      return false;
    }
    return true;
  }

  async function logout() {
    const user = currentUser;
    if (user) {
      await DB.addAudit('logout', 'Signed out: ' + user.username, user, null);
    }
    saveSession(null);
    UI.toast('You have been signed out.', 'info', 2500);
    if (PMS.app && typeof PMS.app.showAuthFlow === 'function') {
      await PMS.app.showAuthFlow();
    }
  }

  function authAsideHtml(pharmacyName) {
    return (
      '<aside class="auth-aside">' +
        '<div>' +
          '<div class="auth-brand">' +
            '<div class="auth-brand-icon" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>' +
            '</div>' +
            '<div>' +
              '<div class="auth-brand-name">' + U.escapeHtml(pharmacyName || 'PharmacyMS') + '</div>' +
              '<div class="auth-brand-tag">Pharmacy Management System</div>' +
            '</div>' +
          '</div>' +
          '<div class="auth-hero">' +
            '<h2>Fast, accurate &amp; fully offline pharmacy control.</h2>' +
            '<p>Manage medicines, batch expiry, FEFO sales, returns, dues, and reports directly in your browser with integer-paisa BDT (&#2547;) accuracy.</p>' +
          '</div>' +
          '<ul class="auth-features">' +
            '<li>' + U.icon('checkCircle') + '<span>FEFO batch billing &amp; expired-stock protection</span></li>' +
            '<li>' + U.icon('checkCircle') + '<span>Exact paisa arithmetic &amp; printable invoices</span></li>' +
            '<li>' + U.icon('checkCircle') + '<span>Role-based Admin &amp; Salesman accounts</span></li>' +
            '<li>' + U.icon('checkCircle') + '<span>Salted password hashes &amp; JSON backup/restore</span></li>' +
          '</ul>' +
        '</div>' +
        '<div class="auth-offline-pill">' +
          '<span class="status-dot" aria-hidden="true"></span>' +
          '<span>100% Offline &bull; Stored locally in IndexedDB</span>' +
        '</div>' +
      '</aside>'
    );
  }

  function renderFirstRunSetup(container, pharmacyInfo, onSuccess) {
    const defaultPharm = pharmacyInfo && pharmacyInfo.name && pharmacyInfo.name !== 'My Pharmacy' ? pharmacyInfo.name : '';

    container.innerHTML =
      '<div class="auth-shell">' +
        authAsideHtml(defaultPharm || 'PharmacyMS') +
        '<section class="auth-panel">' +
          '<span class="auth-step-badge">' + U.icon('shield') + ' First-Run Setup</span>' +
          '<h1 class="auth-panel-title">Create Admin Account</h1>' +
          '<p class="auth-panel-subtitle">Set up your pharmacy details and the primary administrator login to get started.</p>' +
          '<form id="setup-admin-form" class="auth-form" novalidate>' +
            '<div data-form-alert class="hidden" role="alert"></div>' +
            '<div class="field">' +
              '<label class="field-label" for="setup-pharmacy">Pharmacy Name <span class="req-star">*</span></label>' +
              '<input class="input" id="setup-pharmacy" name="pharmacyName" type="text" placeholder="e.g., CarePlus Pharmacy" value="' + U.escapeHtml(defaultPharm) + '" autocomplete="organization" required>' +
              '<div class="field-error" data-error-for="pharmacyName"></div>' +
            '</div>' +
            '<div class="auth-row-2">' +
              '<div class="field">' +
                '<label class="field-label" for="setup-name">Admin Full Name <span class="req-star">*</span></label>' +
                '<input class="input" id="setup-name" name="displayName" type="text" placeholder="e.g., Dr. Rahim Uddin" autocomplete="name" required>' +
                '<div class="field-error" data-error-for="displayName"></div>' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="setup-phone">Phone (optional)</label>' +
                '<input class="input" id="setup-phone" name="phone" type="tel" placeholder="01XXXXXXXXX" autocomplete="tel">' +
                '<div class="field-error" data-error-for="phone"></div>' +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="setup-username">Username <span class="req-star">*</span></label>' +
              '<input class="input" id="setup-username" name="username" type="text" placeholder="admin" autocomplete="username" autocapitalize="none" spellcheck="false" required>' +
              '<span class="field-hint">3&ndash;32 characters: letters, numbers, dot (.), dash (-), underscore (_).</span>' +
              '<div class="field-error" data-error-for="username"></div>' +
            '</div>' +
            '<div class="auth-row-2">' +
              '<div class="field">' +
                '<label class="field-label" for="setup-password">Password <span class="req-star">*</span></label>' +
                '<div class="input-password-wrap">' +
                  '<input class="input" id="setup-password" name="password" type="password" placeholder="Min. 6 characters" autocomplete="new-password" required>' +
                  '<button type="button" class="password-toggle" data-toggle-password aria-label="Show password">' + U.icon('eye') + '</button>' +
                '</div>' +
                '<div class="field-error" data-error-for="password"></div>' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="setup-confirm">Confirm Password <span class="req-star">*</span></label>' +
                '<div class="input-password-wrap">' +
                  '<input class="input" id="setup-confirm" name="confirmPassword" type="password" placeholder="Repeat password" autocomplete="new-password" required>' +
                  '<button type="button" class="password-toggle" data-toggle-password aria-label="Show password">' + U.icon('eye') + '</button>' +
                '</div>' +
                '<div class="field-error" data-error-for="confirmPassword"></div>' +
              '</div>' +
            '</div>' +
            '<button id="setup-submit-btn" type="submit" class="btn btn-primary btn-lg btn-block mt-2">Create Admin &amp; Open Pharmacy</button>' +
          '</form>' +
          '<div class="auth-footnote">' +
            U.icon('lock') +
            '<span>Your password is protected with a salted PBKDF2-SHA256 hash before being saved locally in IndexedDB. No plaintext password is ever stored.</span>' +
          '</div>' +
        '</section>' +
      '</div>';

    UI.bindPasswordToggles(container);

    const form = container.querySelector('#setup-admin-form');
    const submitBtn = container.querySelector('#setup-submit-btn');
    const firstInput = container.querySelector('#setup-pharmacy');
    if (firstInput) firstInput.focus();

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      UI.clearFormErrors(form);

      const pharmacyName = form.pharmacyName.value.trim();
      const displayName = form.displayName.value.trim();
      const phone = form.phone.value.trim();
      const username = U.normalizeUsername(form.username.value);
      const password = form.password.value;
      const confirmPassword = form.confirmPassword.value;

      let hasError = false;
      if (!pharmacyName) {
        UI.setFieldError(form, 'pharmacyName', 'Pharmacy name is required.');
        hasError = true;
      }
      if (!displayName) {
        UI.setFieldError(form, 'displayName', 'Admin full name is required.');
        hasError = true;
      }
      if (phone && !U.isValidPhone(phone)) {
        UI.setFieldError(form, 'phone', 'Enter a valid phone number.');
        hasError = true;
      }
      if (!U.isValidUsername(username)) {
        UI.setFieldError(form, 'username', 'Use 3-32 letters, numbers, dot, dash, or underscore.');
        hasError = true;
      }
      if (password.length < 6) {
        UI.setFieldError(form, 'password', 'Password must be at least 6 characters.');
        hasError = true;
      }
      if (confirmPassword !== password) {
        UI.setFieldError(form, 'confirmPassword', 'Passwords do not match.');
        hasError = true;
      }

      if (hasError) {
        UI.showFormAlert(form, 'Please fix the highlighted fields above.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Hashing password & creating admin\u2026';

      try {
        const user = await DB.createFirstAdmin({
          pharmacyName: pharmacyName,
          displayName: displayName,
          phone: phone,
          username: username,
          password: password
        });
        saveSession(user);
        UI.toast('Welcome, ' + user.displayName + '! Admin account created.', 'success');
        if (typeof onSuccess === 'function') await onSuccess(user);
      } catch (err) {
        UI.showFormAlert(form, err && err.message ? err.message : 'Failed to create admin account.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Admin & Open Pharmacy';
      }
    });
  }

  function renderLogin(container, pharmacyInfo, onSuccess) {
    const pharmacyName = (pharmacyInfo && pharmacyInfo.name) || 'PharmacyMS';

    container.innerHTML =
      '<div class="auth-shell">' +
        authAsideHtml(pharmacyName) +
        '<section class="auth-panel">' +
          '<span class="auth-step-badge">' + U.icon('lock') + ' Secure Sign In</span>' +
          '<h1 class="auth-panel-title">Welcome back</h1>' +
          '<p class="auth-panel-subtitle">Sign in with your Admin or Salesman account to access ' + U.escapeHtml(pharmacyName) + '.</p>' +
          '<form id="login-form" class="auth-form" novalidate>' +
            '<div data-form-alert class="hidden" role="alert"></div>' +
            '<div class="field">' +
              '<label class="field-label" for="login-username">Username <span class="req-star">*</span></label>' +
              '<input class="input" id="login-username" name="username" type="text" placeholder="Enter your username" autocomplete="username" autocapitalize="none" spellcheck="false" required>' +
              '<div class="field-error" data-error-for="username"></div>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="login-password">Password <span class="req-star">*</span></label>' +
              '<div class="input-password-wrap">' +
                '<input class="input" id="login-password" name="password" type="password" placeholder="Enter your password" autocomplete="current-password" required>' +
                '<button type="button" class="password-toggle" data-toggle-password aria-label="Show password">' + U.icon('eye') + '</button>' +
              '</div>' +
              '<div class="field-error" data-error-for="password"></div>' +
            '</div>' +
            '<button id="login-submit-btn" type="submit" class="btn btn-primary btn-lg btn-block mt-2">Sign In</button>' +
          '</form>' +
          '<div class="auth-footnote">' +
            U.icon('shield') +
            '<span>Accounts are managed locally by an Admin under Settings &rarr; User Management. All data stays strictly on this device.</span>' +
          '</div>' +
        '</section>' +
      '</div>';

    UI.bindPasswordToggles(container);

    const form = container.querySelector('#login-form');
    const submitBtn = container.querySelector('#login-submit-btn');
    const usernameEl = container.querySelector('#login-username');
    if (usernameEl) usernameEl.focus();

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      UI.clearFormErrors(form);

      const username = U.normalizeUsername(form.username.value);
      const password = form.password.value;

      let hasError = false;
      if (!username) {
        UI.setFieldError(form, 'username', 'Please enter your username.');
        hasError = true;
      }
      if (!password) {
        UI.setFieldError(form, 'password', 'Please enter your password.');
        hasError = true;
      }
      if (hasError) return;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Verifying credentials\u2026';

      try {
        const record = await DB.getUserByUsername(username);
        if (!record) {
          UI.showFormAlert(form, 'Invalid username or password.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Sign In';
          return;
        }
        if (record.active === false) {
          UI.showFormAlert(form, 'This account is disabled. Contact an Admin.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Sign In';
          return;
        }

        const ok = await U.verifyPassword(password, record);
        if (!ok) {
          UI.showFormAlert(form, 'Invalid username or password.');
          form.password.value = '';
          form.password.focus();
          submitBtn.disabled = false;
          submitBtn.textContent = 'Sign In';
          return;
        }

        const safeUser = await DB.recordUserLogin(record.id);
        saveSession(safeUser || DB.stripUserSecrets(record));
        UI.toast('Signed in as ' + currentUser.displayName + '.', 'success', 2500);
        if (typeof onSuccess === 'function') await onSuccess(currentUser);
      } catch (err) {
        UI.showFormAlert(form, err && err.message ? err.message : 'Unable to sign in right now.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
      }
    });
  }

  PMS.auth = {
    restoreSession: restoreSession,
    getCurrentUser: getCurrentUser,
    isAdmin: isAdmin,
    hasRole: hasRole,
    requireRole: requireRole,
    logout: logout,
    renderFirstRunSetup: renderFirstRunSetup,
    renderLogin: renderLogin
  };
})(window);
