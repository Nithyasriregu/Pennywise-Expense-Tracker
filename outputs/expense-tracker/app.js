(() => {
  const STORAGE_KEY = 'pennywise-expenses-v1';
  const categories = {
    'Food & dining': { icon: '◒', color: '#9abe72', tint: '#edf4e5' },
    Transport: { icon: '↗', color: '#e9b96c', tint: '#fbf3e6' },
    Shopping: { icon: '◇', color: '#b28bc9', tint: '#f4edf8' },
    'Bills & utilities': { icon: '⌂', color: '#6da9a0', tint: '#e8f3f0' },
    Health: { icon: '✚', color: '#e18e83', tint: '#f9eeeb' },
    Entertainment: { icon: '♫', color: '#829bd0', tint: '#edf0f9' },
    Travel: { icon: '✈', color: '#7eb4cf', tint: '#eaf4f8' },
    Other: { icon: '✳', color: '#a5a99c', tint: '#f1f2ee' }
  };
  const colors = Object.values(categories).map(item => item.color);
  const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
  const $ = id => document.getElementById(id);
  let expenses = loadExpenses();
  let toastTimer;

  function loadExpenses() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.filter(item => item && typeof item.id === 'string' && typeof item.title === 'string' && Number.isFinite(Number(item.amount)) && typeof item.date === 'string') : [];
    } catch { return []; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses)); }
    catch { showToast('Could not save. Your browser storage may be full.'); }
  }
  function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  function dateLabel(date) {
    const d = new Date(`${date}T12:00:00`);
    return Number.isNaN(d.getTime()) ? date : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  }
  function showToast(message) {
    const toast = $('toast'); toast.textContent = message; toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
  }
  function safeText(value) {
    const span = document.createElement('span'); span.textContent = value; return span.innerHTML;
  }
  function selectedMonth() { return $('month-filter').value || localDateString().slice(0, 7); }
  function render() {
    const month = selectedMonth();
    const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
    const monthly = expenses.filter(item => item.date.startsWith(month));
    $('total-spending').textContent = money.format(total);
    $('month-spending').textContent = money.format(monthly.reduce((sum, item) => sum + Number(item.amount), 0));
    $('expense-count').textContent = String(expenses.length);
    const parsedMonth = new Date(`${month}-15T12:00:00`);
    $('month-label').textContent = Number.isNaN(parsedMonth.getTime()) ? 'Your selected month' : `Spending in ${new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(parsedMonth)}`;
    $('donut-total').textContent = money.format(monthly.reduce((sum, item) => sum + Number(item.amount), 0));
    const filtered = $('month-filter').value
      ? expenses.filter(item => item.date.startsWith($('month-filter').value))
      : expenses;
    const ordered = [...filtered].sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
    $('showing-count').textContent = `Showing ${ordered.length} ${ordered.length === 1 ? 'expense' : 'expenses'}`;
    $('clear-filter').classList.toggle('visible', Boolean($('month-filter').value));
    renderExpenses(ordered);
    renderCategories(monthly);
  }
  function renderExpenses(items) {
    const list = $('expense-list');
    if (!items.length) {
      list.innerHTML = `<div class="empty-state"><div class="empty-art">↗</div><strong>${$('month-filter').value ? 'Nothing logged this month yet' : 'A fresh start'}</strong><p>${$('month-filter').value ? 'Try another month or add your first expense.' : 'Add your first expense and start seeing the bigger picture.'}</p><button type="button" id="empty-add">＋ Add an expense</button></div>`;
      $('empty-add').addEventListener('click', openDialog);
      return;
    }
    list.innerHTML = items.map(item => {
      const category = categories[item.category] || categories.Other;
      return `<div class="expense-row"><div class="expense-main"><span class="category-icon" style="background:${category.tint};color:${category.color}">${category.icon}</span><div class="expense-copy"><div class="expense-title" title="${safeText(item.title)}">${safeText(item.title)}</div><div class="expense-category">${safeText(item.category || 'Other')}</div></div></div><span class="category-pill">${safeText(item.category || 'Other')}</span><span class="expense-date">${safeText(dateLabel(item.date))}</span><span class="expense-amount">${money.format(Number(item.amount))}</span><button class="delete-button" type="button" data-delete="${safeText(item.id)}" aria-label="Delete ${safeText(item.title)}" title="Delete expense">×</button></div>`;
    }).join('');
    list.querySelectorAll('[data-delete]').forEach(button => button.addEventListener('click', () => {
      const expense = expenses.find(item => item.id === button.dataset.delete);
      expenses = expenses.filter(item => item.id !== button.dataset.delete);
      save(); render(); if (expense) showToast('Expense deleted');
    }));
  }
  function renderCategories(items) {
    const totals = {};
    items.forEach(item => { const key = categories[item.category] ? item.category : 'Other'; totals[key] = (totals[key] || 0) + Number(item.amount); });
    const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    const sum = entries.reduce((acc, entry) => acc + entry[1], 0);
    let cursor = 0;
    const segments = entries.map(([name, amount]) => {
      const start = cursor; cursor += (amount / (sum || 1)) * 360;
      return `${categories[name].color} ${start}deg ${cursor}deg`;
    });
    $('category-donut').style.background = entries.length ? `conic-gradient(${segments.join(',')})` : 'conic-gradient(#dce8cf 0deg 360deg)';
    $('category-list').innerHTML = entries.length ? entries.map(([name, amount]) => `<div class="category-item"><span class="legend-dot" style="background:${categories[name].color}"></span><span class="cat-name">${safeText(name)}</span><span class="cat-amount">${money.format(amount)}</span></div>`).join('') : '<div class="category-item"><span class="legend-dot" style="background:#dce8cf"></span><span class="cat-name">No expenses yet</span><span class="cat-amount">—</span></div>';
  }
  function openDialog() {
    $('expense-date').value = localDateString();
    $('expense-dialog').showModal();
    $('expense-title').focus();
  }
  $('open-form').addEventListener('click', openDialog);
  $('close-form').addEventListener('click', () => $('expense-dialog').close());
  $('cancel-form').addEventListener('click', () => $('expense-dialog').close());
  $('expense-dialog').addEventListener('click', event => { if (event.target === $('expense-dialog')) $('expense-dialog').close(); });
  $('expense-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get('amount'));
    if (!Number.isFinite(amount) || amount <= 0) { $('expense-amount').focus(); return; }
    expenses.push({ id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, title: String(form.get('title')).trim(), amount, category: String(form.get('category')), date: String(form.get('date')) });
    save();
    const date = String(form.get('date'));
    $('expense-dialog').close(); event.currentTarget.reset();
    if (date.slice(0, 7) !== $('month-filter').value && date.slice(0, 7) !== selectedMonth()) $('month-filter').value = date.slice(0, 7);
    render(); showToast('Expense added');
  });
  $('month-filter').addEventListener('change', render);
  $('clear-filter').addEventListener('click', () => { $('month-filter').value = ''; render(); });
  $('today-label').textContent = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date());
  $('month-filter').value = localDateString().slice(0, 7);
  render();
})();
