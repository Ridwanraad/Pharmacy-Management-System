/* Pharmacy Management System — IndexedDB Data Layer (PharmacyMS_DB v1) */
(function (global) {
  'use strict';

  const PMS = global.PMS = global.PMS || {};
  const U = PMS.utils;

  const DB_NAME = 'PharmacyMS_DB';
  const DB_VERSION = 1;
  const ALL_STORES = [
    'meta', 'counters', 'users', 'medicines', 'customers', 'suppliers',
    'purchases', 'batches', 'sales', 'returns', 'payments', 'auditLogs'
  ];

  const DEFAULT_PHARMACY_INFO = {
    name: 'My Pharmacy',
    tagline: 'Quality Medicines & Trusted Care',
    address: '',
    phone: '',
    email: '',
    licenseNo: '',
    invoiceFooter: 'Thank you for choosing us. Get well soon!',
    expiryWarningDays: 30,
    backupReminderDays: 7,
    receiptPaper: 'a4'
  };

  let dbPromise = null;

  function reqToPromise(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error('IndexedDB request failed')); };
    });
  }

  function txComplete(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () { resolve(); };
      tx.onabort = function () { reject(tx.error || new Error('Transaction aborted')); };
      tx.onerror = function () { reject(tx.error || new Error('Transaction error')); };
    });
  }

  function open() {
    if (dbPromise) return dbPromise;
    if (!global.indexedDB) {
      return Promise.reject(new Error('IndexedDB is not supported in this browser.'));
    }

    dbPromise = new Promise(function (resolve, reject) {
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = function (event) {
        const db = event.target.result;

        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }

        if (!db.objectStoreNames.contains('counters')) {
          db.createObjectStore('counters', { keyPath: 'name' });
        }

        if (!db.objectStoreNames.contains('users')) {
          const users = db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
          users.createIndex('by_username', 'username', { unique: true });
          users.createIndex('by_role', 'role', { unique: false });
        }

        if (!db.objectStoreNames.contains('medicines')) {
          const med = db.createObjectStore('medicines', { keyPath: 'id', autoIncrement: true });
          med.createIndex('by_name', 'name', { unique: false });
          med.createIndex('by_generic', 'genericName', { unique: false });
          med.createIndex('by_company', 'company', { unique: false });
          med.createIndex('by_category', 'category', { unique: false });
          med.createIndex('by_rack', 'rack', { unique: false });
          med.createIndex('by_barcode', 'barcode', { unique: false });
          med.createIndex('by_isSample', 'isSample', { unique: false });
        }

        if (!db.objectStoreNames.contains('customers')) {
          const cust = db.createObjectStore('customers', { keyPath: 'id', autoIncrement: true });
          cust.createIndex('by_name', 'name', { unique: false });
          cust.createIndex('by_phone', 'phone', { unique: false });
          cust.createIndex('by_isSample', 'isSample', { unique: false });
        }

        if (!db.objectStoreNames.contains('suppliers')) {
          const sup = db.createObjectStore('suppliers', { keyPath: 'id', autoIncrement: true });
          sup.createIndex('by_name', 'name', { unique: false });
          sup.createIndex('by_phone', 'phone', { unique: false });
          sup.createIndex('by_isSample', 'isSample', { unique: false });
        }

        if (!db.objectStoreNames.contains('purchases')) {
          const pur = db.createObjectStore('purchases', { keyPath: 'id', autoIncrement: true });
          pur.createIndex('by_invoiceNo', 'invoiceNo', { unique: true });
          pur.createIndex('by_supplierId', 'supplierId', { unique: false });
          pur.createIndex('by_date', 'purchaseDate', { unique: false });
          pur.createIndex('by_isSample', 'isSample', { unique: false });
        }

        if (!db.objectStoreNames.contains('batches')) {
          const bat = db.createObjectStore('batches', { keyPath: 'id', autoIncrement: true });
          bat.createIndex('by_medicineId', 'medicineId', { unique: false });
          bat.createIndex('by_supplierId', 'supplierId', { unique: false });
          bat.createIndex('by_purchaseId', 'purchaseId', { unique: false });
          bat.createIndex('by_expiryDate', 'expiryDate', { unique: false });
          bat.createIndex('by_batchNo', 'batchNo', { unique: false });
          bat.createIndex('by_medicine_expiry', ['medicineId', 'expiryDate'], { unique: false });
          bat.createIndex('by_isSample', 'isSample', { unique: false });
        }

        if (!db.objectStoreNames.contains('sales')) {
          const sal = db.createObjectStore('sales', { keyPath: 'id', autoIncrement: true });
          sal.createIndex('by_invoiceNo', 'invoiceNo', { unique: true });
          sal.createIndex('by_customerId', 'customerId', { unique: false });
          sal.createIndex('by_date', 'saleDate', { unique: false });
          sal.createIndex('by_createdBy', 'createdByUserId', { unique: false });
          sal.createIndex('by_isSample', 'isSample', { unique: false });
        }

        if (!db.objectStoreNames.contains('returns')) {
          const ret = db.createObjectStore('returns', { keyPath: 'id', autoIncrement: true });
          ret.createIndex('by_returnNo', 'returnNo', { unique: true });
          ret.createIndex('by_type', 'type', { unique: false });
          ret.createIndex('by_refId', 'refId', { unique: false });
          ret.createIndex('by_date', 'returnDate', { unique: false });
          ret.createIndex('by_contactId', 'contactId', { unique: false });
          ret.createIndex('by_isSample', 'isSample', { unique: false });
        }

        if (!db.objectStoreNames.contains('payments')) {
          const pay = db.createObjectStore('payments', { keyPath: 'id', autoIncrement: true });
          pay.createIndex('by_paymentNo', 'paymentNo', { unique: true });
          pay.createIndex('by_contact', ['contactType', 'contactId'], { unique: false });
          pay.createIndex('by_date', 'paymentDate', { unique: false });
          pay.createIndex('by_refId', 'refId', { unique: false });
          pay.createIndex('by_isSample', 'isSample', { unique: false });
        }

        if (!db.objectStoreNames.contains('auditLogs')) {
          const aud = db.createObjectStore('auditLogs', { keyPath: 'id', autoIncrement: true });
          aud.createIndex('by_date', 'date', { unique: false });
          aud.createIndex('by_action', 'action', { unique: false });
          aud.createIndex('by_userId', 'userId', { unique: false });
        }
      };

      req.onsuccess = function () {
        const db = req.result;
        db.onversionchange = function () {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      req.onerror = function () {
        dbPromise = null;
        reject(req.error || new Error('Failed to open IndexedDB. Check browser storage permissions.'));
      };

      req.onblocked = function () {
        reject(new Error('Database upgrade blocked. Please close other open tabs of PharmacyMS and reload.'));
      };
    });

    return dbPromise;
  }

  async function init() {
    const db = await open();
    const tx = db.transaction(['meta', 'customers'], 'readwrite');
    const metaStore = tx.objectStore('meta');
    const custStore = tx.objectStore('customers');
    const now = new Date().toISOString();

    const schemaRec = await reqToPromise(metaStore.get('schema_info'));
    if (!schemaRec) {
      metaStore.put({ key: 'schema_info', version: DB_VERSION, createdAt: now });
    }

    const pharmacyRec = await reqToPromise(metaStore.get('pharmacy_info'));
    if (!pharmacyRec) {
      metaStore.put(Object.assign({ key: 'pharmacy_info' }, DEFAULT_PHARMACY_INFO));
    }

    const backupRec = await reqToPromise(metaStore.get('backup_status'));
    if (!backupRec) {
      metaStore.put({ key: 'backup_status', lastBackupAt: null, lastBackupFile: null });
    }

    const sampleRec = await reqToPromise(metaStore.get('sample_data'));
    if (!sampleRec) {
      metaStore.put({ key: 'sample_data', seeded: false, seededAt: null });
    }

    // Ensure built-in non-deletable Walk-in Customer exists
    const allCustomers = await reqToPromise(custStore.getAll());
    const hasDefault = allCustomers.some(function (c) { return c.isDefault === true; });
    if (!hasDefault) {
      custStore.add({
        name: 'Walk-in Customer',
        phone: '',
        address: '',
        email: '',
        notes: 'Default cash customer (credit/due sales disabled).',
        duePaisa: 0,
        isDefault: true,
        isSample: false,
        createdAt: now,
        updatedAt: now
      });
    }

    await txComplete(tx);
    return db;
  }

  // ---- Generic Low-level Helpers ----
  async function getAll(storeName) {
    const db = await open();
    const tx = db.transaction([storeName], 'readonly');
    return reqToPromise(tx.objectStore(storeName).getAll());
  }

  async function getById(storeName, id) {
    const db = await open();
    const tx = db.transaction([storeName], 'readonly');
    return reqToPromise(tx.objectStore(storeName).get(id));
  }

  async function count(storeName) {
    const db = await open();
    const tx = db.transaction([storeName], 'readonly');
    return reqToPromise(tx.objectStore(storeName).count());
  }

  // ---- Meta helpers ----
  async function getMeta(key) {
    const rec = await getById('meta', key);
    return rec || null;
  }

  async function setMeta(key, valueObj) {
    const db = await open();
    const tx = db.transaction(['meta'], 'readwrite');
    tx.objectStore('meta').put(Object.assign({}, valueObj, { key: key }));
    await txComplete(tx);
    return getMeta(key);
  }

  async function getPharmacyInfo() {
    const rec = await getMeta('pharmacy_info');
    return Object.assign({}, DEFAULT_PHARMACY_INFO, rec || {});
  }

  // ---- Audit log helper ----
  async function addAudit(action, summary, user, details) {
    try {
      const db = await open();
      const tx = db.transaction(['auditLogs'], 'readwrite');
      const now = new Date();
      tx.objectStore('auditLogs').add({
        action: String(action || 'event'),
        summary: String(summary || ''),
        userId: user ? user.id : null,
        userName: user ? user.displayName : 'System',
        date: U.toLocalISODate(now),
        timestamp: now.toISOString(),
        details: details || null
      });
      await txComplete(tx);
    } catch (_) {
      // Audit logging must not block primary operation
    }
  }

  // ---- Sequential Counter Helper (use inside an existing readwrite tx) ----
  async function nextCounterInTx(tx, counterName, prefix) {
    const store = tx.objectStore('counters');
    const year = new Date().getFullYear();
    const key = counterName + '_' + year;
    const existing = await reqToPromise(store.get(key));
    const seq = existing ? existing.seq + 1 : 1;
    store.put({ name: key, seq: seq, year: year });
    return prefix + '-' + year + '-' + String(seq).padStart(4, '0');
  }

  // ---- Users & Auth Data Operations ----
  function stripUserSecrets(user) {
    if (!user) return null;
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      phone: user.phone || '',
      active: user.active !== false,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLoginAt: user.lastLoginAt || null
    };
  }

  async function countUsers() {
    return count('users');
  }

  async function getUserByUsername(username) {
    const norm = U.normalizeUsername(username);
    if (!norm) return null;
    const db = await open();
    const tx = db.transaction(['users'], 'readonly');
    const index = tx.objectStore('users').index('by_username');
    return (await reqToPromise(index.get(norm))) || null;
  }

  async function getUserByIdSafe(id) {
    const user = await getById('users', id);
    return stripUserSecrets(user);
  }

  async function createFirstAdmin(payload) {
    const db = await open();
    const existingCount = await countUsers();
    if (existingCount > 0) {
      throw new Error('Initial admin account has already been created. Please sign in.');
    }

    const username = U.normalizeUsername(payload.username);
    const displayName = String(payload.displayName || '').trim();
    const phone = String(payload.phone || '').trim();
    const pharmacyName = String(payload.pharmacyName || '').trim();
    const password = String(payload.password || '');

    if (!displayName) throw new Error('Full name is required.');
    if (!U.isValidUsername(username)) {
      throw new Error('Username must be 3-32 characters (letters, numbers, dot, dash, underscore).');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    if (phone && !U.isValidPhone(phone)) {
      throw new Error('Please enter a valid phone number.');
    }

    const hashed = await U.hashPassword(password);
    const now = new Date().toISOString();

    const tx = db.transaction(['users', 'meta', 'auditLogs'], 'readwrite');
    const userStore = tx.objectStore('users');
    const checkCount = await reqToPromise(userStore.count());
    if (checkCount > 0) {
      tx.abort();
      throw new Error('Initial admin account already exists.');
    }

    const newUser = {
      username: username,
      displayName: displayName,
      role: 'admin',
      phone: phone,
      active: true,
      passwordHash: hashed.hash,
      passwordSalt: hashed.salt,
      passwordAlgo: hashed.algo,
      passwordIterations: hashed.iterations,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now
    };

    const id = await reqToPromise(userStore.add(newUser));
    newUser.id = id;

    if (pharmacyName) {
      const metaStore = tx.objectStore('meta');
      const currentInfo = await reqToPromise(metaStore.get('pharmacy_info'));
      metaStore.put(Object.assign({}, DEFAULT_PHARMACY_INFO, currentInfo || {}, {
        key: 'pharmacy_info',
        name: pharmacyName
      }));
    }

    tx.objectStore('auditLogs').add({
      action: 'setup_admin',
      summary: 'Created initial admin account: ' + username,
      userId: id,
      userName: displayName,
      date: U.todayISO(),
      timestamp: now,
      details: pharmacyName ? { pharmacyName: pharmacyName } : null
    });

    await txComplete(tx);
    return stripUserSecrets(newUser);
  }

  async function recordUserLogin(userId) {
    const db = await open();
    const tx = db.transaction(['users', 'auditLogs'], 'readwrite');
    const store = tx.objectStore('users');
    const user = await reqToPromise(store.get(userId));
    if (!user) return null;
    const now = new Date().toISOString();
    user.lastLoginAt = now;
    user.updatedAt = now;
    store.put(user);

    tx.objectStore('auditLogs').add({
      action: 'login',
      summary: 'Signed in: ' + user.username + ' (' + user.role + ')',
      userId: user.id,
      userName: user.displayName,
      date: U.todayISO(),
      timestamp: now,
      details: null
    });

    await txComplete(tx);
    return stripUserSecrets(user);
  }

  async function getBusinessRecordCount() {
    const db = await open();
    const tx = db.transaction(['medicines', 'purchases', 'batches', 'sales', 'returns', 'suppliers', 'payments'], 'readonly');
    const counts = await Promise.all([
      reqToPromise(tx.objectStore('medicines').count()),
      reqToPromise(tx.objectStore('purchases').count()),
      reqToPromise(tx.objectStore('batches').count()),
      reqToPromise(tx.objectStore('sales').count()),
      reqToPromise(tx.objectStore('returns').count()),
      reqToPromise(tx.objectStore('suppliers').count()),
      reqToPromise(tx.objectStore('payments').count())
    ]);
    return counts.reduce(function (sum, n) { return sum + n; }, 0);
  }

  PMS.db = {
    DB_NAME: DB_NAME,
    DB_VERSION: DB_VERSION,
    ALL_STORES: ALL_STORES,
    DEFAULT_PHARMACY_INFO: DEFAULT_PHARMACY_INFO,
    open: open,
    init: init,
    reqToPromise: reqToPromise,
    txComplete: txComplete,
    getAll: getAll,
    getById: getById,
    count: count,
    getMeta: getMeta,
    setMeta: setMeta,
    getPharmacyInfo: getPharmacyInfo,
    addAudit: addAudit,
    nextCounterInTx: nextCounterInTx,
    stripUserSecrets: stripUserSecrets,
    countUsers: countUsers,
    getUserByUsername: getUserByUsername,
    getUserByIdSafe: getUserByIdSafe,
    createFirstAdmin: createFirstAdmin,
    recordUserLogin: recordUserLogin,
    getBusinessRecordCount: getBusinessRecordCount
  };
})(window);
