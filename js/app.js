import { openDB, seedDefaults } from './db.js';
import { setNavigate, closeModal } from './router.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderAdd } from './pages/add.js';
import { renderStatistics } from './pages/statistics.js';
import { renderForecast } from './pages/forecast.js';
import { renderCategories } from './pages/categories.js';

const PAGES = {
  dashboard: renderDashboard,
  add: renderAdd,
  statistics: renderStatistics,
  forecast: renderForecast,
  categories: renderCategories,
};

async function navigate(page, params = {}) {
  document.querySelectorAll('.nav-item').forEach(b =>
    b.classList.toggle('active', b.dataset.page === page)
  );

  const container = document.getElementById('page-content');
  container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
  container.scrollTop = 0;

  try {
    await PAGES[page](container, params);
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <p>Ошибка загрузки страницы</p>
      </div>`;
    console.error(err);
  }
}

async function init() {
  await openDB();
  await seedDefaults();

  setNavigate(navigate);

  document.querySelectorAll('.nav-item').forEach(btn =>
    btn.addEventListener('click', () => navigate(btn.dataset.page))
  );

  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target.id === 'modal-overlay') closeModal();
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  navigate('dashboard');
}

init().catch(console.error);
