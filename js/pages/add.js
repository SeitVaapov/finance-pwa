import { getCategoriesByType, saveTransaction } from '../db.js';
import { todayISO } from '../utils.js';
import { navigate } from '../router.js';

export async function renderAdd(container, params = {}) {
  let type = params.type || 'expense';
  let selectedCatId = null;
  let selectedSubId = null;

  async function rebuild() {
    const cats = await getCategoriesByType(type);

    container.innerHTML = `
      <div class="page add-page">
        <div class="page-header">
          <h1>Новая операция</h1>
        </div>
        <div class="add-form">

          <div class="form-section">
            <div class="type-toggle">
              <button class="type-toggle-btn ${type === 'income' ? 'active-income' : ''}" data-t="income">💚 Доход</button>
              <button class="type-toggle-btn ${type === 'expense' ? 'active-expense' : ''}" data-t="expense">❤️ Расход</button>
            </div>
          </div>

          <div class="form-section">
            <div class="form-label">Категория</div>
            <div class="categories-grid" id="cat-grid">
              ${cats.map(c => `
                <div class="cat-item ${selectedCatId === c.id ? (type === 'income' ? 'selected-income' : 'selected-expense') : ''}"
                     data-id="${c.id}">
                  <span class="cat-emoji">${c.emoji}</span>
                  <span class="cat-name">${c.name}</span>
                </div>`).join('')}
            </div>
          </div>

          <div class="form-section" id="sub-section" style="${selectedCatId ? '' : 'display:none'}">
            <div class="form-label">Подкатегория <span style="font-weight:400;text-transform:none;color:var(--text-3)">(необязательно)</span></div>
            <div class="sub-chips" id="sub-chips"></div>
          </div>

          <div class="form-section">
            <div class="form-label">Сумма</div>
            <div class="amount-input-wrap">
              <span class="currency-symbol">₽</span>
              <input class="amount-input" id="amount-input" type="number" inputmode="decimal"
                     placeholder="0" min="0" step="any">
            </div>
          </div>

          <div class="form-section">
            <div class="form-label">Дата</div>
            <input class="form-input" id="date-input" type="date" value="${todayISO()}">
          </div>

          <div class="form-section">
            <div class="form-label">Заметка <span style="font-weight:400;text-transform:none;color:var(--text-3)">(необязательно)</span></div>
            <input class="form-input" id="note-input" type="text" placeholder="Добавить заметку…" maxlength="100">
          </div>

          <button class="btn-primary" id="save-btn">Сохранить</button>
        </div>
      </div>`;

    // Type toggle
    container.querySelectorAll('.type-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        type = btn.dataset.t;
        selectedCatId = null;
        selectedSubId = null;
        rebuild();
      });
    });

    // Category selection
    container.querySelectorAll('.cat-item').forEach(item => {
      item.addEventListener('click', () => {
        selectedCatId = item.dataset.id;
        selectedSubId = null;
        updateCatUI(cats, selectedCatId, type, container);
        updateSubSection(cats, selectedCatId, container, () => selectedSubId);
      });
    });

    if (selectedCatId) {
      updateSubSection(cats, selectedCatId, container, () => selectedSubId);
    }

    // Save
    container.querySelector('#save-btn').addEventListener('click', async () => {
      const amount = parseFloat(container.querySelector('#amount-input').value);
      const date = container.querySelector('#date-input').value;
      const note = container.querySelector('#note-input').value.trim();

      if (!selectedCatId) return showError(container, 'Выберите категорию');
      if (!amount || amount <= 0) return showError(container, 'Введите сумму');
      if (!date) return showError(container, 'Выберите дату');

      await saveTransaction({ type, categoryId: selectedCatId, subcategoryId: selectedSubId, amount, date, note });
      navigate('dashboard');
    });

    // Sub chip clicks (delegated via closure update)
    setupSubChipDelegation(container, cats, type, () => selectedSubId, v => { selectedSubId = v; });
  }

  await rebuild();
}

function updateCatUI(cats, selectedCatId, type, container) {
  container.querySelectorAll('.cat-item').forEach(item => {
    const sel = item.dataset.id === selectedCatId;
    item.className = `cat-item${sel ? (type === 'income' ? ' selected-income' : ' selected-expense') : ''}`;
  });
}

function updateSubSection(cats, catId, container, getSubId) {
  const cat = cats.find(c => c.id === catId);
  const sec = container.querySelector('#sub-section');
  const chipsEl = container.querySelector('#sub-chips');
  if (!cat || cat.subcategories.length === 0) {
    sec.style.display = 'none';
    return;
  }
  sec.style.display = '';
  chipsEl.innerHTML = cat.subcategories.map(s =>
    `<div class="sub-chip ${getSubId() === s.id ? 'selected' : ''}" data-sub="${s.id}">${s.name}</div>`
  ).join('');
}

function setupSubChipDelegation(container, cats, type, getSubId, setSubId) {
  container.querySelector('#sub-chips')?.addEventListener('click', e => {
    const chip = e.target.closest('.sub-chip');
    if (!chip) return;
    const id = chip.dataset.sub;
    setSubId(getSubId() === id ? null : id);
    container.querySelectorAll('.sub-chip').forEach(c => c.classList.toggle('selected', c.dataset.sub === getSubId()));
  });
}

function showError(container, msg) {
  let err = container.querySelector('.form-error');
  if (!err) {
    err = document.createElement('div');
    err.className = 'form-error';
    err.style.cssText = 'color:var(--expense);font-size:.875rem;text-align:center;padding:8px;';
    container.querySelector('#save-btn').before(err);
  }
  err.textContent = msg;
  setTimeout(() => err.remove(), 2500);
}
