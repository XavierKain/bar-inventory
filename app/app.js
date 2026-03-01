// BarCount — Offline Bar Inventory PWA

const CATEGORIES = ['Spirits', 'Wines', 'Beers & Kegs', 'Soft Drinks', 'Mixers', 'Other'];
let db;
let currentCatalogCategory = 'Spirits';
let currentCountCategory = 'Spirits';
let activeCount = null; // { id, date, items: { itemId: { qty, notes } } }
let editingItemId = null;
let viewingSessionId = null;

// ── IndexedDB ──

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('BarCountDB', 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('catalog')) {
        const store = db.createObjectStore('catalog', { keyPath: 'id' });
        store.createIndex('category', 'category', { unique: false });
      }
      if (!db.objectStoreNames.contains('sessions')) {
        db.createObjectStore('sessions', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('activeCount')) {
        db.createObjectStore('activeCount', { keyPath: 'id' });
      }
    };
    req.onsuccess = (e) => { db = e.target.result; resolve(db); };
    req.onerror = (e) => reject(e.target.error);
  });
}

function dbTx(store, mode = 'readonly') {
  return db.transaction(store, mode).objectStore(store);
}

function dbGetAll(store) {
  return new Promise((resolve, reject) => {
    const req = dbTx(store).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function dbPut(store, data) {
  return new Promise((resolve, reject) => {
    const req = dbTx(store, 'readwrite').put(data);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function dbDelete(store, id) {
  return new Promise((resolve, reject) => {
    const req = dbTx(store, 'readwrite').delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

// ── Service Worker ──

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}

// ── Online status ──

function updateOnlineStatus() {
  const el = document.getElementById('onlineStatus');
  if (navigator.onLine) {
    el.textContent = 'Online';
    el.className = 'offline-badge online';
  } else {
    el.textContent = 'Offline';
    el.className = 'offline-badge offline';
  }
}

window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

// ── Navigation ──

function showScreen(name, btnEl) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  document.getElementById('screen' + name).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');

  if (name === 'Catalog') renderCatalog();
  if (name === 'Count') renderCount();
  if (name === 'History') renderHistory();
  if (name === 'Export') renderExportSelect();
}

// ── Catalog ──

function renderCategoryTabs(containerId, active, onClick) {
  const container = document.getElementById(containerId);
  container.innerHTML = CATEGORIES.map((c) =>
    `<button class="cat-tab${c === active ? ' active' : ''}" onclick="${onClick}('${c}')">${c}</button>`
  ).join('');
}

function selectCatalogCategory(cat) {
  currentCatalogCategory = cat;
  renderCatalog();
}

async function renderCatalog() {
  renderCategoryTabs('catalogTabs', currentCatalogCategory, 'selectCatalogCategory');
  const items = await dbGetAll('catalog');
  const filtered = items.filter((i) => i.category === currentCatalogCategory);
  const list = document.getElementById('catalogList');
  const empty = document.getElementById('catalogEmpty');

  if (filtered.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  list.innerHTML = filtered.map((item) => `
    <div class="card" style="cursor:pointer;" onclick="openEditItem('${item.id}')">
      <div class="flex" style="justify-content:space-between;align-items:center;">
        <div>
          <div style="font-weight:600;font-size:14px;">${esc(item.name)}</div>
          <div style="font-size:12px;color:var(--text-muted);">${item.unit}${item.par ? ' · Par: ' + item.par : ''}</div>
        </div>
        <span style="font-size:12px;color:var(--whiskey);">Edit</span>
      </div>
    </div>
  `).join('');
}

// ── Add/Edit Item Modal ──

function openAddItem() {
  editingItemId = null;
  document.getElementById('modalTitle').textContent = 'Add Item';
  document.getElementById('modalSaveBtn').textContent = 'Add';
  document.getElementById('modalDeleteBtn').classList.add('hidden');
  document.getElementById('itemName').value = '';
  document.getElementById('itemCategory').value = currentCatalogCategory;
  document.getElementById('itemUnit').value = 'bottle';
  document.getElementById('itemPar').value = '';
  document.getElementById('modalOverlay').classList.remove('hidden');
}

async function openEditItem(id) {
  const items = await dbGetAll('catalog');
  const item = items.find((i) => i.id === id);
  if (!item) return;
  editingItemId = id;
  document.getElementById('modalTitle').textContent = 'Edit Item';
  document.getElementById('modalSaveBtn').textContent = 'Save';
  document.getElementById('modalDeleteBtn').classList.remove('hidden');
  document.getElementById('itemName').value = item.name;
  document.getElementById('itemCategory').value = item.category;
  document.getElementById('itemUnit').value = item.unit;
  document.getElementById('itemPar').value = item.par || '';
  document.getElementById('modalOverlay').classList.remove('hidden');
}

async function saveItem() {
  const name = document.getElementById('itemName').value.trim();
  if (!name) return;
  const item = {
    id: editingItemId || crypto.randomUUID(),
    name,
    category: document.getElementById('itemCategory').value,
    unit: document.getElementById('itemUnit').value,
    par: parseFloat(document.getElementById('itemPar').value) || 0,
  };
  await dbPut('catalog', item);
  closeModal();
  renderCatalog();
}

async function deleteItem() {
  if (!editingItemId) return;
  if (!confirm('Delete this item?')) return;
  await dbDelete('catalog', editingItemId);
  closeModal();
  renderCatalog();
}

function closeModal(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('modalOverlay').classList.add('hidden');
}

// ── Count ──

async function startNewCount() {
  const items = await dbGetAll('catalog');
  if (items.length === 0) {
    alert('Add items to your catalog first.');
    return;
  }
  const countItems = {};
  items.forEach((item) => {
    countItems[item.id] = { qty: 0, notes: '' };
  });
  activeCount = {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    items: countItems,
  };
  await dbPut('activeCount', { id: 'current', data: activeCount });
  renderCount();
}

async function renderCount() {
  const stored = await new Promise((resolve) => {
    const req = dbTx('activeCount').get('current');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });

  if (stored && stored.data) {
    activeCount = stored.data;
  }

  if (!activeCount) {
    document.getElementById('noActiveCount').classList.remove('hidden');
    document.getElementById('activeCount').classList.add('hidden');
    return;
  }

  document.getElementById('noActiveCount').classList.add('hidden');
  document.getElementById('activeCount').classList.remove('hidden');
  document.getElementById('countDate').textContent = new Date(activeCount.date).toLocaleDateString();

  renderCategoryTabs('countTabs', currentCountCategory, 'selectCountCategory');

  const catalog = await dbGetAll('catalog');
  const catItems = catalog.filter((i) => i.category === currentCountCategory);
  const list = document.getElementById('countList');

  if (catItems.length === 0) {
    list.innerHTML = '<div class="empty-state"><p>No items in this category.</p></div>';
    return;
  }

  list.innerHTML = catItems.map((item) => {
    const countData = activeCount.items[item.id] || { qty: 0, notes: '' };
    const belowPar = item.par > 0 && countData.qty < item.par;
    return `
      <div class="count-item${belowPar ? ' below-par' : ''}">
        <div class="item-info">
          <div class="item-name">${esc(item.name)}</div>
          <div class="item-unit">${item.unit}${item.par ? ' · Par: ' + item.par : ''}</div>
          ${belowPar ? '<div style="font-size:11px;color:var(--danger);font-weight:600;">Below par!</div>' : ''}
          <button class="notes-toggle" onclick="toggleNotes('${item.id}')">Notes</button>
          <div class="item-notes hidden" id="notes-${item.id}">
            <textarea placeholder="Add note..." onchange="updateNote('${item.id}', this.value)">${esc(countData.notes)}</textarea>
          </div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" onclick="adjustQty('${item.id}', -1)">−</button>
          <input type="number" class="qty-input" value="${countData.qty}" min="0" step="0.5"
                 onchange="setQty('${item.id}', this.value)" id="qty-${item.id}">
          <button class="qty-btn" onclick="adjustQty('${item.id}', 1)">+</button>
        </div>
      </div>
    `;
  }).join('');
}

function selectCountCategory(cat) {
  currentCountCategory = cat;
  renderCount();
}

function toggleNotes(itemId) {
  document.getElementById('notes-' + itemId).classList.toggle('hidden');
}

function adjustQty(itemId, delta) {
  if (!activeCount) return;
  if (!activeCount.items[itemId]) activeCount.items[itemId] = { qty: 0, notes: '' };
  activeCount.items[itemId].qty = Math.max(0, (activeCount.items[itemId].qty || 0) + delta);
  document.getElementById('qty-' + itemId).value = activeCount.items[itemId].qty;
  autoSaveCount();
  // Re-render to update below-par status
  renderCount();
}

function setQty(itemId, val) {
  if (!activeCount) return;
  if (!activeCount.items[itemId]) activeCount.items[itemId] = { qty: 0, notes: '' };
  activeCount.items[itemId].qty = Math.max(0, parseFloat(val) || 0);
  autoSaveCount();
}

function updateNote(itemId, val) {
  if (!activeCount) return;
  if (!activeCount.items[itemId]) activeCount.items[itemId] = { qty: 0, notes: '' };
  activeCount.items[itemId].notes = val;
  autoSaveCount();
}

async function autoSaveCount() {
  await dbPut('activeCount', { id: 'current', data: activeCount });
}

async function saveCurrentCount() {
  if (!activeCount) return;
  await autoSaveCount();
  alert('Count saved.');
}

async function finishCount() {
  if (!activeCount) return;
  if (!confirm('Finish this count session? It will be saved to history.')) return;
  const catalog = await dbGetAll('catalog');
  const session = {
    id: activeCount.id,
    date: activeCount.date,
    items: {},
  };
  catalog.forEach((item) => {
    const cd = activeCount.items[item.id];
    if (cd && cd.qty > 0) {
      session.items[item.id] = {
        name: item.name,
        category: item.category,
        unit: item.unit,
        par: item.par,
        qty: cd.qty,
        notes: cd.notes,
      };
    }
  });
  await dbPut('sessions', session);
  await dbDelete('activeCount', 'current');
  activeCount = null;
  renderCount();
  alert('Count session saved to history.');
}

// ── History ──

async function renderHistory() {
  const sessions = await dbGetAll('sessions');
  const list = document.getElementById('historyList');
  const empty = document.getElementById('historyEmpty');

  if (sessions.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  sessions.sort((a, b) => new Date(b.date) - new Date(a.date));
  list.innerHTML = sessions.map((s) => {
    const itemCount = Object.keys(s.items).length;
    return `
      <div class="session-card" onclick="viewSession('${s.id}')">
        <div class="session-date">${new Date(s.date).toLocaleDateString()}</div>
        <div class="session-meta">${itemCount} item${itemCount !== 1 ? 's' : ''} counted</div>
      </div>
    `;
  }).join('');
}

async function viewSession(id) {
  viewingSessionId = id;
  const sessions = await dbGetAll('sessions');
  const session = sessions.find((s) => s.id === id);
  if (!session) return;

  document.getElementById('detailTitle').textContent = 'Count — ' + new Date(session.date).toLocaleDateString();

  const byCategory = {};
  Object.values(session.items).forEach((item) => {
    if (!byCategory[item.category]) byCategory[item.category] = [];
    byCategory[item.category].push(item);
  });

  let html = '';
  CATEGORIES.forEach((cat) => {
    const items = byCategory[cat];
    if (!items || items.length === 0) return;
    html += `<div class="section-title">${cat}</div>`;
    items.forEach((item) => {
      const belowPar = item.par > 0 && item.qty < item.par;
      html += `<div class="count-item${belowPar ? ' below-par' : ''}" style="padding:8px 0;">
        <div class="item-info">
          <div class="item-name">${esc(item.name)}</div>
          <div class="item-unit">${item.qty} ${item.unit}${belowPar ? ' — below par (' + item.par + ')' : ''}</div>
          ${item.notes ? '<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">' + esc(item.notes) + '</div>' : ''}
        </div>
      </div>`;
    });
  });

  document.getElementById('detailContent').innerHTML = html;
  document.getElementById('modalCountDetail').classList.remove('hidden');
}

async function deleteSession() {
  if (!viewingSessionId) return;
  if (!confirm('Delete this count session?')) return;
  await dbDelete('sessions', viewingSessionId);
  closeCountDetail();
  renderHistory();
  renderExportSelect();
}

function closeCountDetail(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('modalCountDetail').classList.add('hidden');
}

// ── Export ──

async function renderExportSelect() {
  const sessions = await dbGetAll('sessions');
  const select = document.getElementById('exportSelect');
  if (sessions.length === 0) {
    select.innerHTML = '<option value="">No saved counts</option>';
    return;
  }
  sessions.sort((a, b) => new Date(b.date) - new Date(a.date));
  select.innerHTML = sessions.map((s) =>
    `<option value="${s.id}">${new Date(s.date).toLocaleDateString()} (${Object.keys(s.items).length} items)</option>`
  ).join('');
}

async function getSelectedSession() {
  const id = document.getElementById('exportSelect').value;
  if (!id) { alert('No count selected.'); return null; }
  const sessions = await dbGetAll('sessions');
  return sessions.find((s) => s.id === id) || null;
}

async function exportCSV() {
  const session = await getSelectedSession();
  if (!session) return;

  let csv = 'Category,Item,Quantity,Unit,Par Level,Below Par,Notes\n';
  CATEGORIES.forEach((cat) => {
    Object.values(session.items)
      .filter((i) => i.category === cat)
      .forEach((item) => {
        const belowPar = item.par > 0 && item.qty < item.par ? 'Yes' : 'No';
        csv += `"${item.category}","${item.name}",${item.qty},"${item.unit}",${item.par || 0},${belowPar},"${(item.notes || '').replace(/"/g, '""')}"\n`;
      });
  });

  downloadFile(csv, `bar-inventory-${fmtDate(session.date)}.csv`, 'text/csv');
}

async function exportPDF() {
  const session = await getSelectedSession();
  if (!session) return;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const dateStr = new Date(session.date).toLocaleDateString();
  let y = 20;

  doc.setFontSize(18);
  doc.text('Bar Inventory Count', 14, y);
  y += 8;
  doc.setFontSize(11);
  doc.setTextColor(120);
  doc.text('Date: ' + dateStr, 14, y);
  y += 12;

  CATEGORIES.forEach((cat) => {
    const items = Object.values(session.items).filter((i) => i.category === cat);
    if (items.length === 0) return;

    if (y > 260) { doc.addPage(); y = 20; }

    doc.setFontSize(13);
    doc.setTextColor(180, 120, 50);
    doc.text(cat, 14, y);
    y += 7;

    doc.setFontSize(10);
    doc.setTextColor(80);
    doc.text('Item', 14, y);
    doc.text('Qty', 110, y);
    doc.text('Unit', 130, y);
    doc.text('Par', 155, y);
    doc.text('Status', 175, y);
    y += 5;
    doc.setDrawColor(200);
    doc.line(14, y, 196, y);
    y += 4;

    doc.setTextColor(40);
    items.forEach((item) => {
      if (y > 275) { doc.addPage(); y = 20; }
      const belowPar = item.par > 0 && item.qty < item.par;
      if (belowPar) doc.setTextColor(200, 50, 50);
      else doc.setTextColor(40);

      doc.text(item.name.substring(0, 40), 14, y);
      doc.text(String(item.qty), 110, y);
      doc.text(item.unit, 130, y);
      doc.text(String(item.par || '-'), 155, y);
      doc.text(belowPar ? 'LOW' : 'OK', 175, y);
      y += 6;
    });
    y += 4;
  });

  // Totals
  const totalItems = Object.keys(session.items).length;
  const belowParCount = Object.values(session.items).filter((i) => i.par > 0 && i.qty < i.par).length;
  if (y > 265) { doc.addPage(); y = 20; }
  y += 4;
  doc.setFontSize(11);
  doc.setTextColor(80);
  doc.text(`Total items: ${totalItems}  |  Below par: ${belowParCount}`, 14, y);

  doc.save(`bar-inventory-${fmtDate(session.date)}.pdf`);
}

// ── Utilities ──

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str || '';
  return d.innerHTML;
}

function fmtDate(iso) {
  const d = new Date(iso);
  return d.toISOString().slice(0, 10);
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Init ──

async function init() {
  await openDB();
  updateOnlineStatus();
  renderCatalog();
}

init();
