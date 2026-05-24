import { getTransactionsByDate, getAllCategories, deleteTransaction } from '../db.js';
import { fmt, getCurrentMonthRange, formatDate } from '../utils.js';
import { navigate, openModal, closeModal } from '../router.js';

export async function renderDashboard(container) {
  const { start, end } = getCurrentMonthRange();
  const [txs, cats] = await Promise.all([
    getTransactionsByDate(start, end),
    getAllCategories(),
  ]);

  const catMap = Object.fromEntries(cats.map(c => [c.id, c]));
  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  const now = new Date();
  const monthLabel = now.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  const recent = [...txs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);

  container.innerHTML = `
    <div class="page dashboard-page">
      <div class="page-header">
        <div>
          <div class="month-label">${monthLabel}</div>
          <div class="balance-amount">${fmt(balance)}</div>
        </div>
        <h1>Финансы</h1>
      </div>

      <div class="summary-cards">
        <div class="summary-card income-card">
          <div class="summary-icon">↑</div>
          <div class="summary-info">
            <div class="summary-label">Доходы</div>
            <div class="summary-amount income">${fmt(income)}</div>
          </div>
        </div>
        <div class="summary-card expense-card">
          <div class="summary-icon">↓</div>
          <div class="summary-info">
            <div class="summary-label">Расходы</div>
            <div class="summary-amount expense">${fmt(expense)}</div>
          </div>
        </div>
      </div>

      <div class="section-header">
        <h2>Последние операции</h2>
      </div>

      ${recent.length === 0
        ? `<div class="empty-state">
             <div class="empty-icon">💸</div>
             <p>Нет операций в этом месяце</p>
             <button class="btn-primary" id="add-first-btn" style="max-width:200px">Добавить</button>
           </div>`
        : `<div class="transactions-list">
             ${recent.map(t => txRow(t, catMap)).join('')}
           </div>`
      }
    </div>`;

  container.querySelector('#add-first-btn')?.addEventListener('click', () => navigate('add'));

  container.querySelectorAll('.tx-delete').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      confirmDelete(btn.dataset.id, container);
    });
  });
}

function txRow(t, catMap) {
  const cat = catMap[t.categoryId];
  const sub = cat?.subcategories?.find(s => s.id === t.subcategoryId);
  const sign = t.type === 'income' ? '+' : '−';
  return `
    <div class="transaction-item">
      <div class="tx-icon">${cat?.emoji ?? '💰'}</div>
      <div class="tx-info">
        <div class="tx-name">${cat?.name ?? 'Неизвестно'}${sub ? ` · ${sub.name}` : ''}</div>
        <div class="tx-date">${formatDate(t.date)}</div>
        ${t.note ? `<div class="tx-note">${t.note}</div>` : ''}
      </div>
      <div class="tx-right">
        <div class="tx-amount ${t.type}">${sign}${fmt(t.amount)}</div>
        <div class="tx-delete" data-id="${t.id}">🗑</div>
      </div>
    </div>`;
}

function confirmDelete(id, container) {
  openModal(`
    <div class="modal-handle"></div>
    <div class="confirm-dialog">
      <div class="empty-icon" style="font-size:2rem;margin-bottom:8px">🗑</div>
      <h2 style="margin-bottom:8px">Удалить операцию?</h2>
      <p>Это действие нельзя отменить.</p>
      <div class="confirm-actions">
        <button class="btn-secondary" id="cancel-del">Отмена</button>
        <button class="btn-danger-solid" id="confirm-del">Удалить</button>
      </div>
    </div>`);

  document.getElementById('cancel-del').addEventListener('click', closeModal);
  document.getElementById('confirm-del').addEventListener('click', async () => {
    await deleteTransaction(id);
    closeModal();
    await renderDashboard(container);
  });
}
