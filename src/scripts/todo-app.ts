type Filter = 'all' | 'active' | 'completed';

interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

const STORAGE_KEY = 'astro-todo-list';
const todoForm = document.querySelector<HTMLFormElement>('#todo-form');
const todoInput = document.querySelector<HTMLInputElement>('#todo-input');
const todoList = document.querySelector<HTMLUListElement>('#todo-list');
const filterGroup = document.querySelector<HTMLDivElement>('#filter-group');
const todoSummary = document.querySelector<HTMLParagraphElement>('#todo-summary');
const todoProgress = document.querySelector<HTMLElement>('#todo-progress');
const template = document.querySelector<HTMLTemplateElement>('#todo-item-template');

if (!todoForm || !todoInput || !todoList || !filterGroup || !todoSummary || !todoProgress || !template) {
  throw new Error('Todo app failed to initialize.');
}

let todos: Todo[] = loadTodos();
let currentFilter: Filter = 'all';

function loadTodos(): Todo[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isTodoLike);
  } catch {
    return [];
  }
}

function isTodoLike(value: unknown): value is Todo {
  return typeof value === 'object'
    && value !== null
    && 'id' in value
    && 'text' in value
    && 'completed' in value
    && typeof value.id === 'string'
    && typeof value.text === 'string'
    && typeof value.completed === 'boolean';
}

function saveTodos() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function createTodo(text: string): Todo {
  return {
    id: crypto.randomUUID(),
    text,
    completed: false,
  };
}

function setFilter(nextFilter: Filter) {
  currentFilter = nextFilter;
  updateFilterButtons();
  renderTodos();
}

function updateFilterButtons() {
  const buttons = filterGroup.querySelectorAll<HTMLButtonElement>('button[data-filter]');

  buttons.forEach((button) => {
    const isActive = button.dataset.filter === currentFilter;
    button.className = isActive
      ? 'ink-ring rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white'
      : 'ink-ring rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-stone-600 transition hover:bg-white';
  });
}

function getVisibleTodos() {
  switch (currentFilter) {
    case 'active':
      return todos.filter((todo) => !todo.completed);
    case 'completed':
      return todos.filter((todo) => todo.completed);
    default:
      return todos;
  }
}

function renderTodos() {
  const visibleTodos = getVisibleTodos();
  const completedCount = todos.filter((todo) => todo.completed).length;
  todoList.innerHTML = '';

  if (visibleTodos.length === 0) {
    const emptyState = document.createElement('li');
    emptyState.className = 'rounded-3xl border border-dashed border-amber-900/15 bg-white/50 px-5 py-8 text-center text-sm leading-7 text-stone-500';
    emptyState.textContent = currentFilter === 'all'
      ? '目前還沒有待辦事項，先新增一個開始吧。'
      : '這個篩選條件下目前沒有項目。';
    todoList.append(emptyState);
  }

  visibleTodos.forEach((todo) => {
    const fragment = template.content.cloneNode(true) as DocumentFragment;
    const item = fragment.querySelector<HTMLLIElement>('li');
    const toggle = fragment.querySelector<HTMLButtonElement>('.todo-toggle');
    const text = fragment.querySelector<HTMLParagraphElement>('.todo-text');
    const input = fragment.querySelector<HTMLInputElement>('.todo-edit');
    const editButton = fragment.querySelector<HTMLButtonElement>('.todo-edit-button');
    const deleteButton = fragment.querySelector<HTMLButtonElement>('.todo-delete');

    if (!item || !toggle || !text || !input || !editButton || !deleteButton) {
      return;
    }

    item.dataset.id = todo.id;
    toggle.dataset.action = 'toggle';
    toggle.setAttribute('aria-pressed', String(todo.completed));
    editButton.dataset.action = 'edit';
    deleteButton.dataset.action = 'delete';
    input.value = todo.text;
    text.textContent = todo.text;

    if (todo.completed) {
      toggle.classList.remove('border-stone-300', 'bg-white', 'text-transparent');
      toggle.classList.add('border-emerald-600', 'bg-emerald-600', 'text-white');
      text.classList.add('text-stone-400', 'line-through');
      item.classList.add('opacity-75');
    }

    text.addEventListener('dblclick', () => startEditing(item, todo));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        saveEdit(todo.id, input.value);
      }

      if (event.key === 'Escape') {
        renderTodos();
      }
    });
    input.addEventListener('blur', () => {
      if (!input.classList.contains('hidden')) {
        saveEdit(todo.id, input.value);
      }
    });

    todoList.append(item);
  });

  const remainingCount = todos.length - completedCount;
  todoSummary.textContent = todos.length === 0
    ? '目前沒有待辦事項'
    : `共 ${todos.length} 項，尚有 ${remainingCount} 項待完成`;
  todoProgress.textContent = `${completedCount} / ${todos.length}`;
}

function startEditing(item: HTMLLIElement, todo: Todo) {
  const text = item.querySelector<HTMLParagraphElement>('.todo-text');
  const input = item.querySelector<HTMLInputElement>('.todo-edit');
  const editButton = item.querySelector<HTMLButtonElement>('.todo-edit-button');

  if (!text || !input || !editButton) {
    return;
  }

  text.classList.add('hidden');
  input.classList.remove('hidden');
  editButton.textContent = '儲存';
  editButton.dataset.action = 'save';
  input.value = todo.text;
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

function addTodo(text: string) {
  const trimmed = text.trim();
  if (!trimmed) {
    todoInput.focus();
    return;
  }

  todos = [createTodo(trimmed), ...todos];
  saveTodos();
  renderTodos();
  todoInput.value = '';
  todoInput.focus();
}

function deleteTodo(id: string) {
  todos = todos.filter((todo) => todo.id !== id);
  saveTodos();
  renderTodos();
}

function toggleTodo(id: string) {
  todos = todos.map((todo) => todo.id === id ? { ...todo, completed: !todo.completed } : todo);
  saveTodos();
  renderTodos();
}

function saveEdit(id: string, nextText: string) {
  const trimmed = nextText.trim();
  if (!trimmed) {
    deleteTodo(id);
    return;
  }

  todos = todos.map((todo) => todo.id === id ? { ...todo, text: trimmed } : todo);
  saveTodos();
  renderTodos();
}

todoForm.addEventListener('submit', (event) => {
  event.preventDefault();
  addTodo(todoInput.value);
});

filterGroup.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const filter = target.dataset.filter;
  if (filter === 'all' || filter === 'active' || filter === 'completed') {
    setFilter(filter);
  }
});

todoList.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const actionElement = target.closest<HTMLElement>('[data-action]');
  const item = target.closest<HTMLLIElement>('li[data-id]');

  if (!actionElement || !item) {
    return;
  }

  const todoId = item.dataset.id;
  if (!todoId) {
    return;
  }

  switch (actionElement.dataset.action) {
    case 'toggle':
      toggleTodo(todoId);
      break;
    case 'delete':
      deleteTodo(todoId);
      break;
    case 'edit': {
      const todo = todos.find((entry) => entry.id === todoId);
      if (todo) {
        startEditing(item, todo);
      }
      break;
    }
    case 'save': {
      const input = item.querySelector<HTMLInputElement>('.todo-edit');
      if (input) {
        saveEdit(todoId, input.value);
      }
      break;
    }
  }
});

updateFilterButtons();
renderTodos();