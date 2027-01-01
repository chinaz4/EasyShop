import { api } from '/shared/js/api.js';
import { saveUser } from '/shared/js/session.js';

const PIN_LENGTH = 4;

const staffListEl = document.getElementById('login-staff-list');
const dotsWrapEl = document.getElementById('login-pin-dots');
const dots = [...dotsWrapEl.querySelectorAll('.login-dot')];
const statusEl = document.getElementById('login-status');
const keypadEl = document.getElementById('login-keypad');
const backspaceBtn = document.getElementById('login-backspace-btn');
const confirmBtn = document.getElementById('login-confirm-btn');
const forgotBtn = document.getElementById('login-forgot-btn');

let users = [];
let selectedId = null;
let pin = '';
let isSubmitting = false;

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'ES';
}

function isOwner(user) {
  const role = String(user.role ?? '').toLowerCase();
  return role.includes('owner') || Number(user.id) === 1;
}

function setStatus(message = '', type = '') {
  statusEl.textContent = message;
  statusEl.className = type ? `login-status is-${type}` : 'login-status';
}

function renderDots() {
  dots.forEach((dot, idx) => {
    dot.classList.toggle('is-filled', idx < pin.length);
  });
}

function triggerShake() {
  dotsWrapEl.classList.remove('login-shake');
  void dotsWrapEl.offsetWidth;
  dotsWrapEl.classList.add('login-shake');
}

function setControlsDisabled(disabled) {
  isSubmitting = disabled;
  keypadEl.querySelectorAll('button').forEach((btn) => {
    btn.disabled = disabled;
  });
  staffListEl.querySelectorAll('button').forEach((btn) => {
    btn.disabled = disabled;
  });
}

function renderStaffCards() {
  staffListEl.innerHTML = '';

  users.forEach((user) => {
    const id = Number(user.id);
    const selected = id === selectedId;
    const owner = isOwner(user);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `login-staff-card${selected ? ' is-selected' : ''}`;
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(selected));
    card.dataset.userId = String(id);

    const avatar = document.createElement('div');
    avatar.className = `login-avatar ${owner ? 'login-avatar--owner' : 'login-avatar--assistant'}`;
    avatar.textContent = getInitials(user.name);

    const info = document.createElement('div');
    info.className = 'login-staff-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'login-staff-name';
    nameEl.textContent = user.name;

    const roleEl = document.createElement('div');
    roleEl.className = 'login-staff-role';
    roleEl.textContent = owner ? 'Owner · sees all money' : 'Assistant · records sales and stock';

    const check = document.createElement('div');
    check.className = 'login-check';
    check.setAttribute('aria-hidden', 'true');
    check.textContent = '✓';

    info.append(nameEl, roleEl);
    card.append(avatar, info, check);

    card.addEventListener('click', () => {
      if (isSubmitting) return;
      selectedId = id;
      pin = '';
      renderDots();
      setStatus('');
      renderStaffCards();
    });

    staffListEl.appendChild(card);
  });
}

async function submitLogin() {
  if (isSubmitting) return;

  if (selectedId === null) {
    setStatus('Select who is at the counter first.', 'error');
    return;
  }

  if (pin.length < PIN_LENGTH) {
    setStatus(`Enter all ${PIN_LENGTH} PIN digits.`, 'error');
    return;
  }

  setControlsDisabled(true);
  setStatus('Checking PIN…');

  try {
    const user = await api.post('/login', { userId: Number(selectedId), pin });
    saveUser(user);
    location.assign('/home/');
  } catch (error) {
    setStatus(error?.message || 'Incorrect PIN. Try again.', 'error');
    pin = '';
    renderDots();
    triggerShake();
    setControlsDisabled(false);
  }
}

function appendDigit(digit) {
  if (isSubmitting || pin.length >= PIN_LENGTH) return;
  pin += digit;
  setStatus('');
  renderDots();
  if (pin.length === PIN_LENGTH) {
    void submitLogin();
  }
}

function removeDigit() {
  if (isSubmitting || pin.length === 0) return;
  pin = pin.slice(0, -1);
  setStatus('');
  renderDots();
}

keypadEl.addEventListener('click', (event) => {
  const btn = event.target.closest('button');
  if (!btn) return;

  if (btn.dataset.digit) {
    appendDigit(btn.dataset.digit);
  } else if (btn === backspaceBtn) {
    removeDigit();
  } else if (btn === confirmBtn) {
    void submitLogin();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  if (/^[0-9]$/.test(event.key)) {
    event.preventDefault();
    appendDigit(event.key);
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    removeDigit();
  } else if (event.key === 'Enter') {
    if (event.target.closest('.login-staff-card, .login-forgot-btn')) return;
    event.preventDefault();
    void submitLogin();
  }
});

forgotBtn.addEventListener('click', () => {
  setStatus('PIN resets are handled by the shop owner.', 'ok');
});

async function init() {
  setControlsDisabled(true);
  setStatus('Loading staff…');

  try {
    const response = await api.get('/users');
    users = Array.isArray(response) ? response : (response?.users ?? []);
    if (users.length > 0) {
      selectedId = Number(users[0].id);
      renderStaffCards();
      setStatus('');
    } else {
      setStatus('No staff accounts found.', 'error');
    }
  } catch (error) {
    setStatus(error?.message || 'Could not load staff list.', 'error');
  } finally {
    setControlsDisabled(false);
  }
}

void init();

window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});
