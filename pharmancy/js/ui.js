/* Pharmacy Management System — Shared UI Helpers (Toasts, Confirm, Modals, Errors) */
(function (global) {
  'use strict';

  const PMS = global.PMS = global.PMS || {};
  const U = PMS.utils;

  function toast(message, type, durationMs) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const kind = type || 'info';
    const el = document.createElement('div');
    el.className = 'toast toast-' + kind;
    el.setAttribute('role', kind === 'danger' ? 'alert' : 'status');
    el.innerHTML =
      '<div class="toast-msg">' + U.escapeHtml(message) + '</div>' +
      '<button type="button" class="toast-close" aria-label="Dismiss">&times;</button>';

    function remove() {
      if (el.parentNode) el.parentNode.removeChild(el);
    }

    el.querySelector('.toast-close').addEventListener('click', remove);
    root.appendChild(el);
    setTimeout(remove, durationMs || (kind === 'danger' ? 5000 : 3500));
  }

  function showModal(options) {
    const opts = options || {};
    const root = document.getElementById('modal-root');
    const sizeClass = opts.size ? ' modal-' + opts.size : '';
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const modal = document.createElement('div');
    modal.className = 'modal' + sizeClass;

    modal.innerHTML =
      '<div class="modal-header">' +
        '<h2 class="modal-title">' + U.escapeHtml(opts.title || '') + '</h2>' +
        (opts.hideClose ? '' : '<button type="button" class="icon-btn modal-close-btn" aria-label="Close dialog">' + U.icon('close') + '</button>') +
      '</div>' +
      '<div class="modal-body"></div>' +
      (opts.footerHtml !== undefined ? '<div class="modal-footer">' + opts.footerHtml + '</div>' : '');

    const bodyEl = modal.querySelector('.modal-body');
    if (typeof opts.bodyHtml === 'string') {
      bodyEl.innerHTML = opts.bodyHtml;
    } else if (opts.bodyNode) {
      bodyEl.appendChild(opts.bodyNode);
    }

    backdrop.appendChild(modal);
    root.appendChild(backdrop);

    const prevFocus = document.activeElement;
    let closed = false;

    function onKeyDown(e) {
      if (e.key === 'Escape' && !opts.disableEscape) {
        close();
      }
    }

    function close() {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKeyDown);
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        try { prevFocus.focus(); } catch (_) {}
      }
      if (typeof opts.onClose === 'function') opts.onClose();
    }

    const closeBtn = modal.querySelector('.modal-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', close);

    if (!opts.disableBackdropClose) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) close();
      });
    }

    document.addEventListener('keydown', onKeyDown);

    // Focus first interactive element inside modal
    setTimeout(function () {
      const target = modal.querySelector('[data-autofocus], input:not([type="hidden"]), select, textarea, button.btn-primary');
      if (target && typeof target.focus === 'function') target.focus();
    }, 10);

    return { backdrop: backdrop, modal: modal, body: bodyEl, close: close };
  }

  function confirmDialog(options) {
    const opts = options || {};
    return new Promise(function (resolve) {
      let decided = false;
      const btnClass = opts.danger ? 'btn-danger' : 'btn-primary';
      const footer =
        '<button type="button" class="btn btn-secondary" data-action="cancel">' + U.escapeHtml(opts.cancelText || 'Cancel') + '</button>' +
        '<button type="button" class="btn ' + btnClass + '" data-action="confirm">' + U.escapeHtml(opts.confirmText || 'Confirm') + '</button>';

      const handle = showModal({
        title: opts.title || 'Please confirm',
        size: 'sm',
        bodyHtml: '<p class="text-secondary">' + U.escapeHtml(opts.message || 'Are you sure?') + '</p>',
        footerHtml: footer,
        onClose: function () {
          if (!decided) {
            decided = true;
            resolve(false);
          }
        }
      });

      handle.modal.querySelector('[data-action="cancel"]').addEventListener('click', function () {
        decided = true;
        handle.close();
        resolve(false);
      });

      handle.modal.querySelector('[data-action="confirm"]').addEventListener('click', function () {
        decided = true;
        handle.close();
        resolve(true);
      });
    });
  }

  function clearFormErrors(formEl) {
    if (!formEl) return;
    formEl.querySelectorAll('.is-invalid').forEach(function (el) {
      el.classList.remove('is-invalid');
    });
    formEl.querySelectorAll('[data-error-for]').forEach(function (el) {
      el.textContent = '';
    });
    const summary = formEl.querySelector('[data-form-alert]');
    if (summary) {
      summary.classList.add('hidden');
      summary.innerHTML = '';
    }
  }

  function setFieldError(formEl, fieldName, message) {
    if (!formEl) return;
    const input = formEl.querySelector('[name="' + fieldName + '"]');
    if (input) input.classList.add('is-invalid');
    const errEl = formEl.querySelector('[data-error-for="' + fieldName + '"]');
    if (errEl) errEl.textContent = message;
  }

  function showFormAlert(formEl, message, type) {
    if (!formEl) return;
    const box = formEl.querySelector('[data-form-alert]');
    if (!box) return;
    const kind = type || 'danger';
    const iconName = kind === 'danger' ? 'alertCircle' : (kind === 'warning' ? 'warning' : 'checkCircle');
    box.className = 'alert alert-' + kind;
    box.innerHTML = U.icon(iconName) + '<div>' + U.escapeHtml(message) + '</div>';
  }

  function bindPasswordToggles(container) {
    if (!container) return;
    container.querySelectorAll('[data-toggle-password]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const input = btn.parentNode.querySelector('input');
        if (!input) return;
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        btn.innerHTML = showing ? U.icon('eye') : U.icon('eyeOff');
        btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      });
    });
  }

  PMS.ui = {
    toast: toast,
    showModal: showModal,
    confirmDialog: confirmDialog,
    clearFormErrors: clearFormErrors,
    setFieldError: setFieldError,
    showFormAlert: showFormAlert,
    bindPasswordToggles: bindPasswordToggles
  };
})(window);
