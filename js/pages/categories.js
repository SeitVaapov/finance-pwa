import { getAllCategories, saveCategory, deleteCategory } from '../db.js';
import { openModal, closeModal } from '../router.js';

const EMOJIS = ['💰','💵','💳','💻','📱','🏠','🚗','🛒','🍕','🍔','☕','🎮','🎬','✈️','🏋️','💊','👔','🎁','📚','🐶','🔌','🏦','📈','💡','🌿','⚽','🎵','🎨','🏖️','🛍️','📦','🔧','💼','🏫','🚌','⛽','🌍','💎','🎯','🔮'];

export async function renderCategories(container) {
  let activeType = 'income';

  async function rebuild() {
    const allCats = await getAllCategories();
    const cats = allCats.filter(c => c.type === activeType);

    container.innerHTML = `
      <div class="page categories-page">
        <div class="page-header"><h1>Категории</h1></div>

        <div style="padding:0 var(--page-pad) 12px">
          <div class="tab-bar">
            <button class="tab-btn ${activeType === 'income' ? 'active' : ''}" data-type="income">💚 Доходы</button>
            <button class="tab-btn ${activeType === 'expense' ? 'active' : ''}" data-type="expense">❤️ Расходы</button>
          </div>
        </div>

        <div id="cats-list" class="cats-manage-list">
          ${cats.length === 0
            ? `<div style="padding:24px;text-align:center;color:var(--text-2);background:var(--surface);border-radius:var(--radius-sm)">
                 Нет категорий. Добавьте первую!
               </div>`
            : cats.map(c => catRow(c)).join('')}
        </div>

        <button class="add-cat-btn" id="add-cat-btn">＋ Добавить категорию</button>
      </div>`;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => { activeType = btn.dataset.type; rebuild(); });
    });

    container.querySelector('#add-cat-btn').addEventListener('click', () => openAddCatModal(activeType, rebuild));

    container.querySelectorAll('.cat-expand-btn').forEach(btn => {
      btn.addEventListener('click', () => toggleExpand(btn.dataset.id, cats, container, rebuild));
    });

    container.querySelectorAll('.cat-del-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        confirmDeleteCat(btn.dataset.id, rebuild);
      });
    });
  }

  await rebuild();
}

function catRow(c) {
  return `
    <div class="cat-manage-item cat-expand-btn" data-id="${c.id}">
      <div class="cat-manage-emoji">${c.emoji}</div>
      <div class="cat-manage-info">
        <div class="cat-manage-name">${c.name}</div>
        <div class="cat-manage-count">${c.subcategories.length > 0 ? `${c.subcategories.length} подкатег.` : 'Нет подкатегорий'}</div>
      </div>
      <div class="cat-manage-actions">
        <div class="btn-icon cat-del-btn btn-danger" data-id="${c.id}" title="Удалить">🗑</div>
        <div class="btn-icon" style="color:var(--text-3)">›</div>
      </div>
    </div>`;
}

async function toggleExpand(catId, cats, container, rebuild) {
  const cat = cats.find(c => c.id === catId);
  if (!cat) return;

  const existing = container.querySelector(`.subcats-list[data-for="${catId}"]`);
  if (existing) { existing.remove(); return; }

  // Remove any other open
  container.querySelectorAll('.subcats-list').forEach(el => el.remove());

  const row = container.querySelector(`.cat-expand-btn[data-id="${catId}"]`);
  if (!row) return;

  const wrap = document.createElement('div');
  wrap.className = 'subcats-list';
  wrap.dataset.for = catId;
  wrap.innerHTML = renderSubcats(cat);
  row.after(wrap);

  wrap.querySelectorAll('.sub-del').forEach(btn => {
    btn.addEventListener('click', async () => {
      cat.subcategories = cat.subcategories.filter(s => s.id !== btn.dataset.sub);
      await saveCategory(cat);
      await rebuild();
    });
  });

  wrap.querySelector('.subcat-add-input')?.addEventListener('keydown', async e => {
    if (e.key !== 'Enter') return;
    const val = e.target.value.trim();
    if (!val) return;
    cat.subcategories.push({ id: crypto.randomUUID(), name: val });
    await saveCategory(cat);
    await rebuild();
  });

  wrap.querySelector('.sub-add-btn')?.addEventListener('click', async () => {
    const input = wrap.querySelector('.subcat-add-input');
    const val = input?.value.trim();
    if (!val) return;
    cat.subcategories.push({ id: crypto.randomUUID(), name: val });
    await saveCategory(cat);
    await rebuild();
  });
}

function renderSubcats(cat) {
  return `
    ${cat.subcategories.map(s => `
      <div class="subcat-item">
        <span>${s.name}</span>
        <div class="btn-icon sub-del btn-danger" data-sub="${s.id}" style="font-size:.875rem">✕</div>
      </div>`).join('')}
    <div class="subcat-add-form">
      <input class="subcat-add-input" type="text" placeholder="Новая подкатегория…" maxlength="40">
      <button class="btn-secondary sub-add-btn" style="padding:8px 12px;min-height:unset">＋</button>
    </div>`;
}

function openAddCatModal(type, rebuild) {
  let chosenEmoji = type === 'income' ? '💰' : '🛒';

  openModal(`
    <div class="modal-handle"></div>
    <div class="modal-title">Новая категория</div>
    <div style="margin-bottom:14px">
      <div class="form-label" style="margin-bottom:8px">Иконка</div>
      <div class="emoji-picker">
        ${EMOJIS.map(e => `<div class="emoji-option${e === chosenEmoji ? ' selected' : ''}" data-e="${e}">${e}</div>`).join('')}
      </div>
    </div>
    <div class="form-group" style="margin-bottom:20px">
      <label class="form-label">Название</label>
      <input class="form-input" id="new-cat-name" type="text" placeholder="Например: Кафе" maxlength="40" autofocus>
    </div>
    <button class="btn-primary" id="save-cat-btn">Создать</button>`);

  document.querySelectorAll('.emoji-option').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.emoji-option').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      chosenEmoji = opt.dataset.e;
    });
  });

  document.getElementById('save-cat-btn').addEventListener('click', async () => {
    const name = document.getElementById('new-cat-name').value.trim();
    if (!name) return;
    await saveCategory({ type, name, emoji: chosenEmoji, subcategories: [] });
    closeModal();
    await rebuild();
  });
}

function confirmDeleteCat(id, rebuild) {
  openModal(`
    <div class="modal-handle"></div>
    <div class="confirm-dialog">
      <div class="empty-icon" style="font-size:2rem;margin-bottom:8px">🗑</div>
      <h2 style="margin-bottom:8px">Удалить категорию?</h2>
      <p>Операции с этой категорией останутся в истории.</p>
      <div class="confirm-actions">
        <button class="btn-secondary" id="cancel-del">Отмена</button>
        <button class="btn-danger-solid" id="confirm-del">Удалить</button>
      </div>
    </div>`);

  document.getElementById('cancel-del').addEventListener('click', closeModal);
  document.getElementById('confirm-del').addEventListener('click', async () => {
    await deleteCategory(id);
    closeModal();
    await rebuild();
  });
}
