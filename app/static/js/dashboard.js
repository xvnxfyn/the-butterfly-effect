// ── State ─────────────────────────────────────────────────────────────────────
let nodes = [];
let connections = [];
let activeNodeId = null;
let dragging = null;
let dragOffset = { x: 0, y: 0 };
let selectedType = 'positive';
let currentFilter = 'all';

// ── DOM refs ──────────────────────────────────────────────────────────────────
const canvasWrap    = document.getElementById('canvasWrap');
const nodesLayer    = document.getElementById('nodesLayer');
const canvasSvg     = document.getElementById('canvasSvg');
const connectLayer  = document.getElementById('connectionsLayer');
const detailEmpty   = document.getElementById('detailEmpty');
const detailContent = document.getElementById('detailContent');
const canvasEmpty   = document.getElementById('canvasEmpty');
const modalOverlay  = document.getElementById('modalOverlay');

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  generateStars();
  await loadAll();
  bindEvents();
});

async function loadAll() {
  await Promise.all([loadNodes(), loadConnections()]);
  updateStats();
  render();
}

async function loadNodes() {
  const res = await fetch('/api/nodes');
  nodes = await res.json();
}

async function loadConnections() {
  const res = await fetch('/api/connections');
  connections = await res.json();
}

// ── Render ────────────────────────────────────────────────────────────────────
function render() {
  const visible = currentFilter === 'all'
    ? nodes
    : nodes.filter(n => n.node_type === currentFilter);

  canvasEmpty.style.display = nodes.length === 0 ? 'flex' : 'none';

  renderConnections(visible);
  renderNodes(visible);
}

function renderNodes(visible) {
  nodesLayer.innerHTML = '';
  visible.forEach(node => {
    const el = document.createElement('div');
    el.className = `node node--${node.node_type}${node.id === activeNodeId ? ' active' : ''}`;
    el.dataset.id = node.id;
    el.style.left = node.pos_x + 'px';
    el.style.top  = node.pos_y + 'px';

    el.innerHTML = `
      <div class="node-ring">
        <div class="node-dot"></div>
      </div>
      <div class="node-card">
        <div class="node-card-date">${node.date}</div>
        <div class="node-card-title">${node.title}</div>
        <div class="node-card-status">
          <div class="node-card-dot"></div>
          <span>${node.node_type}</span>
        </div>
      </div>`;

    el.addEventListener('mousedown', onNodeMouseDown);
    el.addEventListener('click', () => selectNode(node.id));
    nodesLayer.appendChild(el);
  });
}

