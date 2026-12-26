/* Pharmacy Management System — Utility Helpers (Offline, Classic Script) */
(function (global) {
  'use strict';

  const PMS = global.PMS = global.PMS || {};

  // ---- HTML Escaping ----
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---- Local Date Helpers (avoids UTC+6 midnight shift from toISOString) ----
  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function toLocalISODate(date) {
    const d = date instanceof Date ? date : new Date(date);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayISO() {
    return toLocalISODate(new Date());
  }

  function addDaysISO(isoDate, days) {
    const parts = String(isoDate).split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + Number(days || 0));
    return toLocalISODate(d);
  }

  function daysBetweenISO(fromISO, toISO) {
    const a = String(fromISO).split('-').map(Number);
    const b = String(toISO).split('-').map(Number);
    const msA = Date.UTC(a[0], a[1] - 1, a[2]);
    const msB = Date.UTC(b[0], b[1] - 1, b[2]);
    return Math.round((msB - msA) / 86400000);
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate) return '—';
    const parts = String(isoDate).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return String(isoDate);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatDisplayDateTime(isoTimestamp) {
    if (!isoTimestamp) return '—';
    const d = new Date(isoTimestamp);
    if (isNaN(d.getTime())) return String(isoTimestamp);
    return d.toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    });
  }

  function isValidISODate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
    const parts = value.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.getFullYear() === parts[0] && (d.getMonth() + 1) === parts[1] && d.getDate() === parts[2];
  }

  // ---- Money Helpers (Strict Integer Paisa Math: 1 BDT = 100 paisa) ----
  function parseTakaToPaisa(input, opts) {
    const options = opts || {};
    const raw = String(input === null || input === undefined ? '' : input).trim().replace(/,/g, '');
    if (raw === '') {
      return options.allowEmpty ? 0 : NaN;
    }
    const allowNegative = Boolean(options.allowNegative);
    const re = allowNegative ? /^-?\d+(\.\d{1,2})?$/ : /^\d+(\.\d{1,2})?$/;
    if (!re.test(raw)) return NaN;

    const neg = raw.startsWith('-');
    const unsigned = neg ? raw.slice(1) : raw;
    const parts = unsigned.split('.');
    const takaStr = parts[0];
    const paisaStr = (parts[1] || '').padEnd(2, '0');
    const taka = Number(takaStr);
    const paisa = Number(paisaStr);
    const total = taka * 100 + paisa;
    if (!Number.isSafeInteger(total)) return NaN;
    return neg ? -total : total;
  }

  function parsePercentToBps(input) {
    const raw = String(input === null || input === undefined ? '' : input).trim();
    if (raw === '') return 0;
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) return NaN;
    const parts = raw.split('.');
    const whole = Number(parts[0]);
    const frac = Number((parts[1] || '').padEnd(2, '0'));
    const bps = whole * 100 + frac;
    if (!Number.isSafeInteger(bps) || bps > 10000) return NaN;
    return bps;
  }

  function calcPercentPaisa(amountPaisa, bps) {
    const amt = Math.trunc(Number(amountPaisa) || 0);
    const basis = Math.trunc(Number(bps) || 0);
    return Math.round((amt * basis) / 10000);
  }

  function paisaToInput(paisa) {
    const n = Math.trunc(Number(paisa) || 0);
    const neg = n < 0;
    const abs = Math.abs(n);
    const whole = Math.floor(abs / 100);
    const frac = abs % 100;
    return (neg ? '-' : '') + whole + '.' + pad2(frac);
  }

  function formatMoney(paisa, opts) {
    const options = opts || {};
    const n = Math.trunc(Number(paisa) || 0);
    const neg = n < 0;
    const abs = Math.abs(n);
    const whole = Math.floor(abs / 100);
    const frac = abs % 100;
    const wholeStr = formatIndianGrouping(whole);
    const decimals = options.hideZeroDecimals && frac === 0 ? '' : '.' + pad2(frac);
    const symbol = options.noSymbol ? '' : '\u09F3';
    return (neg ? '-' : '') + symbol + wholeStr + decimals;
  }

  function formatIndianGrouping(numInt) {
    // Standard Bangladesh/South Asia lakh/crore grouping (e.g., 1,25,000)
    const s = String(Math.abs(Math.trunc(numInt)));
    if (s.length <= 3) return s;
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    return rest + ',' + last3;
  }

  // ---- Generic Validation Helpers ----
  function parsePositiveInt(value) {
    const raw = String(value === null || value === undefined ? '' : value).trim();
    if (!/^\d+$/.test(raw)) return NaN;
    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n <= 0) return NaN;
    return n;
  }

  function parseNonNegativeInt(value) {
    const raw = String(value === null || value === undefined ? '' : value).trim();
    if (raw === '') return 0;
    if (!/^\d+$/.test(raw)) return NaN;
    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < 0) return NaN;
    return n;
  }

  function normalizeUsername(value) {
    return String(value || '').trim().toLowerCase();
  }

  function isValidUsername(username) {
    return /^[a-z0-9._-]{3,32}$/.test(normalizeUsername(username));
  }

  function isValidPhone(phone) {
    const raw = String(phone || '').trim();
    if (!raw) return true; // optional unless caller enforces required
    return /^[+\d\s\-()]{6,20}$/.test(raw);
  }

  function makeId(prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    return (prefix ? prefix + '_' : '') + Date.now().toString(36) + '_' + rand;
  }

  // ---- CSV Export (UTF-8 BOM for proper BDT symbol in Excel + formula-injection safe) ----
  function csvCell(value) {
    let s = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(s)) {
      s = "'" + s;
    }
    if (/[",\r\n]/.test(s)) {
      s = '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function downloadCsv(filename, headers, rows) {
    const lines = [headers.map(csvCell).join(',')];
    for (let i = 0; i < rows.length; i++) {
      lines.push(rows[i].map(csvCell).join(','));
    }
    const content = '\uFEFF' + lines.join('\r\n');
    downloadBlob(filename, content, 'text/csv;charset=utf-8;');
  }

  function downloadJson(filename, dataObj) {
    const content = JSON.stringify(dataObj, null, 2);
    downloadBlob(filename, content, 'application/json;charset=utf-8;');
  }

  function downloadBlob(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }

  // ---- Password Hashing: Web Crypto PBKDF2-SHA256 + Pure-JS PBKDF2-HMAC-SHA256 fallback ----
  const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function utf8ToBytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 128) out.push(c);
      else if (c < 2048) out.push(192 | (c >> 6), 128 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(240 | (cp >> 18), 128 | ((cp >> 12) & 63), 128 | ((cp >> 6) & 63), 128 | (cp & 63));
      } else {
        out.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63));
      }
    }
    return new Uint8Array(out);
  }

  function bytesToHex(bytes) {
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  function hexToBytes(hex) {
    const clean = String(hex || '');
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.substr(i * 2, 2), 16);
    }
    return out;
  }

  function randomSaltBytes(length) {
    const len = length || 16;
    const buf = new Uint8Array(len);
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      global.crypto.getRandomValues(buf);
    } else {
      // Last-resort fallback only if browser lacks crypto API
      for (let i = 0; i < len; i++) {
        buf[i] = Math.floor(Math.random() * 256);
      }
    }
    return buf;
  }

  function sha256Bytes(msgBytes) {
    const len = msgBytes.length;
    const bitLenHi = Math.floor((len * 8) / 0x100000000);
    const bitLenLo = (len * 8) >>> 0;
    const paddedLen = Math.ceil((len + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(msgBytes);
    padded[len] = 0x80;
    const dv = new DataView(padded.buffer);
    dv.setUint32(paddedLen - 8, bitLenHi, false);
    dv.setUint32(paddedLen - 4, bitLenLo, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) {
        w[i] = dv.getUint32(offset + i * 4, false);
      }
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const outDv = new DataView(out.buffer);
    outDv.setUint32(0, h0, false); outDv.setUint32(4, h1, false);
    outDv.setUint32(8, h2, false); outDv.setUint32(12, h3, false);
    outDv.setUint32(16, h4, false); outDv.setUint32(20, h5, false);
    outDv.setUint32(24, h6, false); outDv.setUint32(28, h7, false);
    return out;
  }

  function hmacSha256Bytes(keyBytes, dataBytes) {
    const blockSize = 64;
    let key = keyBytes.length > blockSize ? sha256Bytes(keyBytes) : keyBytes;
    const kPad = new Uint8Array(blockSize);
    kPad.set(key);

    const inner = new Uint8Array(blockSize + dataBytes.length);
    const outer = new Uint8Array(blockSize + 32);
    for (let i = 0; i < blockSize; i++) {
      inner[i] = kPad[i] ^ 0x36;
      outer[i] = kPad[i] ^ 0x5c;
    }
    inner.set(dataBytes, blockSize);
    outer.set(sha256Bytes(inner), blockSize);
    return sha256Bytes(outer);
  }

  function jsPbkdf2Sha256(passwordBytes, saltBytes, iterations) {
    // 32-byte (256-bit) derived key = single SHA-256 HMAC block (INT(1))
    const saltBlock = new Uint8Array(saltBytes.length + 4);
    saltBlock.set(saltBytes);
    saltBlock[saltBytes.length + 3] = 1;

    let u = hmacSha256Bytes(passwordBytes, saltBlock);
    const t = new Uint8Array(u);
    for (let i = 1; i < iterations; i++) {
      u = hmacSha256Bytes(passwordBytes, u);
      for (let j = 0; j < 32; j++) {
        t[j] ^= u[j];
      }
    }
    return bytesToHex(t);
  }

  function constantTimeEqualHex(a, b) {
    const s1 = String(a || '');
    const s2 = String(b || '');
    if (s1.length !== s2.length || s1.length === 0) return false;
    let diff = 0;
    for (let i = 0; i < s1.length; i++) {
      diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
    }
    return diff === 0;
  }

  async function hashPassword(password, existingSaltHex, forcedAlgo, forcedIterations) {
    const saltBytes = existingSaltHex ? hexToBytes(existingSaltHex) : randomSaltBytes(16);
    const saltHex = bytesToHex(saltBytes);
    const pwBytes = utf8ToBytes(String(password));
    const canWebCrypto = Boolean(global.crypto && global.crypto.subtle && typeof global.crypto.subtle.importKey === 'function');

    const useWebCrypto = forcedAlgo ? (forcedAlgo === 'pbkdf2-sha256' && canWebCrypto) : canWebCrypto;
    if (useWebCrypto) {
      const iterations = forcedIterations || 100000;
      const baseKey = await global.crypto.subtle.importKey('raw', pwBytes, 'PBKDF2', false, ['deriveBits']);
      const bits = await global.crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: iterations },
        baseKey,
        256
      );
      return {
        hash: bytesToHex(new Uint8Array(bits)),
        salt: saltHex,
        algo: 'pbkdf2-sha256',
        iterations: iterations
      };
    }

    const iterations = forcedIterations || 10000;
    return {
      hash: jsPbkdf2Sha256(pwBytes, saltBytes, iterations),
      salt: saltHex,
      algo: 'js-pbkdf2-sha256',
      iterations: iterations
    };
  }

  async function verifyPassword(password, userRecord) {
    if (!userRecord || !userRecord.passwordHash || !userRecord.passwordSalt) return false;
    const algo = userRecord.passwordAlgo || 'js-pbkdf2-sha256';
    const iterations = userRecord.passwordIterations || (algo === 'pbkdf2-sha256' ? 100000 : 10000);
    // If stored with Web Crypto algo but current context lacks subtle, verify via pure-JS PBKDF2-SHA256 (identical math!)
    const pwBytes = utf8ToBytes(String(password));
    const saltBytes = hexToBytes(userRecord.passwordSalt);
    let candidateHash;
    if (algo === 'pbkdf2-sha256' && global.crypto && global.crypto.subtle) {
      const res = await hashPassword(password, userRecord.passwordSalt, 'pbkdf2-sha256', iterations);
      candidateHash = res.hash;
    } else {
      candidateHash = jsPbkdf2Sha256(pwBytes, saltBytes, iterations);
    }
    return constantTimeEqualHex(candidateHash, userRecord.passwordHash);
  }

  function sha256Hex(text) {
    return bytesToHex(sha256Bytes(utf8ToBytes(String(text || ''))));
  }

  // ---- Inline SVG Icons (Zero CDN) ----
  const ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    pos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
    medicines: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 20.5L3.5 13.5a4.95 4.95 0 1 1 7-7l7 7a4.95 4.95 0 1 1-7 7Z"/><path d="m8.5 8.5 7 7"/></svg>',
    purchases: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    returns: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    customers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    suppliers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    checkCircle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    alertCircle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    printer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>'
  };

  function icon(name) {
    return ICONS[name] || '';
  }

  PMS.utils = {
    escapeHtml: escapeHtml,
    todayISO: todayISO,
    toLocalISODate: toLocalISODate,
    addDaysISO: addDaysISO,
    daysBetweenISO: daysBetweenISO,
    formatDisplayDate: formatDisplayDate,
    formatDisplayDateTime: formatDisplayDateTime,
    isValidISODate: isValidISODate,
    parseTakaToPaisa: parseTakaToPaisa,
    parsePercentToBps: parsePercentToBps,
    calcPercentPaisa: calcPercentPaisa,
    paisaToInput: paisaToInput,
    formatMoney: formatMoney,
    parsePositiveInt: parsePositiveInt,
    parseNonNegativeInt: parseNonNegativeInt,
    normalizeUsername: normalizeUsername,
    isValidUsername: isValidUsername,
    isValidPhone: isValidPhone,
    makeId: makeId,
    downloadCsv: downloadCsv,
    downloadJson: downloadJson,
    downloadBlob: downloadBlob,
    hashPassword: hashPassword,
    verifyPassword: verifyPassword,
    sha256Hex: sha256Hex,
    icon: icon
  };
})(window);
