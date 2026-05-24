import { getTransactionsByDate, getAllCategories } from '../db.js';
import { getMonthRange, getPastMonths, getNextMonthName, fmt } from '../utils.js';

export async function renderForecast(container) {
  container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  const cats = await getAllCategories();
  const catMap = Object.fromEntries(cats.map(c => [c.id, c]));

  const months = getPastMonths(3); // [month-3, month-2, month-1]
  const weights = [1, 2, 3];       // older = lower weight

  // Weighted totals per category
  const incW = {}, incWsum = {};
  const expW = {}, expWsum = {};

  for (let i = 0; i < months.length; i++) {
    const w = weights[i];
    const { start, end } = getMonthRange(months[i].year, months[i].month);
    const txs = await getTransactionsByDate(start, end);
    txs.forEach(t => {
      const id = t.categoryId;
      if (t.type === 'income') {
        incW[id] = (incW[id] || 0) + t.amount * w;
        incWsum[id] = (incWsum[id] || 0) + w;
      } else {
        expW[id] = (expW[id] || 0) + t.amount * w;
        expWsum[id] = (expWsum[id] || 0) + w;
      }
    });
  }

  const incItems = Object.entries(incW)
    .map(([id, total]) => ({ cat: catMap[id], amount: Math.round(total / incWsum[id]) }))
    .filter(x => x.cat)
    .sort((a, b) => b.amount - a.amount);

  const expItems = Object.entries(expW)
    .map(([id, total]) => ({ cat: catMap[id], amount: Math.round(total / expWsum[id]) }))
    .filter(x => x.cat)
    .sort((a, b) => b.amount - a.amount);

  const totalInc = incItems.reduce((s, x) => s + x.amount, 0);
  const totalExp = expItems.reduce((s, x) => s + x.amount, 0);
  const nextMonth = getNextMonthName();

  const noData = incItems.length === 0 && expItems.length === 0;

  container.innerHTML = `
    <div class="page forecast-page">
      <div class="page-header"><h1>Прогноз</h1></div>
      <div class="forecast-subtitle">На ${nextMonth}</div>

      ${noData ? `
        <div class="empty-state">
          <div class="empty-icon">🔮</div>
          <p>Недостаточно данных для прогноза.<br>Добавьте операции за несколько месяцев.</p>
        </div>` : `

        <div class="forecast-summary">
          <div class="forecast-card">
            <div class="forecast-card-label">Доходы</div>
            <div class="forecast-card-amount income">${fmt(totalInc)}</div>
          </div>
          <div class="forecast-card">
            <div class="forecast-card-label">Расходы</div>
            <div class="forecast-card-amount expense">${fmt(totalExp)}</div>
          </div>
        </div>

        ${incItems.length > 0 ? `
          <div class="forecast-section-title">Доходы по категориям</div>
          <div class="forecast-section-wrap">
            ${incItems.map(x => forecastRow(x, 'income')).join('')}
          </div>` : ''}

        ${expItems.length > 0 ? `
          <div class="forecast-section-title">Расходы по категориям</div>
          <div class="forecast-section-wrap">
            ${expItems.map(x => forecastRow(x, 'expense')).join('')}
          </div>` : ''}

        <div class="algo-note">
          💡 Прогноз рассчитан методом взвешенного скользящего среднего за последние 3 месяца.
          Более поздние месяцы имеют больший вес (1:2:3).
        </div>`}
    </div>`;
}

function forecastRow({ cat, amount }, type) {
  return `
    <div class="forecast-item">
      <div class="forecast-cat-emoji">${cat.emoji}</div>
      <div class="forecast-cat-name">${cat.name}</div>
      <div class="forecast-cat-amount ${type}">${fmt(amount)}</div>
    </div>`;
}
