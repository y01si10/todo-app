'use strict';

// ===== State =====
const STORAGE_KEY = 'todo-app-v1';

let todos = [];
let currentFilter = 'all';
let activeTagFilter = null;

// ===== localStorage =====
function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    todos = raw ? JSON.parse(raw) : [];
  } catch {
    todos = [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// ===== Todo操作 =====
function addTodo(text, priority, tags) {
  const todo = {
    id: Date.now().toString(),
    text: text.trim(),
    done: false,
    priority,
    tags,
    createdAt: new Date().toISOString(),
  };
  todos.unshift(todo);
  saveTodos();
  render();
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) {
    todo.done = !todo.done;
    saveTodos();
    render();
  }
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  render();
}

function clearCompleted() {
  todos = todos.filter(t => !t.done);
  saveTodos();
  render();
}

// ===== フィルタリング =====
function getFilteredTodos() {
  return todos.filter(todo => {
    const matchesFilter =
      currentFilter === 'all' ||
      (currentFilter === 'active' && !todo.done) ||
      (currentFilter === 'completed' && todo.done);

    const matchesTag =
      !activeTagFilter ||
      todo.tags.includes(activeTagFilter);

    return matchesFilter && matchesTag;
  });
}

// ===== タグ一覧を取得 =====
function getAllTags() {
  const tagSet = new Set();
  todos.forEach(t => t.tags.forEach(tag => tagSet.add(tag)));
  return [...tagSet].sort();
}

// ===== 日付フォーマット =====
function formatDate(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now - d;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1)   return 'たった今';
  if (diffMin < 60)  return `${diffMin}分前`;
  if (diffHour < 24) return `${diffHour}時間前`;
  if (diffDay < 7)   return `${diffDay}日前`;
  return d.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' });
}

// ===== 優先度ラベル =====
function priorityLabel(p) {
  return { high: '高', medium: '中', low: '低' }[p] || p;
}

// ===== DOM =====
const todoList        = document.getElementById('todoList');
const emptyState      = document.getElementById('emptyState');
const todoInput       = document.getElementById('todoInput');
const prioritySelect  = document.getElementById('prioritySelect');
const tagInput        = document.getElementById('tagInput');
const addBtn          = document.getElementById('addBtn');
const filterBtns      = document.querySelectorAll('.filter-btn');
const countAll        = document.getElementById('countAll');
const countActive     = document.getElementById('countActive');
const countCompleted  = document.getElementById('countCompleted');
const footerCount     = document.getElementById('footerCount');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');
const themeToggle     = document.getElementById('themeToggle');
const tagFilterArea   = document.getElementById('tagFilterArea');
const tagFilterList   = document.getElementById('tagFilterList');
const tagClearBtn     = document.getElementById('tagClearBtn');

// ===== レンダリング =====
function render() {
  const filtered = getFilteredTodos();
  const allCount  = todos.length;
  const activeCount    = todos.filter(t => !t.done).length;
  const completedCount = todos.filter(t =>  t.done).length;

  // カウントバッジ更新
  countAll.textContent       = allCount;
  countActive.textContent    = activeCount;
  countCompleted.textContent = completedCount;
  footerCount.textContent    = `残り ${activeCount} 件`;

  // タグフィルターUI更新
  renderTagFilter();

  // リスト更新
  todoList.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  filtered.forEach(todo => {
    const li = document.createElement('li');
    li.className = `todo-item${todo.done ? ' done' : ''}`;
    li.dataset.id = todo.id;
    li.dataset.priority = todo.priority;

    // タグHTML
    const tagsHTML = todo.tags.map(tag =>
      `<span class="tag-chip" data-tag="${escapeHtml(tag)}">#${escapeHtml(tag)}</span>`
    ).join('');

    li.innerHTML = `
      <div class="todo-checkbox" role="checkbox" aria-checked="${todo.done}" aria-label="完了切り替え"></div>
      <div class="todo-body">
        <span class="todo-text">${escapeHtml(todo.text)}</span>
        <div class="todo-meta">
          <span class="priority-badge priority-badge--${todo.priority}">${priorityLabel(todo.priority)}</span>
          ${tagsHTML}
          <span class="todo-date">${formatDate(todo.createdAt)}</span>
        </div>
      </div>
      <button class="delete-btn" aria-label="削除">✕</button>
    `;

    todoList.appendChild(li);
  });
}

function renderTagFilter() {
  const tags = getAllTags();

  if (tags.length === 0) {
    tagFilterArea.hidden = true;
    return;
  }

  tagFilterArea.hidden = false;
  tagFilterList.innerHTML = tags.map(tag => `
    <button class="tag-filter-chip${activeTagFilter === tag ? ' active' : ''}" data-tag="${escapeHtml(tag)}">
      #${escapeHtml(tag)}
    </button>
  `).join('');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ===== 入力処理 =====
function handleAdd() {
  const text = todoInput.value.trim();
  if (!text) {
    todoInput.focus();
    todoInput.classList.add('shake');
    setTimeout(() => todoInput.classList.remove('shake'), 400);
    return;
  }

  const priority = prioritySelect.value;
  const tags = tagInput.value
    .split(',')
    .map(t => t.trim().toLowerCase())
    .filter(t => t.length > 0 && t.length <= 20);

  addTodo(text, priority, tags);
  todoInput.value = '';
  tagInput.value = '';
  todoInput.focus();
}

// ===== イベント: 追加 =====
addBtn.addEventListener('click', handleAdd);

todoInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleAdd();
});

// ===== イベント: リスト操作（イベント委譲） =====
todoList.addEventListener('click', e => {
  const item = e.target.closest('.todo-item');
  if (!item) return;
  const id = item.dataset.id;

  if (e.target.classList.contains('todo-checkbox') ||
      e.target.closest('.todo-checkbox')) {
    toggleTodo(id);
    return;
  }

  if (e.target.classList.contains('delete-btn') ||
      e.target.closest('.delete-btn')) {
    item.style.animation = 'none';
    item.style.opacity = '0';
    item.style.transform = 'translateX(20px)';
    item.style.transition = 'opacity 180ms ease, transform 180ms ease';
    setTimeout(() => deleteTodo(id), 180);
    return;
  }

  if (e.target.classList.contains('tag-chip')) {
    const tag = e.target.dataset.tag;
    activeTagFilter = activeTagFilter === tag ? null : tag;
    render();
    return;
  }
});

// ===== イベント: フィルター =====
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    currentFilter = btn.dataset.filter;
    render();
  });
});

// ===== イベント: タグフィルター =====
tagFilterList.addEventListener('click', e => {
  const chip = e.target.closest('.tag-filter-chip');
  if (!chip) return;
  const tag = chip.dataset.tag;
  activeTagFilter = activeTagFilter === tag ? null : tag;
  render();
});

tagClearBtn.addEventListener('click', () => {
  activeTagFilter = null;
  render();
});

// ===== イベント: 完了済みクリア =====
clearCompletedBtn.addEventListener('click', clearCompleted);

// ===== イベント: ダークモード =====
const THEME_KEY = 'todo-theme';

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem(THEME_KEY, theme);
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.dataset.theme || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// ===== CSS: シェイクアニメーション =====
const style = document.createElement('style');
style.textContent = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%, 60% { transform: translateX(-6px); }
    40%, 80% { transform: translateX(6px); }
  }
  .shake { animation: shake 0.4s ease; }
`;
document.head.appendChild(style);

// ===== 初期化 =====
function init() {
  const savedTheme = localStorage.getItem(THEME_KEY) ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);

  loadTodos();
  render();
}

init();
