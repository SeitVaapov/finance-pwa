const DB_NAME = 'finance-pwa';
const DB_VERSION = 1;

let _db = null;

export function openDB() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('categories')) {
        const s = db.createObjectStore('categories', { keyPath: 'id' });
        s.createIndex('type', 'type');
      }
      if (!db.objectStoreNames.contains('transactions')) {
        const s = db.createObjectStore('transactions', { keyPath: 'id' });
        s.createIndex('date', 'date');
        s.createIndex('categoryId', 'categoryId');
        s.createIndex('type', 'type');
      }
    };

    req.onsuccess = e => { _db = e.target.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}

function store(name, mode = 'readonly') {
  return _db.transaction(name, mode).objectStore(name);
}

function p(req) {
  return new Promise((res, rej) => {
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

// ── Categories ──────────────────────────────────────────────
export const getAllCategories = () => p(store('categories').getAll());

export const getCategoriesByType = type =>
  p(store('categories').index('type').getAll(type));

export const getCategoryById = id => p(store('categories').get(id));

export function saveCategory(cat) {
  const s = store('categories', 'readwrite');
  if (!cat.id) {
    cat = { ...cat, id: crypto.randomUUID() };
    return p(s.add(cat)).then(() => cat);
  }
  return p(s.put(cat)).then(() => cat);
}

export const deleteCategory = id => p(store('categories', 'readwrite').delete(id));

// ── Transactions ─────────────────────────────────────────────
export const getAllTransactions = () => p(store('transactions').getAll());

export function getTransactionsByDate(startDate, endDate) {
  const range = IDBKeyRange.bound(startDate, endDate);
  return p(store('transactions').index('date').getAll(range));
}

export function saveTransaction(tx) {
  const s = store('transactions', 'readwrite');
  if (!tx.id) {
    tx = { ...tx, id: crypto.randomUUID() };
    return p(s.add(tx)).then(() => tx);
  }
  return p(s.put(tx)).then(() => tx);
}

export const deleteTransaction = id => p(store('transactions', 'readwrite').delete(id));

// ── Seed defaults ────────────────────────────────────────────
export async function seedDefaults() {
  const existing = await getAllCategories();
  if (existing.length > 0) return;

  const defaults = [
    { type: 'income', name: 'Зарплата', emoji: '💰',
      subcategories: [{ id: crypto.randomUUID(), name: 'Основная' }, { id: crypto.randomUUID(), name: 'Премия' }] },
    { type: 'income', name: 'Фриланс', emoji: '💻',
      subcategories: [{ id: crypto.randomUUID(), name: 'Проект' }, { id: crypto.randomUUID(), name: 'Консультация' }] },
    { type: 'income', name: 'Инвестиции', emoji: '📈',
      subcategories: [{ id: crypto.randomUUID(), name: 'Дивиденды' }, { id: crypto.randomUUID(), name: 'Продажа активов' }] },
    { type: 'income', name: 'Прочие доходы', emoji: '🎁', subcategories: [] },
    { type: 'expense', name: 'Продукты', emoji: '🛒',
      subcategories: [{ id: crypto.randomUUID(), name: 'Супермаркет' }, { id: crypto.randomUUID(), name: 'Рынок' }] },
    { type: 'expense', name: 'Транспорт', emoji: '🚗',
      subcategories: [{ id: crypto.randomUUID(), name: 'Такси' }, { id: crypto.randomUUID(), name: 'Общественный' }, { id: crypto.randomUUID(), name: 'Бензин' }] },
    { type: 'expense', name: 'ЖКХ', emoji: '🏠',
      subcategories: [{ id: crypto.randomUUID(), name: 'Аренда' }, { id: crypto.randomUUID(), name: 'Коммунальные' }] },
    { type: 'expense', name: 'Рестораны', emoji: '🍕',
      subcategories: [{ id: crypto.randomUUID(), name: 'Обед' }, { id: crypto.randomUUID(), name: 'Ужин' }, { id: crypto.randomUUID(), name: 'Кофе' }] },
    { type: 'expense', name: 'Здоровье', emoji: '💊',
      subcategories: [{ id: crypto.randomUUID(), name: 'Аптека' }, { id: crypto.randomUUID(), name: 'Врач' }] },
    { type: 'expense', name: 'Одежда', emoji: '👔', subcategories: [] },
    { type: 'expense', name: 'Развлечения', emoji: '🎮',
      subcategories: [{ id: crypto.randomUUID(), name: 'Кино' }, { id: crypto.randomUUID(), name: 'Игры' }, { id: crypto.randomUUID(), name: 'Подписки' }] },
    { type: 'expense', name: 'Прочее', emoji: '📦', subcategories: [] },
  ];

  for (const cat of defaults) await saveCategory(cat);
}
