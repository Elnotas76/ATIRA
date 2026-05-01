const EMOJIS = ['🌿','🌸','🌊','🏔️','🌅','🎉','🍂','⭐','🌙','🎶','🍕','🌈','🐾','🌻','🦋','🎸','🏖️','🎂','🚀','❤️'];
let currentUser = null;
let selectedEmoji = EMOJIS[7];

// INIT
async function init() {
  try {
    const res = await fetch('/api/me');
    if (res.ok) {
      currentUser = await res.json();
      showApp();
    } else {
      checkRegistrations();
      showAuth();
    }
  } catch (e) { showAuth(); }
}

async function checkRegistrations() {
  const res = await fetch('/api/users-count');
  const { count } = await res.json();
  const info = document.getElementById('reg-info');
  if (count === 0) info.textContent = 'Sois los primeros. Registraos los dos (máx. 2 cuentas).';
  else if (count === 1) info.textContent = 'Ya hay una cuenta. Crea la segunda.';
  else info.style.display = 'none';
}

function showAuth() {
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
}
function showApp() {
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  document.getElementById('hdr-user').textContent = 'Hola, ' + currentUser.display_name + ' 👋';
  buildEmojiPicker();
  loadAll();
}

function showAuthTab(t) {
  document.getElementById('login-form').style.display = t === 'login' ? 'block' : 'none';
  document.getElementById('register-form').style.display = t === 'register' ? 'block' : 'none';
  document.querySelectorAll('.atab').forEach((b,i) => b.classList.toggle('active', (i===0&&t==='login')||(i===1&&t==='register')));
  if (t === 'register') checkRegistrations();
}

// AUTH
async function doLogin() {
  const username = document.getElementById('l-user').value.trim();
  const password = document.getElementById('l-pass').value;
  const err = document.getElementById('l-err');
  if (!username || !password) { err.textContent = 'Rellena todos los campos'; return; }
  const res = await fetch('/api/login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({username, password}) });
  const data = await res.json();
  if (res.ok) { currentUser = data; currentUser.display_name = data.display_name; showApp(); }
  else err.textContent = data.error;
}

async function doRegister() {
  const display_name = document.getElementById('r-name').value.trim();
  const username = document.getElementById('r-user').value.trim();
  const password = document.getElementById('r-pass').value;
  const err = document.getElementById('r-err');
  if (!display_name || !username || !password) { err.textContent = 'Rellena todos los campos'; return; }
  const res = await fetch('/api/register', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({display_name, username, password}) });
  const data = await res.json();
  if (res.ok) { err.style.color = 'green'; err.textContent = 'Cuenta creada. Entra ahora.'; showAuthTab('login'); }
  else err.textContent = data.error;
}

async function doLogout() {
  await fetch('/api/logout', { method: 'POST' });
  currentUser = null;
  showAuth();
}

// NAV
function tab(id, el) {
  document.querySelectorAll('.sec').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.ntab').forEach(t => t.classList.remove('active'));
  document.getElementById('s-' + id).classList.add('active');
  el.classList.add('active');
  if (id === 'msgs') { loadMensajes(); setTimeout(scrollMsgs, 100); }
}

function toggleForm(id) {
  document.getElementById(id).classList.toggle('open');
}

function loadAll() {
  loadNotas(); loadCompra(); loadEventos(); loadMensajes(); loadRecuerdos();
}

// NOTAS
async function loadNotas() {
  const data = await api('/api/notas');
  const el = document.getElementById('notas-list');
  if (!data.length) { el.innerHTML = '<p class="empty">No hay notas aún</p>'; return; }
  el.innerHTML = data.map(n => `
    <div class="nota-card">
      <div class="nota-title">${esc(n.title)}</div>
      ${n.body ? `<div class="nota-body">${esc(n.body)}</div>` : ''}
      <div class="nota-footer">
        <span class="nota-meta">${n.author} · ${fmtDate(n.created_at)}</span>
        <button class="del-btn" onclick="delNota(${n.id})">×</button>
      </div>
    </div>`).join('');
}

async function addNota() {
  const title = document.getElementById('n-title').value.trim();
  const body = document.getElementById('n-body').value.trim();
  if (!title) return;
  await api('/api/notas', 'POST', { title, body });
  document.getElementById('n-title').value = '';
  document.getElementById('n-body').value = '';
  document.getElementById('nform').classList.remove('open');
  loadNotas();
}

async function delNota(id) {
  await api('/api/notas/' + id, 'DELETE');
  loadNotas();
}

// COMPRA
async function loadCompra() {
  const data = await api('/api/compra');
  const el = document.getElementById('compra-list');
  const em = document.getElementById('c-empty');
  if (!data.length) { el.innerHTML = ''; em.style.display = 'block'; return; }
  em.style.display = 'none';
  el.innerHTML = data.map(i => `
    <li class="compra-item${i.done ? ' done' : ''}">
      <div class="chk${i.done ? ' on' : ''}" onclick="togCompra(${i.id}, ${i.done})"></div>
      <span class="c-text">${esc(i.text)}</span>
      <span class="c-author">${i.author}</span>
      <button class="del-btn" onclick="delCompra(${i.id})">×</button>
    </li>`).join('');
}

