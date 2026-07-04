/* ============================================================
   TSM KEYS — ULTRA ADVANCED ADMIN PANEL
   Full Firebase CRUD + Key Generation + Management System
   Author: SONU MODS
   ============================================================ */

// ─── FIREBASE CONFIG ───
const firebaseConfig = {
  apiKey: "AIzaSyDMGgoSMn-6XvGFBUg2LVc9vU3Az7ut6Gc",
  authDomain: "studio-6419041600-4dc8c.firebaseapp.com",
  databaseURL: "https://studio-6419041600-4dc8c-default-rtdb.firebaseio.com",
  projectId: "studio-6419041600-4dc8c",
  storageBucket: "studio-6419041600-4dc8c.firebasestorage.app",
  messagingSenderId: "1047290324597",
  appId: "1:1047290324597:web:f5b556be1298cb44b3ba3c"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// ─── MAIN APPLICATION ───
const TSM = {
  // State
  currentPage: 'dashboard',
  keys: {},
  logs: [],
  templates: {},
  generatedBatch: [],
  currentFilter: 'all',
  currentKeyPage: 1,
  keysPerPage: 15,
  dbCurrentPath: '/',
  dbCurrentData: null,
  restoreData: null,
  settings: {
    bgEnabled: true,
    soundEnabled: false,
    theme: 'default',
    defaultExpiry: '7d',
    defaultMaxUses: '1'
  },
  contextTarget: null,
  charts: {},
  bgAnimFrame: null,

  // ═══════ INITIALIZATION ═══════
  init() {
    this.initBackground();
    this.initKeyboardShortcuts();
    this.initDragDrop();
    this.setupExpiryToggle();
    this.checkAuth();
    this.monitorConnection();

    // Enter key on login
    document.getElementById('loginPassword').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.login();
    });

    // Close context menu on click
    document.addEventListener('click', () => {
      document.getElementById('contextMenu').classList.remove('active');
    });

    // Close command palette on click outside
    document.getElementById('cmdPalette').addEventListener('click', (e) => {
      if (e.target === document.getElementById('cmdPalette')) this.closeCommandPalette();
    });

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
      });
    });
  },

  // ═══════ ANIMATED BACKGROUND ═══════
  initBackground() {
    const canvas = document.getElementById('bgCanvas');
    const ctx = canvas.getContext('2d');
    let particles = [];
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    // Create floating particles
    for (let i = 0; i < 60; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.4 + 0.1,
        color: ['0,229,255', '178,75,255', '255,0,128'][Math.floor(Math.random() * 3)]
      });
    }

    const animate = () => {
      if (!this.settings.bgEnabled) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        this.bgAnimFrame = requestAnimationFrame(animate);
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw connecting lines
      particles.forEach((p, i) => {
        particles.slice(i + 1).forEach(p2 => {
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(0,229,255,${0.04 * (1 - dist / 150)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });

      // Draw particles
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color},${p.opacity})`;
        ctx.fill();

        // Glow
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3);
        grad.addColorStop(0, `rgba(${p.color},${p.opacity * 0.3})`);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fill();
      });

      this.bgAnimFrame = requestAnimationFrame(animate);
    };
    animate();
  },

  // ═══════ CONNECTION MONITOR ═══════
  monitorConnection() {
    const connRef = db.ref('.info/connected');
    connRef.on('value', (snap) => {
      const el = document.getElementById('connectionStatus');
      const textEl = document.getElementById('connectionText');
      if (snap.val() === true) {
        el.className = 'connection-indicator online';
        textEl.textContent = 'Connected';
      } else {
        el.className = 'connection-indicator offline';
        textEl.textContent = 'Offline';
      }
    });
  },

  // ═══════ AUTHENTICATION ═══════
  checkAuth() {
    const saved = localStorage.getItem('tsm_auth');
    if (saved) {
      if (saved === 'SONU123') {
        this.onLoginSuccess();
        return;
      }
      db.ref('admin/password').once('value').then(snap => {
        if (snap.val() && snap.val() === saved) {
          this.onLoginSuccess();
        }
      }).catch(() => {});
    }
  },

  async login() {
    const pass = document.getElementById('loginPassword').value.trim();
    if (!pass) {
      this.toast('Error', 'Please enter a password', 'error');
      return;
    }
    if (pass.length < 4) {
      this.toast('Error', 'Password must be at least 4 characters', 'error');
      return;
    }

    const btn = document.getElementById('loginBtn');
    btn.innerHTML = '<span class="spinner"></span> VERIFYING...';
    btn.disabled = true;

    if (pass === 'SONU123') {
      localStorage.setItem('tsm_auth', pass);
      this.toast('Welcome Back!', 'Login successful (Master Key)', 'success');
      this.onLoginSuccess();
      btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> ACCESS PANEL';
      btn.disabled = false;
      return;
    }

    try {
      const snap = await db.ref('admin/password').once('value');
      if (snap.val() === null) {
        // First time setup
        await db.ref('admin').set({ password: pass, createdAt: Date.now() });
        localStorage.setItem('tsm_auth', pass);
        this.toast('Welcome!', 'Admin account created successfully', 'success');
        this.log('create', 'Admin account created');
        this.onLoginSuccess();
      } else if (snap.val() === pass) {
        localStorage.setItem('tsm_auth', pass);
        this.toast('Welcome Back!', 'Login successful', 'success');
        this.onLoginSuccess();
      } else {
        this.toast('Access Denied', 'Incorrect password', 'error');
        this.playSound('error');
      }
    } catch (err) {
      this.toast('Error', 'Connection: ' + err.message, 'error');
    }

    btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> ACCESS PANEL';
    btn.disabled = false;
  },

  onLoginSuccess() {
    document.getElementById('loginPage').classList.add('hidden');
    document.getElementById('appContainer').classList.add('active');
    this.playSound('success');
    this.loadKeys();
    this.loadLogs();
    this.loadTemplates();
    this.loadSettings();
    this.loadDBTree();
    setTimeout(() => this.initCharts(), 500);
  },

  logout() {
    localStorage.removeItem('tsm_auth');
    document.getElementById('loginPage').classList.remove('hidden');
    document.getElementById('appContainer').classList.remove('active');
    document.getElementById('loginPassword').value = '';
    this.toast('Logged Out', 'Session ended', 'info');
  },

  // ═══════ NAVIGATION ═══════
  navigate(page) {
    this.currentPage = page;

    // Update nav
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    const navItem = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (navItem) navItem.classList.add('active');

    // Update pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const pageEl = document.getElementById(`page-${page}`);
    if (pageEl) pageEl.classList.add('active');

    // Update title
    const titles = {
      dashboard: 'Dashboard', generator: 'Key Generator', keys: 'All Keys',
      validator: 'Key Validator', templates: 'Templates', database: 'Database Explorer',
      query: 'Query Builder', backup: 'Backup & Restore', logs: 'Activity Log',
      settings: 'Settings'
    };
    document.getElementById('pageTitle').textContent = titles[page] || page;

    // Close sidebar on mobile
    if (window.innerWidth <= 768) {
      document.getElementById('sidebar').classList.remove('open');
    }

    // Refresh specific pages
    if (page === 'keys') this.renderKeysTable();
    if (page === 'logs') this.renderLogs();
    if (page === 'dashboard') this.updateDashboard();
    if (page === 'database') this.loadDBTree();
    if (page === 'templates') this.renderTemplates();
  },

  toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
  },

  // ═══════ KEY GENERATION ═══════
  generateKeyString() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `SONU-MODS-${result}`;
  },

  getExpiryTimestamp(expiry, customDate) {
    const now = Date.now();
    const multipliers = {
      '1h': 3600000, '6h': 21600000, '12h': 43200000,
      '1d': 86400000, '3d': 259200000, '7d': 604800000,
      '14d': 1209600000, '30d': 2592000000, '90d': 7776000000,
      '365d': 31536000000
    };
    if (expiry === 'lifetime') return null;
    if (expiry === 'custom' && customDate) return new Date(customDate).getTime();
    return now + (multipliers[expiry] || 604800000);
  },

  async generateKeys() {
    const quantity = parseInt(document.getElementById('genQuantity').value);
    const expiry = document.getElementById('genExpiry').value;
    const customExpiry = document.getElementById('genCustomExpiry').value;
    const maxUses = parseInt(document.getElementById('genMaxUses').value);
    const maxDevices = parseInt(document.getElementById('genMaxDevices').value);
    const note = document.getElementById('genNote').value.trim();
    const templateId = document.getElementById('genTemplate').value;

    this.generatedBatch = [];
    const expiresAt = this.getExpiryTimestamp(expiry, customExpiry);
    const updates = {};

    for (let i = 0; i < quantity; i++) {
      let key;
      do { key = this.generateKeyString(); } while (this.keys[key]); // Ensure unique

      const keyData = {
        key: key,
        status: 'active',
        createdAt: Date.now(),
        expiresAt: expiresAt,
        expiryType: expiry,
        maxUses: maxUses,
        usedCount: 0,
        maxDevices: maxDevices,
        devices: [],
        note: note,
        template: templateId || ''
      };

      const pushRef = db.ref('keys').push();
      updates[`keys/${pushRef.key}`] = keyData;
      this.generatedBatch.push({ id: pushRef.key, ...keyData });
    }

    try {
      await db.ref().update(updates);
      this.toast('Keys Generated!', `${quantity} keys created successfully`, 'success');
      this.playSound('success');
      this.log('create', `Generated ${quantity} keys (Expiry: ${expiry})`);
      this.renderGeneratedBatch();
      this.loadKeys();
    } catch (err) {
      this.toast('Error', 'Failed to generate keys: ' + err.message, 'error');
      this.playSound('error');
    }
  },

  async bulkGenerateQuick(count) {
    document.getElementById('genQuantity').value = count;
    await this.generateKeys();
  },

  renderGeneratedBatch() {
    const container = document.getElementById('generatedKeysList');
    if (this.generatedBatch.length === 0) {
      container.innerHTML = `<div class="empty-state"><div class="icon"><i class="fas fa-wand-magic-sparkles"></i></div><h3>No Keys Generated Yet</h3><p>Configure options and click Generate</p></div>`;
      return;
    }
    container.innerHTML = this.generatedBatch.map((k, i) => `
      <div class="generated-key-item" style="animation:fade-in-up 0.3s ease both;animation-delay:${i * 0.03}s;">
        <span class="key-val">${k.key}</span>
        <div class="flex gap-1">
          <button class="copy-btn" onclick="TSM.copyText('${k.key}')" title="Copy"><i class="fas fa-copy"></i></button>
        </div>
      </div>
    `).join('');
  },

  copyAllGenerated() {
    if (this.generatedBatch.length === 0) {
      this.toast('Nothing to Copy', 'Generate keys first', 'warning');
      return;
    }
    const text = this.generatedBatch.map(k => k.key).join('\n');
    this.copyToClipboard(text);
    this.toast('Copied!', `${this.generatedBatch.length} keys copied to clipboard`, 'success');
  },

  exportGenerated() {
    if (this.generatedBatch.length === 0) {
      this.toast('Nothing to Export', 'Generate keys first', 'warning');
      return;
    }
    const text = this.generatedBatch.map(k => k.key).join('\n');
    this.downloadFile(text, `TSM_Keys_${Date.now()}.txt`, 'text/plain');
    this.toast('Exported!', `${this.generatedBatch.length} keys exported`, 'success');
  },

  // ═══════ KEY MANAGEMENT ═══════
  loadKeys() {
    db.ref('keys').on('value', (snap) => {
      const data = snap.val() || {};
      this.keys = {};
      Object.entries(data).forEach(([id, key]) => {
        // Auto-expire check
        if (key.status === 'active' && key.expiresAt && key.expiresAt < Date.now()) {
          key.status = 'expired';
          db.ref(`keys/${id}/status`).set('expired');
        }
        this.keys[id] = { id, ...key };
      });
      this.updateDashboard();
      document.getElementById('navKeyCount').textContent = Object.keys(this.keys).length;
      if (this.currentPage === 'keys') this.renderKeysTable();
    });
  },

  renderKeysTable() {
    const tbody = document.getElementById('keysTableBody');
    const search = document.getElementById('keySearch').value.toLowerCase();
    let filtered = Object.values(this.keys);

    // Filter by status
    if (this.currentFilter !== 'all') {
      filtered = filtered.filter(k => k.status === this.currentFilter);
    }

    // Search
    if (search) {
      filtered = filtered.filter(k =>
        k.key.toLowerCase().includes(search) ||
        (k.note && k.note.toLowerCase().includes(search))
      );
    }

    // Sort by creation date (newest first)
    filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    // Pagination
    const totalPages = Math.ceil(filtered.length / this.keysPerPage);
    const start = (this.currentKeyPage - 1) * this.keysPerPage;
    const paged = filtered.slice(start, start + this.keysPerPage);

    if (paged.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="icon"><i class="fas fa-key"></i></div><h3>No Keys Found</h3><p>No keys match your criteria</p></div></td></tr>`;
      document.getElementById('keysPagination').innerHTML = '';
      return;
    }

    tbody.innerHTML = paged.map(k => `
      <tr oncontextmenu="TSM.showContextMenu(event, '${k.id}')">
        <td>
          <span class="key-text" onclick="TSM.copyText('${k.key}')" title="Click to copy">
            ${k.key} <i class="fas fa-copy" style="font-size:10px;opacity:0.5;"></i>
          </span>
        </td>
        <td>
          <span class="badge badge-${k.status}">
            <span class="badge-dot"></span>
            ${k.status.toUpperCase()}
          </span>
        </td>
        <td class="text-muted" style="font-size:12px;">
          ${k.expiresAt ? this.formatDate(k.expiresAt) : '♾️ Lifetime'}
        </td>
        <td class="font-mono" style="font-size:12px;">
          ${k.usedCount || 0}/${k.maxUses === 0 ? '∞' : k.maxUses}
        </td>
        <td class="font-mono" style="font-size:12px;">
          ${(k.devices || []).length}/${k.maxDevices === 0 ? '∞' : k.maxDevices}
        </td>
        <td class="text-muted" style="font-size:12px;">
          ${this.timeAgo(k.createdAt)}
        </td>
        <td>
          <div class="flex gap-1">
            <button class="btn btn-ghost btn-icon btn-sm" onclick="TSM.copyText('${k.key}')" title="Copy">
              <i class="fas fa-copy"></i>
            </button>
            ${k.status === 'active' ? `
              <button class="btn btn-ghost btn-icon btn-sm" onclick="TSM.revokeKey('${k.id}')" title="Revoke" style="color:var(--neon-yellow);">
                <i class="fas fa-ban"></i>
              </button>
            ` : ''}
            <button class="btn btn-ghost btn-icon btn-sm" onclick="TSM.deleteKey('${k.id}')" title="Delete" style="color:var(--neon-red);">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    // Render pagination
    this.renderPagination(totalPages, filtered.length);
  },

  renderPagination(totalPages, total) {
    const container = document.getElementById('keysPagination');
    if (totalPages <= 1) { container.innerHTML = ''; return; }

    let html = `<button class="pagination-btn" onclick="TSM.goToKeyPage(${this.currentKeyPage - 1})" ${this.currentKeyPage === 1 ? 'disabled' : ''}><i class="fas fa-chevron-left"></i></button>`;
    for (let i = 1; i <= totalPages; i++) {
      if (totalPages > 7 && i > 3 && i < totalPages - 1 && Math.abs(i - this.currentKeyPage) > 1) {
        if (i === 4) html += `<button class="pagination-btn" disabled>...</button>`;
        continue;
      }
      html += `<button class="pagination-btn ${i === this.currentKeyPage ? 'active' : ''}" onclick="TSM.goToKeyPage(${i})">${i}</button>`;
    }
    html += `<button class="pagination-btn" onclick="TSM.goToKeyPage(${this.currentKeyPage + 1})" ${this.currentKeyPage === totalPages ? 'disabled' : ''}><i class="fas fa-chevron-right"></i></button>`;
    container.innerHTML = html;
  },

  goToKeyPage(page) {
    const totalPages = Math.ceil(Object.values(this.keys).length / this.keysPerPage);
    if (page < 1 || page > totalPages) return;
    this.currentKeyPage = page;
    this.renderKeysTable();
  },

  setKeyFilter(filter) {
    this.currentFilter = filter;
    this.currentKeyPage = 1;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.filter-btn[data-filter="${filter}"]`).classList.add('active');
    this.renderKeysTable();
  },

  filterKeys() {
    this.currentKeyPage = 1;
    this.renderKeysTable();
  },

  async revokeKey(id) {
    const key = this.keys[id];
    if (!key) return;
    if (confirm(`Revoke key: ${key.key}?`)) {
      try {
        await db.ref(`keys/${id}`).update({ status: 'revoked', revokedAt: Date.now() });
        this.toast('Key Revoked', key.key, 'warning');
        this.log('revoke', `Revoked key: ${key.key}`);
        this.playSound('success');
      } catch (err) {
        this.toast('Error', err.message, 'error');
      }
    }
  },

  async deleteKey(id) {
    const key = this.keys[id];
    if (!key) return;
    if (confirm(`Delete key: ${key.key}? This cannot be undone.`)) {
      try {
        await db.ref(`keys/${id}`).remove();
        this.toast('Key Deleted', key.key, 'info');
        this.log('delete', `Deleted key: ${key.key}`);
      } catch (err) {
        this.toast('Error', err.message, 'error');
      }
    }
  },

  async deleteExpiredKeys() {
    const expired = Object.entries(this.keys).filter(([, k]) => k.status === 'expired');
    if (expired.length === 0) {
      this.toast('No Expired Keys', 'Nothing to clear', 'info');
      return;
    }
    if (confirm(`Delete ${expired.length} expired keys?`)) {
      const updates = {};
      expired.forEach(([id]) => { updates[`keys/${id}`] = null; });
      try {
        await db.ref().update(updates);
        this.toast('Cleared!', `${expired.length} expired keys deleted`, 'success');
        this.log('delete', `Cleared ${expired.length} expired keys`);
      } catch (err) {
        this.toast('Error', err.message, 'error');
      }
    }
  },

  async deleteAllKeys() {
    const count = Object.keys(this.keys).length;
    if (count === 0) {
      this.toast('No Keys', 'Nothing to delete', 'info');
      return;
    }
    if (confirm(`⚠️ DELETE ALL ${count} KEYS? This cannot be undone!`)) {
      if (confirm('Are you absolutely sure?')) {
        try {
          await db.ref('keys').remove();
          this.toast('All Deleted', `${count} keys permanently deleted`, 'error');
          this.log('delete', `Deleted ALL ${count} keys`);
        } catch (err) {
          this.toast('Error', err.message, 'error');
        }
      }
    }
  },

  // ═══════ KEY VALIDATOR ═══════
  async validateKey() {
    const input = document.getElementById('validateKeyInput').value.trim().toUpperCase();
    const container = document.getElementById('validationResult');

    if (!input) {
      this.toast('Error', 'Please enter a key', 'error');
      return;
    }

    // Find key in database
    const found = Object.values(this.keys).find(k => k.key === input);

    if (!found) {
      container.innerHTML = `
        <div style="text-align:center;padding:30px;">
          <div style="font-size:48px;margin-bottom:16px;color:var(--neon-red);">
            <i class="fas fa-times-circle"></i>
          </div>
          <h3 style="font-family:var(--font-heading);color:var(--neon-red);letter-spacing:2px;margin-bottom:8px;">INVALID KEY</h3>
          <p class="text-muted">This key does not exist in the database</p>
          <div class="key-text mt-2" style="display:inline-block;color:var(--neon-red);background:rgba(255,23,68,0.06);">${input}</div>
        </div>`;
      this.playSound('error');
      return;
    }

    const statusColors = { active: 'var(--neon-green)', expired: 'var(--neon-yellow)', revoked: 'var(--neon-red)' };
    const statusIcons = { active: 'fa-circle-check', expired: 'fa-clock', revoked: 'fa-ban' };
    const color = statusColors[found.status] || 'var(--text-muted)';

    container.innerHTML = `
      <div style="text-align:center;padding:20px;">
        <div style="font-size:48px;margin-bottom:16px;color:${color};">
          <i class="fas ${statusIcons[found.status]}"></i>
        </div>
        <h3 style="font-family:var(--font-heading);color:${color};letter-spacing:2px;margin-bottom:12px;">${found.status.toUpperCase()}</h3>
        <div class="key-text mb-2" style="display:inline-block;">${found.key}</div>
      </div>
      <div style="padding:0 10px;">
        <table class="data-table" style="font-size:13px;">
          <tr><td class="text-muted">Status</td><td><span class="badge badge-${found.status}"><span class="badge-dot"></span>${found.status.toUpperCase()}</span></td></tr>
          <tr><td class="text-muted">Created</td><td>${this.formatDate(found.createdAt)}</td></tr>
          <tr><td class="text-muted">Expires</td><td>${found.expiresAt ? this.formatDate(found.expiresAt) : '♾️ Lifetime'}</td></tr>
          <tr><td class="text-muted">Uses</td><td>${found.usedCount || 0} / ${found.maxUses === 0 ? '∞' : found.maxUses}</td></tr>
          <tr><td class="text-muted">Devices</td><td>${(found.devices || []).length} / ${found.maxDevices === 0 ? '∞' : found.maxDevices}</td></tr>
          ${found.note ? `<tr><td class="text-muted">Note</td><td>${found.note}</td></tr>` : ''}
        </table>
      </div>`;
    this.playSound('success');
  },

  // ═══════ TEMPLATES ═══════
  loadTemplates() {
    db.ref('templates').on('value', (snap) => {
      this.templates = snap.val() || {};
      this.updateTemplateDropdown();
      if (this.currentPage === 'templates') this.renderTemplates();
    });
  },

  updateTemplateDropdown() {
    const select = document.getElementById('genTemplate');
    select.innerHTML = '<option value="">No Template</option>';
    Object.entries(this.templates).forEach(([id, tpl]) => {
      select.innerHTML += `<option value="${id}">${tpl.name}</option>`;
    });
  },

  renderTemplates() {
    const container = document.getElementById('templatesList');
    const entries = Object.entries(this.templates);
    if (entries.length === 0) {
      container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="icon"><i class="fas fa-bookmark"></i></div><h3>No Templates</h3><p>Create templates for quick key generation</p></div>`;
      return;
    }
    container.innerHTML = entries.map(([id, tpl]) => `
      <div class="card" style="cursor:pointer;" onclick="TSM.useTemplate('${id}')">
        <div class="card-body" style="text-align:center;">
          <div style="font-size:28px;color:var(--neon-purple);margin-bottom:12px;"><i class="fas fa-bookmark"></i></div>
          <h3 style="font-family:var(--font-heading);font-size:14px;letter-spacing:1px;margin-bottom:8px;">${tpl.name}</h3>
          <p class="text-muted" style="font-size:12px;">Expiry: ${tpl.expiry} | Uses: ${tpl.maxUses || '∞'} | Devices: ${tpl.maxDevices || '∞'}</p>
          <div class="flex justify-between mt-2">
            <button class="btn btn-primary btn-sm" onclick="event.stopPropagation();TSM.useTemplate('${id}')"><i class="fas fa-play"></i> Use</button>
            <button class="btn btn-danger btn-sm btn-icon" onclick="event.stopPropagation();TSM.deleteTemplate('${id}')"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      </div>
    `).join('');
  },

  showAddTemplate() {
    document.getElementById('addTemplateModal').classList.add('active');
  },

  async addTemplate() {
    const name = document.getElementById('tplName').value.trim();
    const expiry = document.getElementById('tplExpiry').value;
    const maxUses = parseInt(document.getElementById('tplMaxUses').value) || 0;
    const maxDevices = parseInt(document.getElementById('tplMaxDevices').value) || 0;

    if (!name) {
      this.toast('Error', 'Template name is required', 'error');
      return;
    }

    try {
      await db.ref('templates').push({ name, expiry, maxUses, maxDevices, createdAt: Date.now() });
      this.toast('Template Created', name, 'success');
      this.log('create', `Created template: ${name}`);
      this.closeModal('addTemplateModal');
      document.getElementById('tplName').value = '';
    } catch (err) {
      this.toast('Error', err.message, 'error');
    }
  },

  async deleteTemplate(id) {
    if (confirm('Delete this template?')) {
      try {
        await db.ref(`templates/${id}`).remove();
        this.toast('Template Deleted', '', 'info');
        this.log('delete', 'Deleted a template');
      } catch (err) {
        this.toast('Error', err.message, 'error');
      }
    }
  },

  useTemplate(id) {
    const tpl = this.templates[id];
    if (!tpl) return;
    document.getElementById('genExpiry').value = tpl.expiry;
    document.getElementById('genMaxUses').value = tpl.maxUses;
    document.getElementById('genMaxDevices').value = tpl.maxDevices;
    document.getElementById('genTemplate').value = id;
    this.navigate('generator');
    this.toast('Template Loaded', tpl.name, 'info');
  },

  // ═══════ DATABASE EXPLORER ═══════
  loadDBTree() {
    const path = this.dbCurrentPath || '/';
    db.ref(path === '/' ? '' : path).once('value').then(snap => {
      this.dbCurrentData = snap.val();
      this.renderDBTree(this.dbCurrentData);
      document.getElementById('jsonEditor').value = JSON.stringify(this.dbCurrentData, null, 2) || '{}';
    }).catch(err => {
      document.getElementById('dbTree').innerHTML = `<div class="empty-state"><p class="text-red">Error: ${err.message}</p></div>`;
    });
  },

  renderDBTree(data, parentEl, parentPath) {
    const container = parentEl || document.getElementById('dbTree');
    const basePath = parentPath || '';

    if (!data || typeof data !== 'object') {
      container.innerHTML = `<div class="empty-state"><div class="icon"><i class="fas fa-database"></i></div><h3>No Data</h3><p>This path is empty</p></div>`;
      return;
    }

    if (!parentEl) container.innerHTML = '';

    Object.entries(data).forEach(([key, value]) => {
      const fullPath = basePath ? `${basePath}/${key}` : key;
      const isObject = value !== null && typeof value === 'object';
      const node = document.createElement('div');
      node.className = 'tree-node';

      const valueType = value === null ? 'null' : typeof value;
      const displayValue = isObject ? `{${Object.keys(value).length}}` : JSON.stringify(value);
      const valueClass = isObject ? '' : valueType;

      node.innerHTML = `
        <div class="tree-node-header" onclick="${isObject ? `TSM.toggleTreeNode(this)` : ''}">
          <span class="tree-toggle">${isObject ? '▶' : '•'}</span>
          <span class="tree-key">${key}</span>
          <span class="tree-separator">:</span>
          <span class="tree-value ${valueClass}">${this.escapeHtml(String(displayValue).substring(0, 100))}</span>
          <div class="tree-actions">
            <button class="tree-action-btn" onclick="event.stopPropagation();TSM.editNode('${fullPath}',${JSON.stringify(JSON.stringify(value))})" title="Edit">
              <i class="fas fa-pen"></i>
            </button>
            <button class="tree-action-btn delete" onclick="event.stopPropagation();TSM.deleteNode('${fullPath}')" title="Delete">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>`;

      if (isObject) {
        const childContainer = document.createElement('div');
        childContainer.className = 'tree-children';
        childContainer.style.display = 'none';
        this.renderDBTree(value, childContainer, fullPath);
        node.appendChild(childContainer);
      }

      container.appendChild(node);
    });
  },

  toggleTreeNode(header) {
    const children = header.parentElement.querySelector('.tree-children');
    const toggle = header.querySelector('.tree-toggle');
    if (children) {
      const isOpen = children.style.display !== 'none';
      children.style.display = isOpen ? 'none' : 'block';
      toggle.classList.toggle('expanded', !isOpen);
    }
  },

  navigateDB() {
    this.dbCurrentPath = document.getElementById('dbPath').value.trim() || '/';
    this.loadDBTree();
  },

  refreshDB() {
    this.loadDBTree();
    this.toast('Refreshed', 'Database tree updated', 'info');
  },

  async editNode(path, currentValue) {
    const newValue = prompt(`Edit value at /${path}:`, currentValue);
    if (newValue === null) return;
    try {
      let parsed;
      try { parsed = JSON.parse(newValue); } catch { parsed = newValue; }
      await db.ref(path).set(parsed);
      this.toast('Updated', `/${path}`, 'success');
      this.log('update', `Edited node: /${path}`);
      this.loadDBTree();
    } catch (err) {
      this.toast('Error', err.message, 'error');
    }
  },

  async deleteNode(path) {
    if (confirm(`Delete /${path}?`)) {
      try {
        await db.ref(path).remove();
        this.toast('Deleted', `/${path}`, 'info');
        this.log('delete', `Deleted node: /${path}`);
        this.loadDBTree();
      } catch (err) {
        this.toast('Error', err.message, 'error');
      }
    }
  },

  showAddData() {
    document.getElementById('addDataPath').value = this.dbCurrentPath === '/' ? '' : this.dbCurrentPath;
    document.getElementById('addDataJSON').value = '';
    document.getElementById('addDataModal').classList.add('active');
  },

  async addData() {
    const path = document.getElementById('addDataPath').value.trim();
    const jsonStr = document.getElementById('addDataJSON').value.trim();

    if (!path) {
      this.toast('Error', 'Path is required', 'error');
      return;
    }
    if (!jsonStr) {
      this.toast('Error', 'JSON data is required', 'error');
      return;
    }

    try {
      const data = JSON.parse(jsonStr);
      await db.ref(path).set(data);
      this.toast('Data Added', `Set data at /${path}`, 'success');
      this.log('create', `Added data at: /${path}`);
      this.closeModal('addDataModal');
      this.loadDBTree();
    } catch (err) {
      this.toast('Error', err.message === 'Unexpected token' ? 'Invalid JSON' : err.message, 'error');
    }
  },

  formatJSON() {
    const editor = document.getElementById('jsonEditor');
    try {
      const data = JSON.parse(editor.value);
      editor.value = JSON.stringify(data, null, 2);
      this.toast('Formatted', 'JSON formatted successfully', 'success');
    } catch {
      this.toast('Error', 'Invalid JSON - cannot format', 'error');
    }
  },

  copyJSON() {
    this.copyToClipboard(document.getElementById('jsonEditor').value);
    this.toast('Copied', 'JSON copied to clipboard', 'success');
  },

  async saveJSON() {
    const path = this.dbCurrentPath === '/' ? '' : this.dbCurrentPath;
    const jsonStr = document.getElementById('jsonEditor').value.trim();
    try {
      const data = JSON.parse(jsonStr);
      if (confirm(`Save changes to ${path || 'root'}?`)) {
        await db.ref(path).set(data);
        this.toast('Saved', 'Database updated', 'success');
        this.log('update', `Updated database at: /${path || 'root'}`);
        this.loadDBTree();
      }
    } catch (err) {
      this.toast('Error', 'Invalid JSON', 'error');
    }
  },

  // ═══════ QUERY BUILDER ═══════
  async executeQuery() {
    const path = document.getElementById('queryPath').value.trim() || '/keys';
    const orderBy = document.getElementById('queryOrderBy').value;
    const limit = parseInt(document.getElementById('queryLimit').value) || 0;
    const equalTo = document.getElementById('queryEqualTo').value.trim();

    let ref = db.ref(path);
    if (orderBy) ref = ref.orderByChild(orderBy);
    if (limit > 0) ref = ref.limitToFirst(limit);
    if (equalTo && orderBy) {
      const num = Number(equalTo);
      ref = ref.equalTo(isNaN(num) ? equalTo : num);
    }

    try {
      const snap = await ref.once('value');
      const result = snap.val();
      document.getElementById('queryResults').value = JSON.stringify(result, null, 2) || 'null';
      this.toast('Query Executed', `${Object.keys(result || {}).length} results`, 'success');
    } catch (err) {
      document.getElementById('queryResults').value = `Error: ${err.message}`;
      this.toast('Query Failed', err.message, 'error');
    }
  },

  // ═══════ BACKUP & RESTORE ═══════
  async backupDatabase() {
    try {
      const snap = await db.ref().once('value');
      const data = snap.val();
      const json = JSON.stringify(data, null, 2);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      this.downloadFile(json, `TSM_Backup_${timestamp}.json`, 'application/json');
      this.toast('Backup Complete', 'Database downloaded successfully', 'success');
      this.log('create', 'Created full database backup');
    } catch (err) {
      this.toast('Backup Failed', err.message, 'error');
    }
  },

  handleRestore(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        this.restoreData = JSON.parse(e.target.result);
        document.getElementById('restoreBtn').disabled = false;
        this.toast('File Loaded', `${file.name} (${(file.size / 1024).toFixed(1)} KB)`, 'info');
      } catch {
        this.toast('Error', 'Invalid JSON file', 'error');
      }
    };
    reader.readAsText(file);
  },

  async restoreDatabase() {
    if (!this.restoreData) return;
    if (confirm('⚠️ This will OVERWRITE your entire database. Continue?')) {
      if (confirm('Are you absolutely sure? This cannot be undone!')) {
        try {
          await db.ref().set(this.restoreData);
          this.toast('Restored!', 'Database restored successfully', 'success');
          this.log('update', 'Restored database from backup');
          this.restoreData = null;
          document.getElementById('restoreBtn').disabled = true;
          this.loadKeys();
          this.loadDBTree();
        } catch (err) {
          this.toast('Error', err.message, 'error');
        }
      }
    }
  },

  handleImport(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      const content = e.target.result.trim();
      let keys = [];

      if (file.name.endsWith('.json')) {
        try {
          const data = JSON.parse(content);
          if (Array.isArray(data)) keys = data;
          else keys = Object.values(data);
        } catch { this.toast('Error', 'Invalid JSON', 'error'); return; }
      } else {
        keys = content.split('\n').map(k => k.trim()).filter(k => k);
      }

      if (keys.length === 0) {
        this.toast('Error', 'No keys found in file', 'error');
        return;
      }

      const updates = {};
      keys.forEach(k => {
        const keyStr = typeof k === 'string' ? k : k.key;
        if (!keyStr) return;
        const pushRef = db.ref('keys').push();
        updates[`keys/${pushRef.key}`] = {
          key: keyStr,
          status: typeof k === 'object' ? (k.status || 'active') : 'active',
          createdAt: Date.now(),
          expiresAt: typeof k === 'object' ? (k.expiresAt || null) : null,
          maxUses: typeof k === 'object' ? (k.maxUses || 1) : 1,
          usedCount: 0,
          maxDevices: typeof k === 'object' ? (k.maxDevices || 1) : 1,
          devices: [],
          note: 'Imported from file'
        };
      });

      try {
        await db.ref().update(updates);
        this.toast('Imported!', `${keys.length} keys imported`, 'success');
        this.log('create', `Imported ${keys.length} keys from file`);
      } catch (err) {
        this.toast('Error', err.message, 'error');
      }
    };
    reader.readAsText(file);
  },

  async resetDatabase() {
    if (confirm('🚨 RESET ENTIRE DATABASE? Everything will be deleted permanently!')) {
      if (prompt('Type "RESET" to confirm:') === 'RESET') {
        try {
          const adminData = await db.ref('admin').once('value');
          await db.ref().remove();
          await db.ref('admin').set(adminData.val());
          this.toast('Database Reset', 'All data has been deleted', 'error');
          this.log('delete', 'Reset entire database');
        } catch (err) {
          this.toast('Error', err.message, 'error');
        }
      }
    }
  },

  // ═══════ EXPORT KEYS ═══════
  exportAllKeys() {
    const allKeys = Object.values(this.keys);
    if (allKeys.length === 0) {
      this.toast('No Keys', 'Nothing to export', 'info');
      return;
    }

    // Export as TXT (just keys)
    const txt = allKeys.map(k => k.key).join('\n');
    this.downloadFile(txt, `TSM_AllKeys_${Date.now()}.txt`, 'text/plain');

    // Export as JSON (full data)
    const json = JSON.stringify(allKeys, null, 2);
    this.downloadFile(json, `TSM_AllKeys_${Date.now()}.json`, 'application/json');

    this.toast('Exported!', `${allKeys.length} keys exported as TXT + JSON`, 'success');
    this.log('create', `Exported ${allKeys.length} keys`);
  },

  // ═══════ ACTIVITY LOG ═══════
  loadLogs() {
    db.ref('logs').orderByChild('timestamp').limitToLast(200).on('value', (snap) => {
      const data = snap.val() || {};
      this.logs = Object.entries(data).map(([id, log]) => ({ id, ...log })).reverse();
      if (this.currentPage === 'logs') this.renderLogs();
      this.renderRecentActivity();
    });
  },

  async log(action, details) {
    try {
      await db.ref('logs').push({
        action, details,
        timestamp: Date.now()
      });
    } catch (err) {
      console.error('Failed to log:', err);
    }
  },

  renderLogs() {
    const container = document.getElementById('activityLog');
    const search = document.getElementById('logSearch')?.value?.toLowerCase() || '';
    let logs = this.logs;

    if (search) {
      logs = logs.filter(l => l.details.toLowerCase().includes(search) || l.action.toLowerCase().includes(search));
    }

    if (logs.length === 0) {
      container.innerHTML = `<div class="empty-state"><div class="icon"><i class="fas fa-clock-rotate-left"></i></div><h3>No Logs</h3><p>No matching activity found</p></div>`;
      return;
    }

    container.innerHTML = logs.slice(0, 100).map(l => {
      const icons = { create: 'fa-plus', delete: 'fa-trash', update: 'fa-pen', revoke: 'fa-ban' };
      return `
        <div class="activity-item ${l.action}">
          <div class="activity-icon"><i class="fas ${icons[l.action] || 'fa-circle'}"></i></div>
          <div class="activity-details">
            <div class="activity-text">${this.escapeHtml(l.details)}</div>
            <div class="activity-time">${this.timeAgo(l.timestamp)}</div>
          </div>
        </div>`;
    }).join('');
  },

  filterLogs() {
    this.renderLogs();
  },

  renderRecentActivity() {
    const container = document.getElementById('recentActivity');
    const recent = this.logs.slice(0, 5);
    if (recent.length === 0) {
      container.innerHTML = `<div class="empty-state"><p class="text-muted">No recent activity</p></div>`;
      return;
    }
    const icons = { create: 'fa-plus', delete: 'fa-trash', update: 'fa-pen', revoke: 'fa-ban' };
    container.innerHTML = recent.map(l => `
      <div class="activity-item ${l.action}">
        <div class="activity-icon"><i class="fas ${icons[l.action] || 'fa-circle'}"></i></div>
        <div class="activity-details">
          <div class="activity-text">${this.escapeHtml(l.details)}</div>
          <div class="activity-time">${this.timeAgo(l.timestamp)}</div>
        </div>
      </div>`).join('');
  },

  async clearLogs() {
    if (confirm('Clear all activity logs?')) {
      try {
        await db.ref('logs').remove();
        this.toast('Cleared', 'All logs deleted', 'info');
      } catch (err) {
        this.toast('Error', err.message, 'error');
      }
    }
  },

  // ═══════ DASHBOARD ═══════
  updateDashboard() {
    const all = Object.values(this.keys);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const stats = {
      total: all.length,
      active: all.filter(k => k.status === 'active').length,
      expired: all.filter(k => k.status === 'expired').length,
      revoked: all.filter(k => k.status === 'revoked').length,
      used: all.filter(k => (k.usedCount || 0) > 0).length,
      today: all.filter(k => k.createdAt >= today.getTime()).length
    };

    document.getElementById('statTotal').textContent = stats.total;
    document.getElementById('statActive').textContent = stats.active;
    document.getElementById('statExpired').textContent = stats.expired;
    document.getElementById('statRevoked').textContent = stats.revoked;
    document.getElementById('statUsed').textContent = stats.used;
    document.getElementById('statToday').textContent = stats.today;

    this.updateCharts(stats);
  },

  // ═══════ CHARTS ═══════
  initCharts() {
    const chartDefaults = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#9fa8da',
            font: { family: "'Rajdhani', sans-serif", size: 12, weight: '600' },
            padding: 15
          }
        }
      }
    };

    // Key Analytics Bar Chart
    const keyCtx = document.getElementById('keyChart');
    if (keyCtx) {
      this.charts.keyChart = new Chart(keyCtx, {
        type: 'bar',
        data: {
          labels: ['Total', 'Active', 'Expired', 'Revoked', 'Used', 'Today'],
          datasets: [{
            label: 'Keys',
            data: [0, 0, 0, 0, 0, 0],
            backgroundColor: [
              'rgba(0, 229, 255, 0.3)',
              'rgba(0, 230, 118, 0.3)',
              'rgba(255, 234, 0, 0.3)',
              'rgba(255, 23, 68, 0.3)',
              'rgba(178, 75, 255, 0.3)',
              'rgba(255, 0, 128, 0.3)'
            ],
            borderColor: [
              '#00e5ff', '#00e676', '#ffea00', '#ff1744', '#b24bff', '#ff0080'
            ],
            borderWidth: 1.5,
            borderRadius: 6
          }]
        },
        options: {
          ...chartDefaults,
          scales: {
            x: {
              grid: { color: 'rgba(0,229,255,0.05)' },
              ticks: { color: '#5c6bc0', font: { family: "'Rajdhani', sans-serif" } }
            },
            y: {
              grid: { color: 'rgba(0,229,255,0.05)' },
              ticks: { color: '#5c6bc0', font: { family: "'Rajdhani', sans-serif" }, stepSize: 1 }
            }
          }
        }
      });
    }

    // Status Distribution Pie Chart
    const statusCtx = document.getElementById('statusChart');
    if (statusCtx) {
      this.charts.statusChart = new Chart(statusCtx, {
        type: 'doughnut',
        data: {
          labels: ['Active', 'Expired', 'Revoked'],
          datasets: [{
            data: [0, 0, 0],
            backgroundColor: [
              'rgba(0, 230, 118, 0.6)',
              'rgba(255, 234, 0, 0.6)',
              'rgba(255, 23, 68, 0.6)'
            ],
            borderColor: ['#00e676', '#ffea00', '#ff1744'],
            borderWidth: 2,
            hoverBorderWidth: 3
          }]
        },
        options: {
          ...chartDefaults,
          cutout: '65%',
          plugins: {
            ...chartDefaults.plugins,
            legend: {
              ...chartDefaults.plugins.legend,
              position: 'bottom'
            }
          }
        }
      });
    }
  },

  updateCharts(stats) {
    if (this.charts.keyChart) {
      this.charts.keyChart.data.datasets[0].data = [
        stats.total, stats.active, stats.expired, stats.revoked, stats.used, stats.today
      ];
      this.charts.keyChart.update('none');
    }
    if (this.charts.statusChart) {
      this.charts.statusChart.data.datasets[0].data = [stats.active, stats.expired, stats.revoked];
      this.charts.statusChart.update('none');
    }
  },

  // ═══════ SETTINGS ═══════
  loadSettings() {
    db.ref('settings').once('value').then(snap => {
      const data = snap.val();
      if (data) {
        this.settings = { ...this.settings, ...data };
        // Apply theme
        if (this.settings.theme !== 'default') this.changeTheme(this.settings.theme);
        document.getElementById('settingTheme').value = this.settings.theme;
        // Apply toggles
        document.getElementById('toggleBg').classList.toggle('active', this.settings.bgEnabled);
        document.getElementById('toggleSound').classList.toggle('active', this.settings.soundEnabled);
        if (this.settings.defaultExpiry) document.getElementById('settingDefExpiry').value = this.settings.defaultExpiry;
        if (this.settings.defaultMaxUses) document.getElementById('settingDefUses').value = this.settings.defaultMaxUses;
      }
    });
  },

  async saveSetting(key, value) {
    this.settings[key] = value;
    try {
      await db.ref(`settings/${key}`).set(value);
    } catch (err) {
      console.error('Failed to save setting:', err);
    }
  },

  toggleSetting(setting) {
    if (setting === 'bg') {
      this.settings.bgEnabled = !this.settings.bgEnabled;
      document.getElementById('toggleBg').classList.toggle('active', this.settings.bgEnabled);
      this.saveSetting('bgEnabled', this.settings.bgEnabled);
    } else if (setting === 'sound') {
      this.settings.soundEnabled = !this.settings.soundEnabled;
      document.getElementById('toggleSound').classList.toggle('active', this.settings.soundEnabled);
      this.saveSetting('soundEnabled', this.settings.soundEnabled);
      if (this.settings.soundEnabled) this.playSound('success');
    }
  },

  changeTheme(theme) {
    document.body.className = '';
    if (theme !== 'default') document.body.classList.add(`theme-${theme}`);
    this.settings.theme = theme;
    this.saveSetting('theme', theme);
  },

  async changePassword() {
    const current = document.getElementById('settingCurrentPass').value;
    const newPass = document.getElementById('settingNewPass').value;
    const confirm = document.getElementById('settingConfirmPass').value;

    if (!current || !newPass || !confirm) {
      this.toast('Error', 'All fields are required', 'error');
      return;
    }
    if (newPass !== confirm) {
      this.toast('Error', 'New passwords do not match', 'error');
      return;
    }
    if (newPass.length < 4) {
      this.toast('Error', 'Password must be at least 4 characters', 'error');
      return;
    }

    try {
      const snap = await db.ref('admin/password').once('value');
      if (snap.val() !== current) {
        this.toast('Error', 'Current password is incorrect', 'error');
        return;
      }
      await db.ref('admin/password').set(newPass);
      localStorage.setItem('tsm_auth', newPass);
      this.toast('Password Changed', 'Your password has been updated', 'success');
      this.log('update', 'Admin password changed');
      document.getElementById('settingCurrentPass').value = '';
      document.getElementById('settingNewPass').value = '';
      document.getElementById('settingConfirmPass').value = '';
    } catch (err) {
      this.toast('Error', err.message, 'error');
    }
  },

  // ═══════ COMMAND PALETTE ═══════
  openCommandPalette() {
    document.getElementById('cmdPalette').classList.add('active');
    const input = document.getElementById('cmdInput');
    input.value = '';
    input.focus();
    this.updateCommandResults('');

    input.oninput = () => this.updateCommandResults(input.value);
    input.onkeydown = (e) => {
      if (e.key === 'Escape') this.closeCommandPalette();
      if (e.key === 'Enter') {
        const selected = document.querySelector('.command-result-item.selected') || document.querySelector('.command-result-item');
        if (selected) selected.click();
      }
    };
  },

  closeCommandPalette() {
    document.getElementById('cmdPalette').classList.remove('active');
  },

  updateCommandResults(query) {
    const commands = [
      { name: 'Dashboard', desc: 'Go to dashboard', icon: 'fa-chart-line', action: () => { this.navigate('dashboard'); this.closeCommandPalette(); } },
      { name: 'Generate Keys', desc: 'Open key generator', icon: 'fa-wand-magic-sparkles', action: () => { this.navigate('generator'); this.closeCommandPalette(); }, shortcut: 'Ctrl+N' },
      { name: 'All Keys', desc: 'View all keys', icon: 'fa-key', action: () => { this.navigate('keys'); this.closeCommandPalette(); } },
      { name: 'Validate Key', desc: 'Check key status', icon: 'fa-shield-check', action: () => { this.navigate('validator'); this.closeCommandPalette(); } },
      { name: 'Bulk Generate 10', desc: 'Quick generate 10 keys', icon: 'fa-layer-group', action: () => { this.bulkGenerateQuick(10); this.closeCommandPalette(); }, shortcut: 'Ctrl+B' },
      { name: 'Bulk Generate 50', desc: 'Quick generate 50 keys', icon: 'fa-layer-group', action: () => { this.bulkGenerateQuick(50); this.closeCommandPalette(); } },
      { name: 'Bulk Generate 100', desc: 'Quick generate 100 keys', icon: 'fa-layer-group', action: () => { this.bulkGenerateQuick(100); this.closeCommandPalette(); } },
      { name: 'Export All Keys', desc: 'Download all keys as TXT + JSON', icon: 'fa-download', action: () => { this.exportAllKeys(); this.closeCommandPalette(); }, shortcut: 'Ctrl+E' },
      { name: 'Backup Database', desc: 'Full database backup', icon: 'fa-cloud-arrow-down', action: () => { this.backupDatabase(); this.closeCommandPalette(); }, shortcut: 'Ctrl+S' },
      { name: 'Database Explorer', desc: 'Browse database tree', icon: 'fa-database', action: () => { this.navigate('database'); this.closeCommandPalette(); } },
      { name: 'Query Builder', desc: 'Build custom queries', icon: 'fa-code', action: () => { this.navigate('query'); this.closeCommandPalette(); } },
      { name: 'Templates', desc: 'Manage key templates', icon: 'fa-bookmark', action: () => { this.navigate('templates'); this.closeCommandPalette(); } },
      { name: 'Activity Log', desc: 'View all actions', icon: 'fa-clock-rotate-left', action: () => { this.navigate('logs'); this.closeCommandPalette(); } },
      { name: 'Settings', desc: 'App settings', icon: 'fa-gear', action: () => { this.navigate('settings'); this.closeCommandPalette(); } },
      { name: 'Clear Expired Keys', desc: 'Delete all expired keys', icon: 'fa-broom', action: () => { this.deleteExpiredKeys(); this.closeCommandPalette(); } },
      { name: 'Fullscreen', desc: 'Toggle fullscreen mode', icon: 'fa-expand', action: () => { this.toggleFullscreen(); this.closeCommandPalette(); }, shortcut: 'F11' },
      { name: 'Logout', desc: 'End session', icon: 'fa-right-from-bracket', action: () => { this.logout(); this.closeCommandPalette(); } }
    ];

    const q = query.toLowerCase();
    const filtered = q ? commands.filter(c => c.name.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q)) : commands;
    const container = document.getElementById('cmdResults');

    if (filtered.length === 0) {
      container.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-muted);">No results found</div>`;
      return;
    }

    container.innerHTML = filtered.map((c, i) => `
      <div class="command-result-item ${i === 0 ? 'selected' : ''}" onclick="TSM._cmds[${commands.indexOf(c)}]()">
        <div class="command-result-icon"><i class="fas ${c.icon}"></i></div>
        <div class="command-result-text">
          <div class="command-result-name">${c.name}</div>
          <div class="command-result-desc">${c.desc}</div>
        </div>
        ${c.shortcut ? `<span class="command-result-shortcut">${c.shortcut}</span>` : ''}
      </div>
    `).join('');

    // Store actions
    this._cmds = commands.map(c => c.action);
  },

  // ═══════ CONTEXT MENU ═══════
  showContextMenu(event, keyId) {
    event.preventDefault();
    event.stopPropagation();
    this.contextTarget = keyId;
    const menu = document.getElementById('contextMenu');
    menu.style.left = event.pageX + 'px';
    menu.style.top = event.pageY + 'px';
    menu.classList.add('active');
  },

  contextAction(action) {
    const key = this.keys[this.contextTarget];
    if (!key) return;
    switch (action) {
      case 'copy': this.copyText(key.key); break;
      case 'edit': this.editNode(`keys/${this.contextTarget}`, JSON.stringify(key)); break;
      case 'validate':
        document.getElementById('validateKeyInput').value = key.key;
        this.navigate('validator');
        this.validateKey();
        break;
      case 'revoke': this.revokeKey(this.contextTarget); break;
      case 'delete': this.deleteKey(this.contextTarget); break;
    }
    document.getElementById('contextMenu').classList.remove('active');
  },

  // ═══════ KEYBOARD SHORTCUTS ═══════
  initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+K: Command Palette
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        this.openCommandPalette();
      }
      // Ctrl+N: New Key
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        this.navigate('generator');
      }
      // Ctrl+B: Bulk Generate
      if (e.ctrlKey && e.key === 'b') {
        e.preventDefault();
        this.bulkGenerateQuick(10);
      }
      // Ctrl+S: Backup
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        this.backupDatabase();
      }
      // Ctrl+E: Export
      if (e.ctrlKey && e.key === 'e') {
        e.preventDefault();
        this.exportAllKeys();
      }
      // Ctrl+F: Focus search
      if (e.ctrlKey && e.key === 'f') {
        e.preventDefault();
        this.openCommandPalette();
      }
      // Escape: Close everything
      if (e.key === 'Escape') {
        this.closeCommandPalette();
        document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
        document.getElementById('contextMenu').classList.remove('active');
      }
      // F11: Fullscreen
      if (e.key === 'F11') {
        e.preventDefault();
        this.toggleFullscreen();
      }
    });
  },

  // ═══════ DRAG & DROP ═══════
  initDragDrop() {
    // Global drag & drop for JSON import
    document.addEventListener('dragover', (e) => e.preventDefault());
    document.addEventListener('drop', (e) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file && (file.name.endsWith('.json') || file.name.endsWith('.txt'))) {
        // Use as import
        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            const data = JSON.parse(ev.target.result);
            this.restoreData = data;
            document.getElementById('restoreBtn').disabled = false;
            this.navigate('backup');
            this.toast('File Loaded', `${file.name} ready for restore`, 'info');
          } catch {
            this.toast('Error', 'Invalid JSON file', 'error');
          }
        };
        reader.readAsText(file);
      }
    });

    // Drop zones
    ['restoreDropZone', 'importDropZone'].forEach(id => {
      const zone = document.getElementById(id);
      if (!zone) return;
      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (!file) return;
        if (id === 'restoreDropZone') {
          document.getElementById('restoreFileInput').files = e.dataTransfer.files;
          this.handleRestore(document.getElementById('restoreFileInput'));
        } else {
          document.getElementById('importFileInput').files = e.dataTransfer.files;
          this.handleImport(document.getElementById('importFileInput'));
        }
      });
    });
  },

  // ═══════ EXPIRY TOGGLE ═══════
  setupExpiryToggle() {
    document.getElementById('genExpiry').addEventListener('change', (e) => {
      document.getElementById('customExpiryGroup').classList.toggle('hidden', e.target.value !== 'custom');
    });
  },

  // ═══════ MODAL ═══════
  closeModal(id) {
    document.getElementById(id).classList.remove('active');
  },

  // ═══════ FULLSCREEN ═══════
  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  },

  // ═══════ TOAST NOTIFICATIONS ═══════
  toast(title, message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle', warning: 'fa-exclamation-triangle' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <div class="toast-icon"><i class="fas ${icons[type]}"></i></div>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>
      <div class="toast-progress"></div>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  },

  // ═══════ SOUND EFFECTS ═══════
  playSound(type) {
    if (!this.settings.soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'success') {
        osc.frequency.setValueAtTime(523, audioCtx.currentTime);
        osc.frequency.setValueAtTime(659, audioCtx.currentTime + 0.1);
        osc.frequency.setValueAtTime(784, audioCtx.currentTime + 0.2);
      } else if (type === 'error') {
        osc.frequency.setValueAtTime(300, audioCtx.currentTime);
        osc.frequency.setValueAtTime(200, audioCtx.currentTime + 0.15);
      } else {
        osc.frequency.setValueAtTime(440, audioCtx.currentTime);
      }

      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
      osc.start(audioCtx.currentTime);
      osc.stop(audioCtx.currentTime + 0.3);
    } catch (e) {}
  },

  // ═══════ UTILITY FUNCTIONS ═══════
  copyText(text) {
    this.copyToClipboard(text);
    this.toast('Copied!', text, 'success');
    this.playSound('success');
  },

  copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  },

  downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    const d = new Date(timestamp);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  },

  timeAgo(timestamp) {
    if (!timestamp) return 'Unknown';
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 2592000) return `${Math.floor(seconds / 86400)}d ago`;
    return this.formatDate(timestamp);
  },

  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};

// ─── INITIALIZE ───
document.addEventListener('DOMContentLoaded', () => TSM.init());