function renderConnections(visible) {
  connectLayer.innerHTML = '';
  const visibleIds = new Set(visible.map(n => n.id));

  connections.forEach(conn => {
    if (!visibleIds.has(conn.source_id) || !visibleIds.has(conn.target_id)) return;
    const src = nodes.find(n => n.id === conn.source_id);
    const tgt = nodes.find(n => n.id === conn.target_id);
    if (!src || !tgt) return;

    const tgtNode = nodes.find(n => n.id === conn.target_id);
    const colorMap = { positive: 'rgba(74,222,128,0.5)', negative: 'rgba(248,113,113,0.5)', neutral: 'rgba(167,139,250,0.5)' };
    const color = colorMap[tgtNode?.node_type] || 'rgba(255,255,255,0.2)';
    const markerId = tgtNode?.node_type === 'negative' ? 'arrow-red' : tgtNode?.node_type === 'neutral' ? 'arrow-purple' : 'arrow';

    const cx = (src.pos_x + tgt.pos_x) / 2;
    const cy = (src.pos_y + tgt.pos_y) / 2 - 40;

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M ${src.pos_x} ${src.pos_y} Q ${cx} ${cy} ${tgt.pos_x} ${tgt.pos_y}`);
    path.setAttribute('class', 'conn-line');
    path.setAttribute('stroke', color);
    path.setAttribute('marker-end', `url(#${markerId})`);
    connectLayer.appendChild(path);
  });
}

// ── Select node ───────────────────────────────────────────────────────────────
async function selectNode(id) {
  if (dragging) return;
  activeNodeId = id;
  render();

  const res = await fetch(`/api/nodes/${id}`);
  const node = await res.json();

  detailEmpty.style.display   = 'none';
  detailContent.style.display = 'flex';

  const colorMap = { positive: '#4ade80', negative: '#f87171', neutral: '#a78bfa' };
  const color = colorMap[node.node_type] || '#a78bfa';

  document.getElementById('detailBadge').textContent = node.node_type + ' node';
  document.getElementById('detailBadge').style.cssText = `background:${color}22;border:1px solid ${color}44;color:${color}`;
  document.getElementById('detailTitle').textContent = node.title;
  document.getElementById('detailDate').textContent  = node.date;
  document.getElementById('detailDesc').textContent  = node.description || 'No description.';
  document.getElementById('btnExplore').href = `/node/${node.id}`;

  // Connected threads
  const threads = document.getElementById('detailThreads');
  threads.innerHTML = '';
  const all = [...(node.effects || []), ...(node.causes || [])];
  all.forEach(n => {
    const c = colorMap[n.node_type] || '#a78bfa';
    const div = document.createElement('div');
    div.className = 'thread-item';
    div.innerHTML = `
      <div class="thread-title">
        <span style="width:6px;height:6px;border-radius:50%;background:${c};display:inline-block;flex-shrink:0;"></span>
        ${n.title}
      </div>
      <div class="thread-sub">${n.node_type} — ${n.date}</div>`;
    div.style.cursor = 'pointer';
    div.onclick = () => selectNode(n.id);
    threads.appendChild(div);
  });

  document.getElementById('btnEdit').onclick   = () => openEditModal(node);
  document.getElementById('btnDelete').onclick = () => deleteNode(id);
  document.getElementById('btnAddEffect').onclick = () => openNewSeedModal(id);
}

// ── Drag ──────────────────────────────────────────────────────────────────────
function onNodeMouseDown(e) {
  if (e.button !== 0) return;
  const el   = e.currentTarget;
  const rect = canvasWrap.getBoundingClientRect();
  dragging = { id: parseInt(el.dataset.id), el };
  dragOffset.x = e.clientX - rect.left - parseFloat(el.style.left);
  dragOffset.y = e.clientY - rect.top  - parseFloat(el.style.top);
  e.stopPropagation();
}

document.addEventListener('mousemove', e => {
  if (!dragging) return;
  const rect = canvasWrap.getBoundingClientRect();
  const x = e.clientX - rect.left - dragOffset.x;
  const y = e.clientY - rect.top  - dragOffset.y;
  dragging.el.style.left = x + 'px';
  dragging.el.style.top  = y + 'px';

  const node = nodes.find(n => n.id === dragging.id);
  if (node) { node.pos_x = x; node.pos_y = y; }
  renderConnections(currentFilter === 'all' ? nodes : nodes.filter(n => n.node_type === currentFilter));
});

document.addEventListener('mouseup', async () => {
  if (!dragging) return;
  const node = nodes.find(n => n.id === dragging.id);
  if (node) {
    await fetch(`/api/nodes/${node.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pos_x: node.pos_x, pos_y: node.pos_y })
    });
  }
  setTimeout(() => { dragging = null; }, 50);
});

// ── Modal ─────────────────────────────────────────────────────────────────────
function openNewSeedModal(parentId = null) {
  selectedType = 'positive';
  document.getElementById('inputTitle').value = '';
  document.getElementById('inputDate').value  = new Date().toISOString().split('T')[0];
  document.getElementById('inputDesc').value  = '';

  // Populate parent dropdown
  const sel = document.getElementById('inputParent');
  sel.innerHTML = '<option value="">— No parent node —</option>';
  nodes.forEach(n => {
    const opt = document.createElement('option');
    opt.value = n.id;
    opt.textContent = n.title;
    if (n.id === parentId) opt.selected = true;
    sel.appendChild(opt);
  });

  document.querySelectorAll('.type-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.type === selectedType);
  });

  modalOverlay.style.display = 'flex';
}

function openEditModal(node) {
  selectedType = node.node_type;
  document.getElementById('inputTitle').value = node.title;
  document.getElementById('inputDate').value  = node.date;
  document.getElementById('inputDesc').value  = node.description || '';

  document.querySelectorAll('.type-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.type === selectedType);
  });

  modalOverlay.style.display = 'flex';
  document.getElementById('btnPlant').textContent = 'Save Changes →';
  document.getElementById('btnPlant').onclick = async () => {
    await fetch(`/api/nodes/${node.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title:       document.getElementById('inputTitle').value,
        date:        document.getElementById('inputDate').value,
        node_type:   selectedType,
        description: document.getElementById('inputDesc').value,
      })
    });
    closeModal();
    await loadAll();
    selectNode(node.id);
  };
}

