let _navigate = null;

export function setNavigate(fn) { _navigate = fn; }

export function navigate(page, params = {}) {
  if (_navigate) _navigate(page, params);
}

export function openModal(html) {
  const content = document.getElementById('modal-content');
  const overlay = document.getElementById('modal-overlay');
  content.innerHTML = html;
  overlay.classList.remove('hidden');
}

export function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  document.getElementById('modal-content').innerHTML = '';
}
