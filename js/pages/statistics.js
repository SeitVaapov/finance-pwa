import { getTransactionsByDate, getAllCategories } from '../db.js';
import { getMonthRange, getPastMonths, WEEKDAYS, getMonthShort, getCurrentMonthRange } from '../utils.js';

let _charts = {};

function destroyCharts() {
  Object.values(_charts).forEach(c => { try { c.destroy(); } catch (_) {} });
  _charts = {};
}

export async function renderStatistics(container) {
  destroyCharts();

  container.innerHTML = `
    <div class="page statistics-page">
      <div class="page-header"><h1>Статистика</h1></div>
      <div class="period-chips">
        <div class="period-chip active" data-p="month">Текущий месяц</div>
        <div class="period-chip" data-p="3months">3 месяца</div>
        <div class="period-chip" data-p="year">Год</div>
      </div>
      <div id="charts-area" class="charts-area">
        <div class="loading"><div class="spinner"></div></div>
      </div>
    </div>`;

  let activePeriod = 'month';

  async function load(period) {
    activePeriod = period;
    destroyCharts();
    const area = document.getElementById('charts-area');
    if (!area) return;
    area.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    let txs = [], months = [];
    if (period === 'month') {
      const { start, end } = getCurrentMonthRange();
      txs = await getTransactionsByDate(start, end);
      const n = new Date();
      months = [{ year: n.getFullYear(), month: n.getMonth() + 1 }];
    } else if (period === '3months') {
      months = getPastMonths(3);
    } else {
      months = getPastMonths(12);
    }

    if (period !== 'month') {
      const start = getMonthRange(months[0].year, months[0].month).start;
      const end = getMonthRange(months[months.length - 1].year, months[months.length - 1].month).end;
      txs = await getTransactionsByDate(start, end);
    }

    const cats = await getAllCategories();
    const catMap = Object.fromEntries(cats.map(c => [c.id, c]));

    area.innerHTML = `
      <div class="chart-card">
        <h3>По дням недели</h3>
        <div class="chart-wrap"><canvas id="ch-weekday"></canvas></div>
      </div>
      <div class="chart-card">
        <h3>Тренд по месяцам</h3>
        <div class="chart-wrap"><canvas id="ch-monthly"></canvas></div>
      </div>
      <div class="chart-card">
        <h3>Расходы по категориям</h3>
        <div class="chart-wrap"><canvas id="ch-cats"></canvas></div>
      </div>`;

    buildWeekday(txs);
    buildMonthly(txs, months);
    buildCategories(txs, catMap);
  }

  container.querySelectorAll('.period-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      container.querySelectorAll('.period-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      load(chip.dataset.p);
    });
  });

  load('month');
}

const CHART_COLORS = ['#6C63FF','#2ECC71','#E74C3C','#F39C12','#1ABC9C','#9B59B6','#E67E22','#3498DB','#E91E63','#00BCD4','#FF5722','#795548'];

function chartOpts(extra = {}) {
  return {
    responsive: true,
    maintainAspectRatio: true,
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12, font: { size: 12 } } } },
    ...extra,
  };
}

function buildWeekday(txs) {
  const canvas = document.getElementById('ch-weekday');
  if (!canvas || !window.Chart) return;

  const inc = Array(7).fill(0);
  const exp = Array(7).fill(0);
  txs.forEach(t => {
    const d = new Date(t.date + 'T00:00:00').getDay();
    if (t.type === 'income') inc[d] += t.amount;
    else exp[d] += t.amount;
  });

  _charts.weekday = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: WEEKDAYS,
      datasets: [
        { label: 'Доходы', data: inc, backgroundColor: '#2ECC71', borderRadius: 5 },
        { label: 'Расходы', data: exp, backgroundColor: '#E74C3C', borderRadius: 5 },
      ],
    },
    options: chartOpts({
      scales: {
        y: { beginAtZero: true, ticks: { callback: v => v >= 1000 ? `${(v / 1000).toFixed(0)}к` : v } },
      },
    }),
  });
}

function buildMonthly(txs, months) {
  const canvas = document.getElementById('ch-monthly');
  if (!canvas || !window.Chart) return;

  const labels = months.map(m => getMonthShort(m.month));
  const inc = months.map(m => {
    const { start, end } = getMonthRange(m.year, m.month);
    return txs.filter(t => t.type === 'income' && t.date >= start && t.date <= end).reduce((s, t) => s + t.amount, 0);
  });
  const exp = months.map(m => {
    const { start, end } = getMonthRange(m.year, m.month);
    return txs.filter(t => t.type === 'expense' && t.date >= start && t.date <= end).reduce((s, t) => s + t.amount, 0);
  });

  _charts.monthly = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Доходы', data: inc, borderColor: '#2ECC71', backgroundColor: 'rgba(46,204,113,0.1)', tension: 0.3, fill: true, pointRadius: 4 },
        { label: 'Расходы', data: exp, borderColor: '#E74C3C', backgroundColor: 'rgba(231,76,60,0.1)', tension: 0.3, fill: true, pointRadius: 4 },
      ],
    },
    options: chartOpts({
      scales: {
        y: { beginAtZero: true, ticks: { callback: v => v >= 1000 ? `${(v / 1000).toFixed(0)}к` : v } },
      },
    }),
  });
}

function buildCategories(txs, catMap) {
  const canvas = document.getElementById('ch-cats');
  if (!canvas || !window.Chart) return;

  const bycat = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    const name = catMap[t.categoryId]?.name || 'Прочее';
    bycat[name] = (bycat[name] || 0) + t.amount;
  });

  const sorted = Object.entries(bycat).sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0) {
    canvas.parentElement.innerHTML = '<p class="empty-chart">Нет данных о расходах</p>';
    return;
  }

  _charts.cats = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: sorted.map(([n]) => n),
      datasets: [{ data: sorted.map(([, v]) => v), backgroundColor: CHART_COLORS.slice(0, sorted.length), borderWidth: 0 }],
    },
    options: {
      ...chartOpts(),
      cutout: '58%',
      plugins: {
        ...chartOpts().plugins,
        tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${new Intl.NumberFormat('ru-RU').format(ctx.parsed)} ₽` } },
      },
    },
  });
}