async function addCompra() {
  const text = document.getElementById('c-text').value.trim();
  if (!text) return;
  await api('/api/compra', 'POST', { text });
  document.getElementById('c-text').value = '';
  loadCompra();
}

async function togCompra(id, done) {
  await api('/api/compra/' + id, 'PATCH', { done: !done });
  loadCompra();
}

async function delCompra(id) {
  await api('/api/compra/' + id, 'DELETE');
  loadCompra();
}

// EVENTOS
async function loadEventos() {
  const data = await api('/api/eventos');
  const el = document.getElementById('eventos-list');
  const em = document.getElementById('e-empty');
  if (!data.length) { el.innerHTML = ''; em.style.display = 'block'; return; }
  em.style.display = 'none';
  el.innerHTML = data.map(e => {
    const d = new Date(e.date + 'T00:00:00');
    return `<div class="ev-item">
      <div class="ev-date"><div class="ev-day">${d.getDate()}</div><div class="ev-mon">${d.toLocaleString('es-ES',{month:'short'})}</div></div>
      <div style="flex:1;"><div class="ev-title">${esc(e.title)}</div><div class="ev-author">${e.author}</div></div>
      <button class="del-btn" onclick="delEvento(${e.id})">×</button>
    </div>`;
  }).join('');
}

async function addEvento() {
  const title = document.getElementById('e-title').value.trim();
  const date = document.getElementById('e-date').value;
  if (!title || !date) return;
  await api('/api/eventos', 'POST', { title, date });
  document.getElementById('e-title').value = '';
  document.getElementById('e-date').value = '';
  loadEventos();
}

async function delEvento(id) {
  await api('/api/eventos/' + id, 'DELETE');
  loadEventos();
}

// MENSAJES
async function loadMensajes() {
  const data = await api('/api/mensajes');
  const el = document.getElementById('msgs-list');
  if (!data.length) { el.innerHTML = '<p class="empty">Empezad a escribiros 💬</p>'; return; }
  el.innerHTML = data.map(m => {
    const isMe = m.author === currentUser.username;
    return `<div class="msg-wrap ${isMe ? 'msg-me' : 'msg-other'}">
      <div class="msg-meta">${isMe ? 'Tú' : esc(m.display_name)} · ${fmtTime(m.created_at)}</div>
      <div class="bubble ${isMe ? 'bubble-me' : 'bubble-other'}">${esc(m.text)}</div>
    </div>`;
  }).join('');
  scrollMsgs();
}

function scrollMsgs() {
  const el = document.getElementById('msgs-list');
  if (el) el.scrollTop = el.scrollHeight;
}

async function addMensaje() {
  const text = document.getElementById('m-text').value.trim();
  if (!text) return;
  await api('/api/mensajes', 'POST', { text });
  document.getElementById('m-text').value = '';
  loadMensajes();
}

// RECUERDOS
function buildEmojiPicker() {
  const el = document.getElementById('emoji-picker');
  el.innerHTML = EMOJIS.map(e => `<button class="ep-btn${e===selectedEmoji?' selected':''}" onclick="selectEmoji('${e}',this)">${e}</button>`).join('');
}

function selectEmoji(e, btn) {
  selectedEmoji = e;
  document.querySelectorAll('.ep-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
}

async function loadRecuerdos() {
  const data = await api('/api/recuerdos');
  const el = document.getElementById('mem-grid');
  const em = document.getElementById('mem-empty');
  if (!data.length) { el.innerHTML = ''; em.style.display = 'block'; return; }
  em.style.display = 'none';
  el.innerHTML = data.map(m => `
    <div class="mem-card">
      <div class="mem-ph">${m.emoji || '⭐'}</div>
      <div class="mem-body">
        <div class="mem-t">${esc(m.title)}</div>
        <div class="mem-d">${m.date ? fmtDateStr(m.date) : ''} · ${m.author}</div>
      </div>
    </div>`).join('');
}

async function addRecuerdo() {
  const title = document.getElementById('mem-title').value.trim();
  const date = document.getElementById('mem-date').value;
  if (!title) return;
  await api('/api/recuerdos', 'POST', { title, date, emoji: selectedEmoji });
  document.getElementById('mem-title').value = '';
  document.getElementById('mem-date').value = '';
  loadRecuerdos();
}

// HELPERS
async function api(url, method = 'GET', body = null) {
  const opts = { method, headers: {} };
  if (body) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  const res = await fetch(url, opts);
  if (res.status === 401) { showAuth(); return []; }
  return res.json();
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

function fmtDateStr(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Polling para mensajes cada 10s
setInterval(() => {
  const active = document.querySelector('.ntab.active');
  if (active && active.dataset.tab === 'msgs') loadMensajes();
}, 10000);

init();
