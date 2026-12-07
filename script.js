/**
 * TASKORA – Smart Productivity Manager
 * Pure Vanilla JavaScript Application Engine
 * Compatible with static hosting and GitHub Pages.
 */

(() => {
  'use strict';

  /* ========================================================================
     1. Constants & Storage Keys
     ======================================================================== */
  const STORAGE_KEYS = {
    TASKS: 'taskora_tasks_v1',
    CATEGORIES: 'taskora_categories_v1',
    THEME: 'taskora_theme_v1',
    SIDEBAR: 'taskora_sidebar_collapsed_v1',
    INIT: 'taskora_initialized_v1',
  };

  const DEFAULT_CATEGORIES = ['Personal', 'College', 'Projects', 'Work'];

  const VIEW_TITLES = {
    dashboard: 'Dashboard',
    tasks: 'My Tasks',
    today: 'Today',
    upcoming: 'Upcoming',
    calendar: 'Calendar',
    kanban: 'Kanban Board',
    analytics: 'Analytics',
    settings: 'Settings',
  };

  const PRIORITY_WEIGHT = { High: 3, Medium: 2, Low: 1 };

  /* ========================================================================
     2. Application State
     ======================================================================== */
  const state = {
    tasks: [],
    categories: [...DEFAULT_CATEGORIES],
    theme: 'dark',
    sidebarCollapsed: false,
    activeView: 'dashboard',
    filters: {
      search: '',
      category: 'all',
      priority: 'all',
      status: 'all',
      sort: 'due-asc',
    },
    calendar: {
      year: new Date().getFullYear(),
      month: new Date().getMonth(),
      selectedDate: '',
    },
    draggedTaskId: null,
    confirmCallback: null,
  };

  /* ========================================================================
     3. Date & Utility Helpers
     ======================================================================== */
  function formatISODate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDays(dateObj, days) {
    const copy = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  function getTodayISO() {
    return formatISODate(new Date());
  }

  function parseLocalDate(isoStr) {
    if (!isoStr) return null;
    const [y, m, d] = isoStr.split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  }

  function formatDisplayDate(isoStr) {
    if (!isoStr) return 'No due date';
    const todayISO = getTodayISO();
    const tomorrowISO = formatISODate(addDays(new Date(), 1));
    const yesterdayISO = formatISODate(addDays(new Date(), -1));

    if (isoStr === todayISO) return 'Today';
    if (isoStr === tomorrowISO) return 'Tomorrow';
    if (isoStr === yesterdayISO) return 'Yesterday';

    const d = parseLocalDate(isoStr);
    if (!d) return isoStr;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatDisplayTime(timeStr) {
    if (!timeStr) return '';
    const [hh, mm] = timeStr.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return timeStr;
    const period = hh >= 12 ? 'PM' : 'AM';
    const hour12 = hh % 12 || 12;
    return `${hour12}:${String(mm).padStart(2, '0')} ${period}`;
  }

  function isTaskOverdue(task) {
    if (!task || task.status === 'completed' || !task.dueDate) return false;
    const now = new Date();
    const todayISO = formatISODate(now);

    if (task.dueTime) {
      const dueDateTime = new Date(`${task.dueDate}T${task.dueTime}:00`);
      return dueDateTime.getTime() < now.getTime();
    }
    return task.dueDate < todayISO;
  }

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `task_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
  }

  /* ========================================================================
     4. Persistence (localStorage) & First-Visit Seeding
     ======================================================================== */
  function createStarterTasks() {
    const today = new Date();
    const todayISO = formatISODate(today);
    const yesterdayISO = formatISODate(addDays(today, -1));
    const tomorrowISO = formatISODate(addDays(today, 1));
    const inTwoDaysISO = formatISODate(addDays(today, 2));
    const inFourDaysISO = formatISODate(addDays(today, 4));
    const twoDaysAgoISO = formatISODate(addDays(today, -2));

    return [
      {
        id: generateId(),
        title: 'Finalize Q4 product architecture brief',
        description: 'Review system diagrams, update API contract milestones, and share summary notes.',
        category: 'Work',
        priority: 'High',
        status: 'inprogress',
        dueDate: todayISO,
        dueTime: '17:00',
        createdAt: new Date(today.getTime() - 86400000 * 2).toISOString(),
        completedAt: null,
      },
      {
        id: generateId(),
        title: 'Complete distributed systems problem set',
        description: 'Finish Raft consensus proofs and submit PDF report before evening deadline.',
        category: 'College',
        priority: 'High',
        status: 'todo',
        dueDate: todayISO,
        dueTime: '20:30',
        createdAt: new Date(today.getTime() - 86400000).toISOString(),
        completedAt: null,
      },
      {
        id: generateId(),
        title: 'Refactor portfolio interactive timeline',
        description: 'Polish keyboard navigation and verify responsive layout across tablet breakpoints.',
        category: 'Projects',
        priority: 'Medium',
        status: 'completed',
        dueDate: todayISO,
        dueTime: '11:00',
        createdAt: new Date(today.getTime() - 86400000 * 3).toISOString(),
        completedAt: new Date().toISOString(),
      },
      {
        id: generateId(),
        title: 'Submit quarterly expense receipts',
        description: 'Upload travel and software subscription invoices to the finance portal.',
        category: 'Work',
        priority: 'Medium',
        status: 'todo',
        dueDate: yesterdayISO,
        dueTime: '18:00',
        createdAt: new Date(today.getTime() - 86400000 * 4).toISOString(),
        completedAt: null,
      },
      {
        id: generateId(),
        title: 'Design system typography & contrast audit',
        description: 'Verify WCAG AA contrast ratios for dark and light workspace themes.',
        category: 'Projects',
        priority: 'High',
        status: 'inprogress',
        dueDate: tomorrowISO,
        dueTime: '14:00',
        createdAt: new Date(today.getTime() - 86400000).toISOString(),
        completedAt: null,
      },
      {
        id: generateId(),
        title: 'Weekly grocery & meal prep checklist',
        description: 'Pick up fresh produce, coffee beans, and high-protein pantry staples.',
        category: 'Personal',
        priority: 'Low',
        status: 'todo',
        dueDate: inTwoDaysISO,
        dueTime: '19:00',
        createdAt: new Date().toISOString(),
        completedAt: null,
      },
      {
        id: generateId(),
        title: 'Prepare machine learning lab presentation',
        description: 'Create 8 clean slides summarizing model evaluation metrics and ablation findings.',
        category: 'College',
        priority: 'Medium',
        status: 'todo',
        dueDate: inFourDaysISO,
        dueTime: '10:30',
        createdAt: new Date().toISOString(),
        completedAt: null,
      },
      {
        id: generateId(),
        title: 'Backup local workspace repositories',
        description: 'Verify remote git mirrors and archive completed sprint documentation.',
        category: 'Personal',
        priority: 'Low',
        status: 'completed',
        dueDate: twoDaysAgoISO,
        dueTime: '16:00',
        createdAt: new Date(today.getTime() - 86400000 * 5).toISOString(),
        completedAt: new Date(today.getTime() - 86400000 * 2).toISOString(),
      },
    ];
  }

  function loadState() {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        state.theme = savedTheme;
      }

      const savedSidebar = localStorage.getItem(STORAGE_KEYS.SIDEBAR);
      state.sidebarCollapsed = savedSidebar === 'true';

      const savedCats = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (savedCats) {
        const parsedCats = JSON.parse(savedCats);
        if (Array.isArray(parsedCats) && parsedCats.length > 0) {
          state.categories = Array.from(new Set([...DEFAULT_CATEGORIES, ...parsedCats]));
        }
      }

      const isInitialized = localStorage.getItem(STORAGE_KEYS.INIT);
      const savedTasks = localStorage.getItem(STORAGE_KEYS.TASKS);

      if (!isInitialized && !savedTasks) {
        state.tasks = createStarterTasks();
        localStorage.setItem(STORAGE_KEYS.INIT, 'true');
        saveTasks();
        saveCategories();
      } else if (savedTasks) {
        const parsedTasks = JSON.parse(savedTasks);
        if (Array.isArray(parsedTasks)) {
          state.tasks = parsedTasks;
        }
      }
    } catch (err) {
      console.error('Failed to read TASKORA state from localStorage:', err);
      state.tasks = [];
    }

    state.calendar.selectedDate = getTodayISO();
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(state.tasks));
      localStorage.setItem(STORAGE_KEYS.INIT, 'true');
    } catch (err) {
      console.error('Failed to save tasks:', err);
      showToast('Unable to save to browser storage.', 'error');
    }
  }

  function saveCategories() {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(state.categories));
    } catch (err) {
      console.error('Failed to save categories:', err);
    }
  }

  /* ========================================================================
     5. Theme & Sidebar Management
     ======================================================================== */
  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
    } catch {
      /* ignore storage restrictions */
    }

    // Update sidebar theme toggle button
    const labelEl = document.getElementById('sidebar-theme-label');
    const iconEl = document.getElementById('sidebar-theme-icon');
    if (labelEl && iconEl) {
      if (state.theme === 'dark') {
        labelEl.textContent = 'Light Mode';
        iconEl.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
      } else {
        labelEl.textContent = 'Dark Mode';
        iconEl.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
      }
    }

    // Update Settings segmented buttons
    document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-theme-choice') === state.theme);
    });

    // Redraw theme-sensitive canvas charts
    renderCharts();
  }

  function applySidebarState() {
    const shell = document.getElementById('app-shell');
    const collapseBtn = document.getElementById('sidebar-collapse-btn');
    if (!shell) return;
    shell.classList.toggle('sidebar-collapsed', state.sidebarCollapsed);
    if (collapseBtn) {
      collapseBtn.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
      collapseBtn.title = state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
    }
  }

  function closeMobileSidebar() {
    const shell = document.getElementById('app-shell');
    if (shell) shell.classList.remove('mobile-nav-open');
  }

  /* ========================================================================
     6. Toast Notifications & Ripple Effects
     ======================================================================== */
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');

    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'category-delete-btn';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = '×';

    const dismiss = () => {
      if (toast.classList.contains('is-leaving')) return;
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 180);
    };

    closeBtn.addEventListener('click', dismiss);
    toast.appendChild(textSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    setTimeout(dismiss, 3400);
  }

  function setupRippleEffects() {
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('.ripple-btn');
      if (!btn) return;

      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement('span');
      ripple.className = 'ripple-effect';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;

      btn.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  }

  /* ========================================================================
     7. Navigation & View Routing
     ======================================================================== */
  function switchView(viewName) {
    if (!VIEW_TITLES[viewName]) viewName = 'dashboard';
    state.activeView = viewName;

    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });

    document.querySelectorAll('.view-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `view-${viewName}`);
    });

    const titleEl = document.getElementById('view-title');
    if (titleEl) {
      titleEl.textContent = VIEW_TITLES[viewName];
    }

    closeMobileSidebar();
    renderAll();

    // Update URL hash cleanly without scrolling
    if (window.location.hash !== `#${viewName}`) {
      history.replaceState(null, '', `#${viewName}`);
    }
  }

  /* ========================================================================
     8. Task Operations
     ======================================================================== */
  function upsertTask(taskPayload) {
    const existingIdx = state.tasks.findIndex((t) => t.id === taskPayload.id);
    if (existingIdx >= 0) {
      const prev = state.tasks[existingIdx];
      const becameCompleted = taskPayload.status === 'completed' && prev.status !== 'completed';
      const reopened = taskPayload.status !== 'completed' && prev.status === 'completed';

      state.tasks[existingIdx] = {
        ...prev,
        ...taskPayload,
        completedAt: becameCompleted
          ? new Date().toISOString()
          : reopened
            ? null
            : prev.completedAt,
      };
      saveTasks();
      renderAll();
      showToast('Task updated successfully.', 'success');
    } else {
      const newTask = {
        id: generateId(),
        title: taskPayload.title,
        description: taskPayload.description,
        category: taskPayload.category,
        priority: taskPayload.priority,
        status: taskPayload.status,
        dueDate: taskPayload.dueDate,
        dueTime: taskPayload.dueTime,
        createdAt: new Date().toISOString(),
        completedAt: taskPayload.status === 'completed' ? new Date().toISOString() : null,
      };
      state.tasks.unshift(newTask);
      saveTasks();
      renderAll();
      showToast('New task added.', 'success');
    }
  }

  function toggleTaskCompletion(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    if (task.status === 'completed') {
      task.status = 'todo';
      task.completedAt = null;
      showToast(`Reopened "${task.title}".`, 'info');
    } else {
      task.status = 'completed';
      task.completedAt = new Date().toISOString();
      showToast(`Completed "${task.title}".`, 'success');
    }
    saveTasks();
    renderAll();
  }

  function updateTaskStatus(taskId, newStatus) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || task.status === newStatus) return;
    task.status = newStatus;
    task.completedAt = newStatus === 'completed' ? new Date().toISOString() : null;
    saveTasks();
    renderAll();
    const labelMap = { todo: 'To Do', inprogress: 'In Progress', completed: 'Completed' };
    showToast(`Moved "${task.title}" to ${labelMap[newStatus] || newStatus}.`, 'info');
  }

  function requestDeleteTask(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    openConfirmModal(
      'Delete Task',
      `Are you sure you want to delete "${task.title}"? This action cannot be undone.`,
      'Delete',
      () => {
        state.tasks = state.tasks.filter((t) => t.id !== taskId);
        saveTasks();
        renderAll();
        showToast('Task deleted.', 'info');
      }
    );
  }

  function addCustomCategory(rawName) {
    const name = rawName.trim();
    if (!name) {
      showToast('Please enter a category name.', 'error');
      return null;
    }
    const exists = state.categories.some((c) => c.toLowerCase() === name.toLowerCase());
    if (exists) {
      showToast(`Category "${name}" already exists.`, 'info');
      return state.categories.find((c) => c.toLowerCase() === name.toLowerCase());
    }
    state.categories.push(name);
    saveCategories();
    populateCategoryDropdowns();
    renderSettingsCategories();
    showToast(`Added category "${name}".`, 'success');
    return name;
  }

  function deleteCustomCategory(categoryName) {
    if (DEFAULT_CATEGORIES.includes(categoryName)) return;
    state.categories = state.categories.filter((c) => c !== categoryName);
    // Reassign tasks using deleted category to Personal
    state.tasks.forEach((task) => {
      if (task.category === categoryName) {
        task.category = 'Personal';
      }
    });
    if (state.filters.category === categoryName) {
      state.filters.category = 'all';
    }
    saveCategories();
    saveTasks();
    renderAll();
    showToast(`Removed custom category "${categoryName}".`, 'info');
  }

  /* ========================================================================
     9. Modals (Task Create/Edit & Confirmation)
     ======================================================================== */
  function openTaskModal(options = {}) {
    const modal = document.getElementById('task-modal');
    const titleHeading = document.getElementById('task-modal-title');
    const idInput = document.getElementById('task-id-input');
    const titleInput = document.getElementById('task-title-input');
    const descInput = document.getElementById('task-desc-input');
    const catSelect = document.getElementById('task-category-select');
    const prioSelect = document.getElementById('task-priority-select');
    const statusSelect = document.getElementById('task-status-select');
    const dateInput = document.getElementById('task-date-input');
    const timeInput = document.getElementById('task-time-input');
    const errorEl = document.getElementById('task-title-error');

    populateCategoryDropdowns();
    if (errorEl) errorEl.hidden = true;

    const taskToEdit = options.taskId ? state.tasks.find((t) => t.id === options.taskId) : null;

    if (taskToEdit) {
      titleHeading.textContent = 'Edit Task';
      idInput.value = taskToEdit.id;
      titleInput.value = taskToEdit.title;
      descInput.value = taskToEdit.description || '';
      catSelect.value = state.categories.includes(taskToEdit.category) ? taskToEdit.category : 'Personal';
      prioSelect.value = taskToEdit.priority || 'Medium';
      statusSelect.value = taskToEdit.status || 'todo';
      dateInput.value = taskToEdit.dueDate || '';
      timeInput.value = taskToEdit.dueTime || '';
    } else {
      titleHeading.textContent = 'Create New Task';
      idInput.value = '';
      titleInput.value = '';
      descInput.value = '';
      catSelect.value = state.categories[0] || 'Personal';
      prioSelect.value = 'Medium';
      statusSelect.value = 'todo';
      dateInput.value = options.defaultDate || getTodayISO();
      timeInput.value = '';
    }

    document.getElementById('modal-custom-cat-input').value = '';
    modal.hidden = false;
    setTimeout(() => titleInput.focus(), 40);
  }

  function closeTaskModal() {
    const modal = document.getElementById('task-modal');
    if (modal) modal.hidden = true;
  }

  function openConfirmModal(title, message, confirmLabel, onConfirm) {
    const modal = document.getElementById('confirm-modal');
    document.getElementById('confirm-modal-title').textContent = title;
    document.getElementById('confirm-modal-message').textContent = message;
    document.getElementById('confirm-accept-btn').textContent = confirmLabel;
    state.confirmCallback = onConfirm;
    modal.hidden = false;
    setTimeout(() => document.getElementById('confirm-accept-btn').focus(), 40);
  }

  function closeConfirmModal() {
    const modal = document.getElementById('confirm-modal');
    if (modal) modal.hidden = true;
    state.confirmCallback = null;
  }

  /* ========================================================================
     10. Shared UI Component Builders
     ======================================================================== */
  function createEmptyState(title, desc, actionLabel, onAction) {
    const wrapper = document.createElement('div');
    wrapper.className = 'empty-state';
    wrapper.innerHTML = `
      <div class="empty-state-icon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      </div>
      <h4 class="empty-state-title">${escapeHTML(title)}</h4>
      <p class="empty-state-desc">${escapeHTML(desc)}</p>
    `;

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-secondary btn-sm ripple-btn';
      btn.textContent = actionLabel;
      btn.addEventListener('click', onAction);
      wrapper.appendChild(btn);
    }

    return wrapper;
  }

  function createTaskRowElement(task, showStatusSelect = true) {
    const overdue = isTaskOverdue(task);
    const isCompleted = task.status === 'completed';

    const row = document.createElement('article');
    row.className = `task-row${isCompleted ? ' is-completed' : ''}`;
    row.dataset.taskId = task.id;

    const prioClass = `priority-text-${(task.priority || 'Medium').toLowerCase()}`;
    const statusText =
      task.status === 'completed'
        ? '<span class="status-text-completed">Completed</span>'
        : task.status === 'inprogress'
          ? '<span class="status-text-inprogress">In Progress</span>'
          : '<span>To Do</span>';

    const dueLabel = task.dueDate
      ? `${formatDisplayDate(task.dueDate)}${task.dueTime ? ` at ${formatDisplayTime(task.dueTime)}` : ''}`
      : 'No due date';

    row.innerHTML = `
      <div class="task-row-main">
        <button
          type="button"
          class="task-check-btn${isCompleted ? ' checked' : ''}"
          aria-label="${isCompleted ? 'Mark task as incomplete' : 'Mark task as completed'}"
          data-action="toggle"
        >
          ${isCompleted ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
        </button>

        <div class="task-content">
          <h4 class="task-title">${escapeHTML(task.title)}</h4>
          ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}
          <div class="task-meta">
            <span>${escapeHTML(task.category)}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span class="${prioClass}">${escapeHTML(task.priority)} Priority</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span>${escapeHTML(dueLabel)}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            ${statusText}
            ${overdue ? '<span class="meta-sep" aria-hidden="true">·</span><span class="overdue-flag">Overdue</span>' : ''}
          </div>
        </div>
      </div>

      <div class="task-row-actions">
        ${
          showStatusSelect
            ? `<select class="status-mini-select" aria-label="Change status" data-action="status">
                 <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>To Do</option>
                 <option value="inprogress" ${task.status === 'inprogress' ? 'selected' : ''}>In Progress</option>
                 <option value="completed" ${task.status === 'completed' ? 'selected' : ''}>Completed</option>
               </select>`
            : ''
        }
        <button type="button" class="icon-btn" title="Edit task" aria-label="Edit task" data-action="edit">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
        <button type="button" class="icon-btn" title="Delete task" aria-label="Delete task" data-action="delete">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>
    `;

    row.querySelector('[data-action="toggle"]').addEventListener('click', () => toggleTaskCompletion(task.id));
    row.querySelector('[data-action="edit"]').addEventListener('click', () => openTaskModal({ taskId: task.id }));
    row.querySelector('[data-action="delete"]').addEventListener('click', () => requestDeleteTask(task.id));

    const statusSelect = row.querySelector('[data-action="status"]');
    if (statusSelect) {
      statusSelect.addEventListener('change', (e) => updateTaskStatus(task.id, e.target.value));
    }

    return row;
  }

  function createCompactTaskElement(task) {
    const overdue = isTaskOverdue(task);
    const isCompleted = task.status === 'completed';

    const item = document.createElement('div');
    item.className = `compact-item${isCompleted ? ' is-completed' : ''}`;

    const dueLabel = task.dueDate
      ? `${formatDisplayDate(task.dueDate)}${task.dueTime ? ` · ${formatDisplayTime(task.dueTime)}` : ''}`
      : 'No due date';

    item.innerHTML = `
      <div class="compact-left">
        <button
          type="button"
          class="task-check-btn${isCompleted ? ' checked' : ''}"
          aria-label="${isCompleted ? 'Mark task as incomplete' : 'Mark task as completed'}"
          data-action="toggle"
        >
          ${isCompleted ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
        </button>
        <div style="min-width: 0; flex: 1;">
          <p class="compact-title">${escapeHTML(task.title)}</p>
          <p class="compact-meta">
            <span>${escapeHTML(task.category)}</span>
            <span class="meta-sep">·</span>
            <span class="priority-text-${(task.priority || 'Medium').toLowerCase()}">${escapeHTML(task.priority)}</span>
            <span class="meta-sep">·</span>
            <span>${escapeHTML(dueLabel)}</span>
            ${overdue ? '<span class="meta-sep">·</span><span class="overdue-flag">Overdue</span>' : ''}
          </p>
        </div>
      </div>
      <button type="button" class="icon-btn" title="Edit task" aria-label="Edit task" data-action="edit">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      </button>
    `;

    item.querySelector('[data-action="toggle"]').addEventListener('click', () => toggleTaskCompletion(task.id));
    item.querySelector('[data-action="edit"]').addEventListener('click', () => openTaskModal({ taskId: task.id }));
    return item;
  }

  /* ========================================================================
     11. Statistics & Sidebar Counters
     ======================================================================== */
  function computeStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter((t) => t.status === 'completed').length;
    const inProgress = state.tasks.filter((t) => t.status === 'inprogress').length;
    const todo = state.tasks.filter((t) => t.status === 'todo').length;
    const overdue = state.tasks.filter((t) => isTaskOverdue(t)).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, inProgress, todo, overdue, rate };
  }

  function updateNavCounts() {
    const todayISO = getTodayISO();
    const activeTotal = state.tasks.filter((t) => t.status !== 'completed').length;
    const todayCount = state.tasks.filter((t) => t.dueDate === todayISO && t.status !== 'completed').length;
    const upcomingCount = state.tasks.filter((t) => t.dueDate && t.dueDate > todayISO && t.status !== 'completed').length;

    const elTasks = document.getElementById('nav-count-tasks');
    const elToday = document.getElementById('nav-count-today');
    const elUpcoming = document.getElementById('nav-count-upcoming');

    if (elTasks) elTasks.textContent = String(activeTotal);
    if (elToday) elToday.textContent = String(todayCount);
    if (elUpcoming) elUpcoming.textContent = String(upcomingCount);
  }

  function populateCategoryDropdowns() {
    const filterCat = document.getElementById('filter-category');
    const modalCat = document.getElementById('task-category-select');

    if (filterCat) {
      const currentVal = state.filters.category;
      filterCat.innerHTML = '<option value="all">All Categories</option>';
      state.categories.forEach((cat) => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        filterCat.appendChild(opt);
      });
      filterCat.value = state.categories.includes(currentVal) ? currentVal : 'all';
    }

    if (modalCat) {
      const prevModalVal = modalCat.value;
      modalCat.innerHTML = '';
      state.categories.forEach((cat) => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        modalCat.appendChild(opt);
      });
      if (state.categories.includes(prevModalVal)) {
        modalCat.value = prevModalVal;
      }
    }
  }

  /* ========================================================================
     12. View Renderers
     ======================================================================== */
  function renderDashboard() {
    const stats = computeStats();
    const now = new Date();
    const todayISO = formatISODate(now);

    const dateEl = document.getElementById('dashboard-date');
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }

    const summaryEl = document.getElementById('dashboard-summary-line');
    if (summaryEl) {
      const todayPending = state.tasks.filter((t) => t.dueDate === todayISO && t.status !== 'completed').length;
      if (stats.total === 0) {
        summaryEl.textContent = 'Your workspace is clear. Create your first task to start tracking progress.';
      } else {
        summaryEl.textContent = `You have ${todayPending} pending task${todayPending === 1 ? '' : 's'} scheduled for today and ${stats.overdue} overdue item${stats.overdue === 1 ? '' : 's'}.`;
      }
    }

    // Summary cards
    document.getElementById('stat-total').textContent = String(stats.total);
    document.getElementById('stat-total-meta').textContent = `${stats.todo + stats.inProgress} active remaining`;
    document.getElementById('stat-completed').textContent = String(stats.completed);
    document.getElementById('stat-completed-meta').textContent = `${stats.rate}% completion rate`;
    document.getElementById('stat-inprogress').textContent = String(stats.inProgress);
    document.getElementById('stat-inprogress-meta').textContent = 'Currently underway';
    document.getElementById('stat-overdue').textContent = String(stats.overdue);
    document.getElementById('stat-overdue-meta').textContent =
      stats.overdue > 0 ? 'Requires immediate focus' : 'All deadlines on track';

    // Animated Circular Progress Ring (r = 52 -> circumference = 326.73)
    const ringFill = document.getElementById('dashboard-ring-fill');
    const ringPct = document.getElementById('dashboard-ring-percent');
    if (ringFill && ringPct) {
      const circumference = 2 * Math.PI * 52;
      const offset = circumference - (stats.rate / 100) * circumference;
      ringFill.style.strokeDasharray = `${circumference}`;
      ringFill.style.strokeDashoffset = `${offset}`;
      ringPct.textContent = `${stats.rate}%`;
    }

    // Today's Tasks
    const todayListEl = document.getElementById('dashboard-today-list');
    todayListEl.innerHTML = '';
    const todayTasks = state.tasks
      .filter((t) => t.dueDate === todayISO)
      .sort((a, b) => (a.dueTime || '23:59').localeCompare(b.dueTime || '23:59'));

    if (todayTasks.length === 0) {
      todayListEl.appendChild(
        createEmptyState('No tasks due today', 'Add a task for today to keep your momentum steady.', 'Add Task', () =>
          openTaskModal({ defaultDate: todayISO })
        )
      );
    } else {
      todayTasks.slice(0, 5).forEach((task) => {
        todayListEl.appendChild(createCompactTaskElement(task));
      });
    }

    // Upcoming Deadlines (overdue or future incomplete tasks)
    const upcomingListEl = document.getElementById('dashboard-upcoming-list');
    upcomingListEl.innerHTML = '';
    const upcomingTasks = state.tasks
      .filter((t) => t.status !== 'completed' && t.dueDate && t.dueDate !== todayISO)
      .sort((a, b) => {
        const cmp = a.dueDate.localeCompare(b.dueDate);
        if (cmp !== 0) return cmp;
        return (a.dueTime || '23:59').localeCompare(b.dueTime || '23:59');
      });

    if (upcomingTasks.length === 0) {
      upcomingListEl.appendChild(
        createEmptyState('No upcoming deadlines', 'Tasks with future due dates will appear here.', 'Schedule Task', () =>
          openTaskModal({ defaultDate: formatISODate(addDays(now, 1)) })
        )
      );
    } else {
      upcomingTasks.slice(0, 5).forEach((task) => {
        upcomingListEl.appendChild(createCompactTaskElement(task));
      });
    }
  }

  function getFilteredAndSortedTasks() {
    const query = state.filters.search.trim().toLowerCase();

    const filtered = state.tasks.filter((task) => {
      if (query) {
        const hay = `${task.title} ${task.description || ''} ${task.category}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (state.filters.category !== 'all' && task.category !== state.filters.category) {
        return false;
      }
      if (state.filters.priority !== 'all' && task.priority !== state.filters.priority) {
        return false;
      }
      if (state.filters.status !== 'all') {
        if (state.filters.status === 'overdue') {
          if (!isTaskOverdue(task)) return false;
        } else if (task.status !== state.filters.status) {
          return false;
        }
      }
      return true;
    });

    const sortMode = state.filters.sort;
    filtered.sort((a, b) => {
      if (sortMode === 'due-asc') {
        const da = a.dueDate ? `${a.dueDate}T${a.dueTime || '23:59'}` : '9999-12-31T23:59';
        const db = b.dueDate ? `${b.dueDate}T${b.dueTime || '23:59'}` : '9999-12-31T23:59';
        return da.localeCompare(db);
      }
      if (sortMode === 'due-desc') {
        const da = a.dueDate ? `${a.dueDate}T${a.dueTime || '00:00'}` : '0000-01-01T00:00';
        const db = b.dueDate ? `${b.dueDate}T${b.dueTime || '00:00'}` : '0000-01-01T00:00';
        return db.localeCompare(da);
      }
      if (sortMode === 'priority-desc') {
        return (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
      }
      if (sortMode === 'priority-asc') {
        return (PRIORITY_WEIGHT[a.priority] || 0) - (PRIORITY_WEIGHT[b.priority] || 0);
      }
      if (sortMode === 'created-desc') {
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      }
      return 0;
    });

    return filtered;
  }

  function renderMyTasks() {
    const listEl = document.getElementById('my-tasks-list');
    const countEl = document.getElementById('tasks-result-count');
    if (!listEl) return;

    const tasks = getFilteredAndSortedTasks();
    if (countEl) {
      countEl.textContent = `Showing ${tasks.length} of ${state.tasks.length} task${state.tasks.length === 1 ? '' : 's'}`;
    }

    listEl.innerHTML = '';
    if (tasks.length === 0) {
      const hasFilters =
        state.filters.search ||
        state.filters.category !== 'all' ||
        state.filters.priority !== 'all' ||
        state.filters.status !== 'all';

      listEl.appendChild(
        hasFilters
          ? createEmptyState('No matching tasks', 'Try adjusting your search keywords or filter criteria.', 'Reset Filters', resetFilters)
          : createEmptyState('Your task list is empty', 'Create your first task to organize your goals and deadlines.', 'Create First Task', () =>
              openTaskModal()
            )
      );
      return;
    }

    tasks.forEach((task) => listEl.appendChild(createTaskRowElement(task, true)));
  }

  function renderTodayView() {
    const today = new Date();
    const todayISO = formatISODate(today);

    const subEl = document.getElementById('today-date-subtitle');
    if (subEl) {
      subEl.textContent = today.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }

    const todayTasks = state.tasks
      .filter((t) => t.dueDate === todayISO)
      .sort((a, b) => {
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (a.status !== 'completed' && b.status === 'completed') return -1;
        return (a.dueTime || '23:59').localeCompare(b.dueTime || '23:59');
      });

    const completedToday = todayTasks.filter((t) => t.status === 'completed').length;
    const pct = todayTasks.length > 0 ? Math.round((completedToday / todayTasks.length) * 100) : 0;

    document.getElementById('today-progress-text').textContent = `${completedToday} of ${todayTasks.length} completed`;
    document.getElementById('today-progress-fill').style.width = `${pct}%`;

    const listEl = document.getElementById('today-tasks-list');
    listEl.innerHTML = '';

    if (todayTasks.length === 0) {
      listEl.appendChild(
        createEmptyState('Nothing scheduled for today', 'Plan your day by adding a focused task for today.', 'Add Task for Today', () =>
          openTaskModal({ defaultDate: todayISO })
        )
      );
      return;
    }

    todayTasks.forEach((task) => listEl.appendChild(createTaskRowElement(task, true)));
  }

  function renderUpcomingView() {
    const container = document.getElementById('upcoming-groups');
    if (!container) return;
    container.innerHTML = '';

    const today = new Date();
    const todayISO = formatISODate(today);
    const tomorrowISO = formatISODate(addDays(today, 1));
    const weekEndISO = formatISODate(addDays(today, 7));

    const incomplete = state.tasks
      .filter((t) => t.status !== 'completed')
      .sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'));

    const groups = [
      { key: 'overdue', title: 'Overdue', isOverdue: true, items: [] },
      { key: 'tomorrow', title: 'Tomorrow', isOverdue: false, items: [] },
      { key: 'week', title: 'Next 7 Days', isOverdue: false, items: [] },
      { key: 'later', title: 'Later & Unscheduled', isOverdue: false, items: [] },
    ];

    incomplete.forEach((task) => {
      if (isTaskOverdue(task)) {
        groups[0].items.push(task);
      } else if (task.dueDate === tomorrowISO) {
        groups[1].items.push(task);
      } else if (task.dueDate && task.dueDate > tomorrowISO && task.dueDate <= weekEndISO) {
        groups[2].items.push(task);
      } else if (!task.dueDate || task.dueDate > weekEndISO) {
        groups[3].items.push(task);
      }
    });

    const populatedGroups = groups.filter((g) => g.items.length > 0);
    if (populatedGroups.length === 0) {
      container.appendChild(
        createEmptyState('All caught up', 'You have no overdue or upcoming incomplete tasks.', 'Add Upcoming Task', () =>
          openTaskModal({ defaultDate: tomorrowISO })
        )
      );
      return;
    }

    populatedGroups.forEach((group) => {
      const section = document.createElement('div');
      const heading = document.createElement('h3');
      heading.className = `upcoming-group-title${group.isOverdue ? ' is-overdue' : ''}`;
      heading.textContent = `${group.title} (${group.items.length})`;
      section.appendChild(heading);

      const list = document.createElement('div');
      list.className = 'task-list';
      group.items.forEach((task) => list.appendChild(createTaskRowElement(task, true)));
      section.appendChild(list);

      container.appendChild(section);
    });
  }

  /* ========================================================================
     13. Monthly Calendar View
     ======================================================================== */
  function renderCalendar() {
    const { year, month, selectedDate } = state.calendar;
    const monthLabel = document.getElementById('calendar-month-label');
    const gridEl = document.getElementById('calendar-grid');
    if (!gridEl) return;

    const firstDayOfMonth = new Date(year, month, 1);
    monthLabel.textContent = firstDayOfMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const startWeekday = firstDayOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
    const gridStartDate = new Date(year, month, 1 - startWeekday);
    const todayISO = getTodayISO();

    // Map tasks by dueDate
    const tasksByDate = new Map();
    state.tasks.forEach((task) => {
      if (!task.dueDate) return;
      if (!tasksByDate.has(task.dueDate)) tasksByDate.set(task.dueDate, []);
      tasksByDate.get(task.dueDate).push(task);
    });

    gridEl.innerHTML = '';

    for (let i = 0; i < totalCells; i += 1) {
      const cellDate = new Date(gridStartDate.getFullYear(), gridStartDate.getMonth(), gridStartDate.getDate() + i);
      const cellISO = formatISODate(cellDate);
      const isOutside = cellDate.getMonth() !== month;
      const isToday = cellISO === todayISO;
      const isSelected = cellISO === selectedDate;
      const dayTasks = tasksByDate.get(cellISO) || [];

      const cellBtn = document.createElement('button');
      cellBtn.type = 'button';
      cellBtn.className = `cal-day${isOutside ? ' is-outside' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`;
      cellBtn.setAttribute('aria-label', `${cellDate.toDateString()}, ${dayTasks.length} tasks`);

      const numSpan = document.createElement('span');
      numSpan.className = 'cal-day-num';
      numSpan.textContent = String(cellDate.getDate());
      cellBtn.appendChild(numSpan);

      if (dayTasks.length > 0) {
        const itemsWrap = document.createElement('div');
        itemsWrap.className = 'cal-day-items';

        dayTasks.slice(0, 2).forEach((t) => {
          const item = document.createElement('div');
          item.className = `cal-task-item prio-${t.priority}${t.status === 'completed' ? ' done' : ''}`;
          item.textContent = t.title;
          itemsWrap.appendChild(item);
        });

        if (dayTasks.length > 2) {
          const more = document.createElement('span');
          more.className = 'cal-more-text';
          more.textContent = `+${dayTasks.length - 2} more`;
          itemsWrap.appendChild(more);
        }

        cellBtn.appendChild(itemsWrap);
      }

      cellBtn.addEventListener('click', () => {
        state.calendar.selectedDate = cellISO;
        if (isOutside) {
          state.calendar.year = cellDate.getFullYear();
          state.calendar.month = cellDate.getMonth();
        }
        renderCalendar();
      });

      gridEl.appendChild(cellBtn);
    }

    renderCalendarAgenda(selectedDate, tasksByDate.get(selectedDate) || []);
  }

  function renderCalendarAgenda(selectedISO, dayTasks) {
    const titleEl = document.getElementById('calendar-selected-date-title');
    const countEl = document.getElementById('calendar-selected-date-count');
    const listEl = document.getElementById('calendar-day-tasks');

    const dateObj = parseLocalDate(selectedISO) || new Date();
    titleEl.textContent = dateObj.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    countEl.textContent = `${dayTasks.length} task${dayTasks.length === 1 ? '' : 's'} due`;

    listEl.innerHTML = '';
    if (dayTasks.length === 0) {
      listEl.appendChild(
        createEmptyState('No tasks on this day', 'Select another date or schedule a task here.', 'Add Task', () =>
          openTaskModal({ defaultDate: selectedISO })
        )
      );
      return;
    }

    dayTasks.forEach((task) => listEl.appendChild(createCompactTaskElement(task)));
  }

  /* ========================================================================
     14. Kanban Board View (Drag & Drop + Accessible Move Controls)
     ======================================================================== */
  function renderKanban() {
    const columns = ['todo', 'inprogress', 'completed'];

    columns.forEach((colStatus) => {
      const colTasks = state.tasks.filter((t) => t.status === colStatus);
      const countEl = document.getElementById(`kanban-count-${colStatus}`);
      const listEl = document.getElementById(`kanban-list-${colStatus}`);

      if (countEl) countEl.textContent = String(colTasks.length);
      if (!listEl) return;

      listEl.innerHTML = '';
      if (colTasks.length === 0) {
        const emptyMsg = document.createElement('div');
        emptyMsg.className = 'empty-state';
        emptyMsg.style.padding = '28px 16px';
        emptyMsg.innerHTML = `<p class="empty-state-desc" style="margin:0;">Drop tasks here or create a new task.</p>`;
        listEl.appendChild(emptyMsg);
        return;
      }

      colTasks.forEach((task) => {
        const overdue = isTaskOverdue(task);
        const card = document.createElement('article');
        card.className = `kanban-card${task.status === 'completed' ? ' is-completed' : ''}`;
        card.draggable = true;
        card.dataset.taskId = task.id;

        const dueText = task.dueDate ? formatDisplayDate(task.dueDate) : 'No due date';

        card.innerHTML = `
          <h3 class="kanban-card-title">${escapeHTML(task.title)}</h3>
          ${task.description ? `<p class="kanban-card-desc">${escapeHTML(task.description)}</p>` : ''}
          <div class="task-meta">
            <span>${escapeHTML(task.category)}</span>
            <span class="meta-sep">·</span>
            <span class="priority-text-${(task.priority || 'Medium').toLowerCase()}">${escapeHTML(task.priority)}</span>
            <span class="meta-sep">·</span>
            <span>${escapeHTML(dueText)}</span>
            ${overdue ? '<span class="meta-sep">·</span><span class="overdue-flag">Overdue</span>' : ''}
          </div>
          <div class="kanban-card-footer">
            <div class="kanban-move-controls">
              ${colStatus !== 'todo' ? '<button type="button" class="mini-move-btn" data-move="todo">To Do</button>' : ''}
              ${colStatus !== 'inprogress' ? '<button type="button" class="mini-move-btn" data-move="inprogress">In Progress</button>' : ''}
              ${colStatus !== 'completed' ? '<button type="button" class="mini-move-btn" data-move="completed">Done</button>' : ''}
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="icon-btn" style="width:30px;height:30px;" title="Edit task" aria-label="Edit task" data-action="edit">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="icon-btn" style="width:30px;height:30px;" title="Delete task" aria-label="Delete task" data-action="delete">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </div>
        `;

        card.addEventListener('dragstart', (e) => {
          state.draggedTaskId = task.id;
          card.classList.add('dragging');
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', task.id);
          }
        });

        card.addEventListener('dragend', () => {
          state.draggedTaskId = null;
          card.classList.remove('dragging');
          document.querySelectorAll('.kanban-dropzone').forEach((dz) => dz.classList.remove('drag-over'));
        });

        card.querySelectorAll('[data-move]').forEach((btn) => {
          btn.addEventListener('click', () => updateTaskStatus(task.id, btn.getAttribute('data-move')));
        });

        card.querySelector('[data-action="edit"]').addEventListener('click', () => openTaskModal({ taskId: task.id }));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDeleteTask(task.id));

        listEl.appendChild(card);
      });
    });
  }

  function setupKanbanDragDrop() {
    document.querySelectorAll('.kanban-dropzone').forEach((dropzone) => {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        dropzone.classList.add('drag-over');
      });

      dropzone.addEventListener('dragleave', (e) => {
        if (!dropzone.contains(e.relatedTarget)) {
          dropzone.classList.remove('drag-over');
        }
      });

      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('drag-over');
        const targetStatus = dropzone.getAttribute('data-status');
        const taskId = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || state.draggedTaskId;
        if (taskId && targetStatus) {
          updateTaskStatus(taskId, targetStatus);
        }
      });
    });
  }

  /* ========================================================================
     15. Analytics View & Canvas Charts
     ======================================================================== */
  function getWeeklyData() {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0=Sun..6=Sat
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = addDays(today, mondayOffset);

    const days = [];
    for (let i = 0; i < 7; i += 1) {
      const d = addDays(monday, i);
      const iso = formatISODate(d);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const planned = state.tasks.filter((t) => t.dueDate === iso).length;
      const completed = state.tasks.filter(
        (t) => t.status === 'completed' && (t.dueDate === iso || (t.completedAt && formatISODate(new Date(t.completedAt)) === iso))
      ).length;
      days.push({ label, iso, planned, completed });
    }
    return days;
  }

  function drawWeeklyChart(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const isLight = state.theme === 'light';

    const gridColor = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.12)';
    const textColor = isLight ? '#475569' : '#94a3b8';
    const plannedColor = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(148, 163, 184, 0.24)';

    const data = getWeeklyData();
    const maxVal = Math.max(4, ...data.map((d) => Math.max(d.planned, d.completed)));

    const pad = { top: 18, right: 16, bottom: 34, left: 32 };
    const chartW = width - pad.left - pad.right;
    const chartH = height - pad.top - pad.bottom;

    ctx.clearRect(0, 0, width, height);
    ctx.font = '500 11px "JetBrains Mono", monospace';

    // Horizontal grid lines
    const steps = 4;
    for (let i = 0; i <= steps; i += 1) {
      const y = pad.top + (chartH / steps) * i;
      const val = Math.round(maxVal - (maxVal / steps) * i);
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(val), pad.left - 8, y);
    }

    // Bars
    const slotW = chartW / data.length;
    const barW = Math.min(20, slotW * 0.26);
    const gap = 5;

    const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
    grad.addColorStop(0, '#22D3EE');
    grad.addColorStop(1, '#7C3AED');

    data.forEach((day, idx) => {
      const centerX = pad.left + slotW * idx + slotW / 2;

      // Planned bar
      const plannedH = (day.planned / maxVal) * chartH;
      const plannedX = centerX - barW - gap / 2;
      const plannedY = pad.top + chartH - plannedH;
      drawRoundedTopRect(ctx, plannedX, plannedY, barW, plannedH, 5, plannedColor);

      // Completed bar
      const compH = (day.completed / maxVal) * chartH;
      const compX = centerX + gap / 2;
      const compY = pad.top + chartH - compH;
      drawRoundedTopRect(ctx, compX, compY, barW, compH, 5, grad);

      // Day label
      ctx.fillStyle = day.iso === getTodayISO() ? (isLight ? '#6D28D9' : '#22D3EE') : textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(day.label, centerX, pad.top + chartH + 10);
    });
  }

  function drawRoundedTopRect(ctx, x, y, w, h, r, fill) {
    if (h <= 0) return;
    const radius = Math.min(r, h, w / 2);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  function drawDonutChart(stats) {
    const canvas = document.getElementById('analytics-donut-canvas');
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const radius = Math.min(cx, cy) - 14;
    const lineWidth = 22;
    const isLight = state.theme === 'light';

    ctx.clearRect(0, 0, rect.width, rect.height);

    const pendingActive = Math.max(0, stats.todo + stats.inProgress - stats.overdue);
    const segments = [
      { label: 'Completed', value: stats.completed, color: '#22D3EE' },
      { label: 'In Progress / To Do', value: pendingActive, color: '#8B5CF6' },
      { label: 'Overdue', value: stats.overdue, color: '#EF4444' },
    ];

    const total = segments.reduce((sum, s) => sum + s.value, 0);

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.1)' : 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    } else {
      let startAngle = -Math.PI / 2;
      segments.forEach((seg) => {
        if (seg.value === 0) return;
        const sliceAngle = (seg.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
        ctx.strokeStyle = seg.color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'butt';
        ctx.stroke();
        startAngle += sliceAngle;
      });
    }

    // Center Total Text
    ctx.fillStyle = isLight ? '#0F172A' : '#F1F5F9';
    ctx.font = '700 24px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(stats.total), cx, cy - 8);

    ctx.fillStyle = isLight ? '#64748B' : '#94A3B8';
    ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Total Tasks', cx, cy + 14);

    // Legend
    const legendEl = document.getElementById('analytics-donut-legend');
    if (legendEl) {
      legendEl.innerHTML = segments
        .map((seg) => {
          const pct = stats.total > 0 ? Math.round((seg.value / stats.total) * 100) : 0;
          return `
            <div class="donut-legend-row">
              <span class="donut-legend-left">
                <span class="donut-dot" style="background:${seg.color}"></span>
                <span>${escapeHTML(seg.label)}</span>
              </span>
              <span class="kpi-val">${seg.value} (${pct}%)</span>
            </div>
          `;
        })
        .join('');
    }
  }

  function renderAnalytics() {
    const stats = computeStats();

    // Completion ring (r = 64 -> circumference = 402.12)
    const ringFill = document.getElementById('analytics-ring-fill');
    const ringPct = document.getElementById('analytics-ring-percent');
    if (ringFill && ringPct) {
      const circumference = 2 * Math.PI * 64;
      const offset = circumference - (stats.rate / 100) * circumference;
      ringFill.style.strokeDasharray = `${circumference}`;
      ringFill.style.strokeDashoffset = `${offset}`;
      ringPct.textContent = `${stats.rate}%`;
    }

    const kpisEl = document.getElementById('analytics-kpis');
    if (kpisEl) {
      const pending = stats.total - stats.completed;
      kpisEl.innerHTML = `
        <div class="kpi-row"><span class="kpi-label">Completed Tasks</span><span class="kpi-val">${stats.completed}</span></div>
        <div class="kpi-row"><span class="kpi-label">Pending Tasks</span><span class="kpi-val">${pending}</span></div>
        <div class="kpi-row"><span class="kpi-label">In Progress</span><span class="kpi-val">${stats.inProgress}</span></div>
        <div class="kpi-row"><span class="kpi-label">Overdue</span><span class="kpi-val">${stats.overdue}</span></div>
      `;
    }

    drawDonutChart(stats);
    drawWeeklyChart('analytics-weekly-canvas');

    // Category distribution bars
    const catList = document.getElementById('analytics-categories-list');
    if (catList) {
      catList.innerHTML = '';
      if (state.tasks.length === 0) {
        catList.appendChild(
          createEmptyState('No category metrics yet', 'Add tasks across categories to visualize distribution.', 'Add Task', () =>
            openTaskModal()
          )
        );
        return;
      }

      const categoriesToShow = Array.from(new Set([...state.categories, ...state.tasks.map((t) => t.category)]));
      categoriesToShow.forEach((cat) => {
        const catTasks = state.tasks.filter((t) => t.category === cat);
        if (catTasks.length === 0 && !state.categories.includes(cat)) return;
        const catDone = catTasks.filter((t) => t.status === 'completed').length;
        const sharePct = state.tasks.length > 0 ? Math.round((catTasks.length / state.tasks.length) * 100) : 0;

        const row = document.createElement('div');
        row.className = 'cat-bar-item';
        row.innerHTML = `
          <div class="cat-bar-header">
            <span class="cat-bar-name">${escapeHTML(cat)}</span>
            <span class="cat-bar-stats">${catDone}/${catTasks.length} done · ${sharePct}% of total</span>
          </div>
          <div class="cat-bar-track">
            <div class="cat-bar-fill" style="width:${sharePct}%"></div>
          </div>
        `;
        catList.appendChild(row);
      });
    }
  }

  function renderCharts() {
    if (state.activeView === 'dashboard') {
      requestAnimationFrame(() => drawWeeklyChart('dashboard-weekly-canvas'));
    }
    if (state.activeView === 'analytics') {
      requestAnimationFrame(() => {
        drawWeeklyChart('analytics-weekly-canvas');
        drawDonutChart(computeStats());
      });
    }
  }

  /* ========================================================================
     16. Settings View
     ======================================================================== */
  function renderSettingsCategories() {
    const container = document.getElementById('settings-categories-list');
    if (!container) return;
    container.innerHTML = '';

    state.categories.forEach((cat) => {
      const isDefault = DEFAULT_CATEGORIES.includes(cat);
      const item = document.createElement('div');
      item.className = 'category-item-row';

      const nameSpan = document.createElement('span');
      nameSpan.textContent = cat;
      item.appendChild(nameSpan);

      if (!isDefault) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'category-delete-btn';
        delBtn.setAttribute('aria-label', `Delete ${cat} category`);
        delBtn.title = 'Remove custom category';
        delBtn.textContent = '×';
        delBtn.addEventListener('click', () => deleteCustomCategory(cat));
        item.appendChild(delBtn);
      }

      container.appendChild(item);
    });
  }

  function resetFilters() {
    state.filters = {
      search: '',
      category: 'all',
      priority: 'all',
      status: 'all',
      sort: 'due-asc',
    };
    document.getElementById('tasks-search').value = '';
    document.getElementById('global-search-input').value = '';
    document.getElementById('filter-category').value = 'all';
    document.getElementById('filter-priority').value = 'all';
    document.getElementById('filter-status').value = 'all';
    document.getElementById('sort-tasks').value = 'due-asc';
    renderMyTasks();
  }

  /* ========================================================================
     17. Master Render Coordinator
     ======================================================================== */
  function renderAll() {
    updateNavCounts();
    populateCategoryDropdowns();

    switch (state.activeView) {
      case 'dashboard':
        renderDashboard();
        requestAnimationFrame(() => drawWeeklyChart('dashboard-weekly-canvas'));
        break;
      case 'tasks':
        renderMyTasks();
        break;
      case 'today':
        renderTodayView();
        break;
      case 'upcoming':
        renderUpcomingView();
        break;
      case 'calendar':
        renderCalendar();
        break;
      case 'kanban':
        renderKanban();
        break;
      case 'analytics':
        renderAnalytics();
        break;
      case 'settings':
        renderSettingsCategories();
        break;
      default:
        renderDashboard();
    }
  }

  /* ========================================================================
     18. Ambient Background Particles Canvas
     ======================================================================== */
  function initParticles() {
    const canvas = document.getElementById('bg-particles');
    if (!canvas) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = canvas.getContext('2d');
    let particles = [];
    let animId = null;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const count = Math.min(48, Math.max(18, Math.floor((canvas.width * canvas.height) / 36000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.8 + 0.8,
        cyan: Math.random() > 0.55,
      }));
    }

    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isLight = state.theme === 'light';
      const alpha = isLight ? 0.22 : 0.42;

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.cyan ? `rgba(34, 211, 238, ${alpha})` : `rgba(139, 92, 246, ${alpha})`;
        ctx.fill();
      });

      animId = requestAnimationFrame(step);
    }

    resize();
    step();

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (animId) cancelAnimationFrame(animId);
        resize();
        step();
        renderCharts();
      }, 180);
    });
  }

  /* ========================================================================
     19. Event Listeners & Bootstrapping
     ======================================================================== */
  function bindEvents() {
    // Sidebar view navigation
    document.querySelectorAll('.nav-item[data-view], [data-nav-link]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const targetView = el.getAttribute('data-view') || el.getAttribute('data-nav-link');
        switchView(targetView);
      });
    });

    // Dashboard "View All" jump links
    document.querySelectorAll('[data-jump-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-jump-view')));
    });

    // Sidebar collapse
    document.getElementById('sidebar-collapse-btn').addEventListener('click', () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      try {
        localStorage.setItem(STORAGE_KEYS.SIDEBAR, String(state.sidebarCollapsed));
      } catch {
        /* ignore */
      }
      applySidebarState();
      setTimeout(renderCharts, 280);
    });

    // Mobile drawer toggle
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
      document.getElementById('app-shell').classList.add('mobile-nav-open');
    });
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    // Theme toggles
    document.getElementById('sidebar-theme-btn').addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(btn.getAttribute('data-theme-choice'));
        showToast(`Switched to ${state.theme} theme.`, 'info');
      });
    });

    // Global & My Tasks search
    const globalSearch = document.getElementById('global-search-input');
    const tasksSearch = document.getElementById('tasks-search');

    globalSearch.addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      tasksSearch.value = e.target.value;
      if (state.activeView !== 'tasks') {
        switchView('tasks');
      } else {
        renderMyTasks();
      }
    });

    tasksSearch.addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      globalSearch.value = e.target.value;
      renderMyTasks();
    });

    // Filter controls
    document.getElementById('filter-category').addEventListener('change', (e) => {
      state.filters.category = e.target.value;
      renderMyTasks();
    });
    document.getElementById('filter-priority').addEventListener('change', (e) => {
      state.filters.priority = e.target.value;
      renderMyTasks();
    });
    document.getElementById('filter-status').addEventListener('change', (e) => {
      state.filters.status = e.target.value;
      renderMyTasks();
    });
    document.getElementById('sort-tasks').addEventListener('change', (e) => {
      state.filters.sort = e.target.value;
      renderMyTasks();
    });
    document.getElementById('clear-filters-btn').addEventListener('click', resetFilters);

    // Add task triggers
    document.getElementById('add-task-btn').addEventListener('click', () => openTaskModal());
    document.getElementById('add-today-task-btn').addEventListener('click', () =>
      openTaskModal({ defaultDate: getTodayISO() })
    );
    document.getElementById('cal-add-for-day-btn').addEventListener('click', () =>
      openTaskModal({ defaultDate: state.calendar.selectedDate || getTodayISO() })
    );

    // Calendar navigation
    document.getElementById('cal-prev-btn').addEventListener('click', () => {
      state.calendar.month -= 1;
      if (state.calendar.month < 0) {
        state.calendar.month = 11;
        state.calendar.year -= 1;
      }
      renderCalendar();
    });

    document.getElementById('cal-next-btn').addEventListener('click', () => {
      state.calendar.month += 1;
      if (state.calendar.month > 11) {
        state.calendar.month = 0;
        state.calendar.year += 1;
      }
      renderCalendar();
    });

    document.getElementById('cal-today-btn').addEventListener('click', () => {
      const now = new Date();
      state.calendar.year = now.getFullYear();
      state.calendar.month = now.getMonth();
      state.calendar.selectedDate = formatISODate(now);
      renderCalendar();
    });

    // Task Modal handlers
    document.getElementById('task-modal-close').addEventListener('click', closeTaskModal);
    document.getElementById('task-cancel-btn').addEventListener('click', closeTaskModal);
    document.getElementById('task-modal').addEventListener('click', (e) => {
      if (e.target.id === 'task-modal') closeTaskModal();
    });

    document.getElementById('modal-add-cat-btn').addEventListener('click', () => {
      const input = document.getElementById('modal-custom-cat-input');
      const created = addCustomCategory(input.value);
      if (created) {
        document.getElementById('task-category-select').value = created;
        input.value = '';
      }
    });

    document.getElementById('task-title-input').addEventListener('input', () => {
      const err = document.getElementById('task-title-error');
      if (err && !err.hidden) err.hidden = true;
    });

    document.getElementById('task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const titleInput = document.getElementById('task-title-input');
      const titleError = document.getElementById('task-title-error');
      const title = titleInput.value.trim();

      if (!title) {
        titleError.hidden = false;
        titleInput.focus();
        showToast('Task title is required.', 'error');
        return;
      }

      upsertTask({
        id: document.getElementById('task-id-input').value || null,
        title,
        description: document.getElementById('task-desc-input').value.trim(),
        category: document.getElementById('task-category-select').value,
        priority: document.getElementById('task-priority-select').value,
        status: document.getElementById('task-status-select').value,
        dueDate: document.getElementById('task-date-input').value,
        dueTime: document.getElementById('task-time-input').value,
      });

      closeTaskModal();
    });

    // Confirm Modal handlers
    document.getElementById('confirm-close-btn').addEventListener('click', closeConfirmModal);
    document.getElementById('confirm-cancel-btn').addEventListener('click', closeConfirmModal);
    document.getElementById('confirm-modal').addEventListener('click', (e) => {
      if (e.target.id === 'confirm-modal') closeConfirmModal();
    });
    document.getElementById('confirm-accept-btn').addEventListener('click', () => {
      const cb = state.confirmCallback;
      closeConfirmModal();
      if (typeof cb === 'function') cb();
    });

    // Settings actions
    document.getElementById('add-category-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('new-category-input');
      if (addCustomCategory(input.value)) {
        input.value = '';
      }
    });

    document.getElementById('clear-completed-btn').addEventListener('click', () => {
      const count = state.tasks.filter((t) => t.status === 'completed').length;
      if (count === 0) {
        showToast('There are no completed tasks to clear.', 'info');
        return;
      }
      openConfirmModal(
        'Clear Completed Tasks',
        `Remove ${count} completed task${count === 1 ? '' : 's'} permanently from your workspace?`,
        'Clear Completed',
        () => {
          state.tasks = state.tasks.filter((t) => t.status !== 'completed');
          saveTasks();
          renderAll();
          showToast(`Cleared ${count} completed task${count === 1 ? '' : 's'}.`, 'success');
        }
      );
    });

    document.getElementById('reset-data-btn').addEventListener('click', () => {
      openConfirmModal(
        'Reset Application Data',
        'This will permanently delete all tasks and custom categories stored in your browser. Are you sure?',
        'Reset Everything',
        () => {
          state.tasks = [];
          state.categories = [...DEFAULT_CATEGORIES];
          localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify([]));
          localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
          localStorage.setItem(STORAGE_KEYS.INIT, 'true');
          resetFilters();
          renderAll();
          showToast('All application data has been reset.', 'info');
        }
      );
    });

    // Global keyboard shortcuts (Escape closes modals/drawer)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeTaskModal();
        closeConfirmModal();
        closeMobileSidebar();
      }
    });

    setupKanbanDragDrop();
    setupRippleEffects();
  }

  function init() {
    loadState();
    applyTheme(state.theme);
    applySidebarState();
    bindEvents();
    initParticles();

    const hashView = window.location.hash.replace('#', '');
    const initialView = VIEW_TITLES[hashView] ? hashView : 'dashboard';
    switchView(initialView);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