function closeModal() {
  modalOverlay.style.display = 'none';
  document.getElementById('btnPlant').textContent = 'Plant Seed →';
  document.getElementById('btnPlant').onclick = plantSeed;
}

async function plantSeed() {
  const title = document.getElementById('inputTitle').value.trim();
  if (!title) { alert('Please enter a title.'); return; }

  const canvas = canvasWrap.getBoundingClientRect();
  const body = {
    title,
    date:        document.getElementById('inputDate').value,
    node_type:   selectedType,
    description: document.getElementById('inputDesc').value,
    parent_id:   document.getElementById('inputParent').value || null,
    pos_x:       100 + Math.random() * (canvas.width  - 250),
    pos_y:       100 + Math.random() * (canvas.height - 200),
  };

  await fetch('/api/nodes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  closeModal();
  await loadAll();
}

async function deleteNode(id) {
  if (!confirm('Delete this node and all its connections?')) return;
  await fetch(`/api/nodes/${id}`, { method: 'DELETE' });
  activeNodeId = null;
  detailEmpty.style.display   = 'flex';
  detailContent.style.display = 'none';
  await loadAll();
}

// ── Replay Timeline ───────────────────────────────────────────────────────────
async function replayTimeline() {
  const sorted = [...nodes].sort((a, b) => new Date(a.date) - new Date(b.date));
  nodesLayer.innerHTML = '';
  connectLayer.innerHTML = '';

  for (let i = 0; i < sorted.length; i++) {
    await new Promise(r => setTimeout(r, 600));
    const subset = sorted.slice(0, i + 1);
    renderNodes(subset);
    renderConnections(subset);
  }
}

// ── Stats ─────────────────────────────────────────────────────────────────────
function updateStats() {
  document.getElementById('countAll').textContent      = nodes.length;
  document.getElementById('countPositive').textContent = nodes.filter(n => n.node_type === 'positive').length;
  document.getElementById('countNegative').textContent = nodes.filter(n => n.node_type === 'negative').length;
  document.getElementById('countNeutral').textContent  = nodes.filter(n => n.node_type === 'neutral').length;
}

// ── Bind Events ───────────────────────────────────────────────────────────────
function bindEvents() {
  document.getElementById('btnNewSeed').onclick  = () => openNewSeedModal();
  document.getElementById('btnPlant').onclick    = plantSeed;
  document.getElementById('btnCancel').onclick   = closeModal;
  document.getElementById('modalClose').onclick  = closeModal;
  document.getElementById('btnReplay').onclick   = replayTimeline;
  modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });

  document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedType = btn.dataset.type;
      document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.querySelectorAll('.nav-item[data-filter]').forEach(item => {
    item.addEventListener('click', () => {
      currentFilter = item.dataset.filter;
      document.querySelectorAll('.nav-item[data-filter]').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      render();
    });
  });
}

// ── Stars ─────────────────────────────────────────────────────────────────────
function generateStars() {
  const el = document.getElementById('stars');
  if (!el) return;
  for (let i = 0; i < 70; i++) {
    const s = document.createElement('div');
    s.className = 'star';
    s.style.cssText = `left:${Math.random()*100}%;top:${Math.random()*100}%;width:${Math.random()*1.5+0.5}px;height:${Math.random()*1.5+0.5}px;opacity:${Math.random()*0.35+0.05};animation-delay:${Math.random()*3}s`;
    el.appendChild(s);
  }
}
