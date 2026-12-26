// Working but plain sign-in, so the other pages can be used from day 1.
// Task L1 replaces it with the picture cards and number pad from the mockup.
import { api } from '/shared/js/api.js';
import { saveUser } from '/shared/js/session.js';

const form = document.querySelector('#login-form');
const userSelect = document.querySelector('#login-user');
const pinInput = document.querySelector('#login-pin');
const message = document.querySelector('#login-message');

function showMessage(text) {
  message.textContent = text;
  message.hidden = false;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.hidden = true;
  try {
    saveUser(await api.post('/login', { userId: Number(userSelect.value), pin: pinInput.value }));
    location.assign('/home/');
  } catch (error) {
    pinInput.value = '';
    showMessage(error.message);
  }
});

try {
  const users = await api.get('/users');
  userSelect.append(...users.map((user) => new Option(user.name, user.id)));
} catch (error) {
  showMessage(error.message);
}
