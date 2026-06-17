// State Management
let tasks = [];
let currentFilter = 'all';
let currentSort = 'deadline-asc';
let taskIdToDelete = null;

let profile = {
  school: '고려대학교',
  department: '중어중문학과',
  name: '고대생',
  grade: '3학년'
};

// DOM Elements
const taskGridContainer = document.getElementById('task-grid-container');
const emptyStateView = document.getElementById('empty-state-view');
const taskModal = document.getElementById('task-modal');
const taskForm = document.getElementById('task-form');
const modalTitle = document.getElementById('modal-title');
const taskIdInput = document.getElementById('task-id');
const taskTitleInput = document.getElementById('task-title');
const taskSubjectSelect = document.getElementById('task-subject-select');
const taskSubjectCustomInput = document.getElementById('task-subject-custom');
const taskDeadlineInput = document.getElementById('task-deadline');
const taskImportanceSelect = document.getElementById('task-importance');

// Stats Elements
const progressPercentage = document.getElementById('progress-percentage');
const progressBarFill = document.getElementById('progress-bar-fill');
const totalCountEl = document.getElementById('total-count');
const completedCountEl = document.getElementById('completed-count');
const pendingCountEl = document.getElementById('pending-count');

// Buttons / Triggers
const openAddModalBtn = document.getElementById('open-add-modal-btn');
const closeAddModalBtn = document.getElementById('close-modal-btn');
const cancelModalBtn = document.getElementById('cancel-modal-btn');
const sortSelect = document.getElementById('sort-select');
const filterTabs = document.querySelectorAll('.tab-btn');
const addFirstTaskBtn = document.querySelector('.empty-state .btn');

// Delete Dialog Elements
const confirmDeleteDialog = document.getElementById('confirm-delete-dialog');
const confirmCancelBtn = document.getElementById('confirm-cancel-btn');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

// Profile Elements
const profileNameEl = document.getElementById('profile-name');
const profileGradeEl = document.getElementById('profile-grade');
const profileSchoolDeptEl = document.getElementById('profile-school-dept');
const editProfileBtn = document.getElementById('edit-profile-btn');

const profileModal = document.getElementById('profile-modal');
const profileForm = document.getElementById('profile-form');
const profileSchoolInput = document.getElementById('profile-school-input');
const profileDeptInput = document.getElementById('profile-dept-input');
const profileNameInput = document.getElementById('profile-name-input');
const profileGradeInput = document.getElementById('profile-grade-input');
const closeProfileModalBtn = document.getElementById('close-profile-modal-btn');
const cancelProfileModalBtn = document.getElementById('cancel-profile-modal-btn');

// Display Current Date
function updateCurrentDate() {
  const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
  const today = new Date();
  document.getElementById('current-time-display').textContent = today.toLocaleDateString('ko-KR', options);
}

// Generate Dummy Data for First-Time Users (Korea University / Chinese Lit Theme)
function getDummyTasks() {
  const today = new Date();
  
  const addDays = (days) => {
    const d = new Date(today);
    d.setDate(today.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  return [
    {
      id: 'dummy-1',
      title: '중국어학개론 통사론 과제 제출',
      subject: '중국어학개론',
      deadline: addDays(2), // D-2
      importance: 'high',
      completed: false
    },
    {
      id: 'dummy-2',
      title: '당시(唐詩) 감상 보고서 작성',
      subject: '중국문학사',
      deadline: addDays(6), // D-6
      importance: 'medium',
      completed: false
    },
    {
      id: 'dummy-3',
      title: '발표 스크립트 작성 및 제출',
      subject: '교양영어',
      deadline: addDays(-1), // Overdue/Completed
      importance: 'low',
      completed: true
    },
    {
      id: 'dummy-4',
      title: '학생회 정기 학술제 기획안 검토',
      subject: '동아리/학생회',
      deadline: addDays(0), // D-Day (Today)
      importance: 'medium',
      completed: false
    }
  ];
}

// Initialize Application
function initApp() {
  updateCurrentDate();
  
  // Load tasks from LocalStorage
  const savedTasks = localStorage.getItem('crimson_planner_tasks');
  if (savedTasks) {
    tasks = JSON.parse(savedTasks);
  } else {
    // Load default dummy data on first load
    tasks = getDummyTasks();
    saveTasks();
  }
  
  // Load profile from LocalStorage
  const savedProfile = localStorage.getItem('crimson_planner_profile');
  if (savedProfile) {
    profile = JSON.parse(savedProfile);
  }
  renderProfile();
  
  setupEventListeners();
  render();
}

// Save to LocalStorage
function saveTasks() {
  localStorage.setItem('crimson_planner_tasks', JSON.stringify(tasks));
}

function saveProfile() {
  localStorage.setItem('crimson_planner_profile', JSON.stringify(profile));
}

function renderProfile() {
  profileNameEl.textContent = profile.name;
  profileGradeEl.textContent = profile.grade;
  profileSchoolDeptEl.textContent = `${profile.school} ${profile.department}`;
}

function openProfileModal() {
  profileSchoolInput.value = profile.school;
  profileDeptInput.value = profile.department;
  profileNameInput.value = profile.name;
  profileGradeInput.value = profile.grade;
  profileModal.classList.add('active');
}

function closeProfileModal() {
  profileModal.classList.remove('active');
}

// Calculate and Update Progress Statistics
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  
  totalCountEl.textContent = total;
  completedCountEl.textContent = completed;
  pendingCountEl.textContent = pending;
  
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  progressPercentage.textContent = `${percent}%`;
  progressBarFill.style.width = `${percent}%`;
}

// Calculate D-Day Information
function getDDayInfo(deadlineStr) {
  if (!deadlineStr) return { text: '-', class: 'normal' };
  
  // Get pure dates without time
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const deadlineDate = new Date(deadlineStr);
  deadlineDate.setHours(0, 0, 0, 0);
  
  const diffTime = deadlineDate.getTime() - today.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) {
    return {
      text: `마감 초과 (D+${Math.abs(diffDays)})`,
      class: 'overdue'
    };
  } else if (diffDays === 0) {
    return {
      text: 'D-Day',
      class: 'urgent'
    };
  } else if (diffDays === 1) {
    return {
      text: 'D-1',
      class: 'urgent'
    };
  } else if (diffDays <= 3) {
    return {
      text: `D-${diffDays}`,
      class: 'upcoming'
    };
  } else {
    return {
      text: `D-${diffDays}`,
      class: 'normal'
    };
  }
}

// Render Task List
function render() {
  updateStats();
  
  // 1. Filter Tasks
  let filteredTasks = tasks.filter(task => {
    if (currentFilter === 'active') return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true; // 'all'
  });
  
  // 2. Sort Tasks
  filteredTasks.sort((a, b) => {
    if (currentSort === 'deadline-asc') {
      // Put invalid/empty dates at the end
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return new Date(a.deadline) - new Date(b.deadline);
    }
    
    if (currentSort === 'importance-desc') {
      const priorityWeights = { high: 3, medium: 2, low: 1 };
      const weightA = priorityWeights[a.importance] || 0;
      const weightB = priorityWeights[b.importance] || 0;
      if (weightB !== weightA) return weightB - weightA;
      // If same priority, sort by deadline ascending
      return new Date(a.deadline) - new Date(b.deadline);
    }
    
    if (currentSort === 'title-asc') {
      return a.title.localeCompare(b.title, 'ko');
    }
    
    return 0;
  });
  
  // 3. Render DOM
  if (filteredTasks.length === 0) {
    taskGridContainer.style.display = 'none';
    emptyStateView.style.display = 'flex';
  } else {
    taskGridContainer.style.display = 'grid';
    emptyStateView.style.display = 'none';
    
    taskGridContainer.innerHTML = '';
    
    filteredTasks.forEach(task => {
      const ddayInfo = getDDayInfo(task.deadline);
      const isCompleted = task.completed;
      
      const card = document.createElement('div');
      card.className = `task-card priority-${task.importance} ${isCompleted ? 'completed' : ''}`;
      
      // Formatting importance label
      const importanceLabels = { high: '상', medium: '중', low: '하' };
      const importanceText = importanceLabels[task.importance] || '보통';
      
      // Date formatting for UI display
      let formattedDate = '-';
      if (task.deadline) {
        const d = new Date(task.deadline);
        formattedDate = `${d.getFullYear().toString().slice(2)}.${(d.getMonth()+1).toString().padStart(2, '0')}.${d.getDate().toString().padStart(2, '0')}`;
      }
      
      card.innerHTML = `
        <div class="card-header-tags">
          <span class="subject-badge">${escapeHTML(task.subject || '일반')}</span>
          <span class="priority-badge ${task.importance}">${importanceText}</span>
        </div>
        <div class="card-body">
          <label class="checkbox-container">
            <input type="checkbox" ${isCompleted ? 'checked' : ''} data-id="${task.id}" class="task-checkbox">
            <span class="checkmark"></span>
          </label>
          <span class="task-title">${escapeHTML(task.title)}</span>
        </div>
        <div class="card-footer">
          <div class="deadline-info">
            <span class="dday-badge ${ddayInfo.class}">${ddayInfo.text}</span>
            <span class="date-text">${formattedDate} 마감</span>
          </div>
          <div class="card-actions">
            <button class="action-btn edit" data-id="${task.id}" title="수정">
              <i data-lucide="edit-3"></i>
            </button>
            <button class="action-btn delete" data-id="${task.id}" title="삭제">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </div>
      `;
      
      taskGridContainer.appendChild(card);
    });
    
    // Refresh Lucide icons inside dynamic components
    lucide.createIcons();
  }
}

// Escape HTML utility to prevent XSS
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

// Modal management
function openTaskModal(editTaskId = null) {
  taskForm.reset();
  
  if (editTaskId) {
    // Edit mode
    const task = tasks.find(t => t.id === editTaskId);
    if (!task) return;
    
    modalTitle.textContent = '일정 / 과제 수정';
    taskIdInput.value = task.id;
    taskTitleInput.value = task.title;
    
    // Preset subject selection handling
    const presetOptions = Array.from(taskSubjectSelect.options).map(opt => opt.value);
    if (presetOptions.includes(task.subject)) {
      taskSubjectSelect.value = task.subject;
      taskSubjectCustomInput.value = '';
      taskSubjectCustomInput.disabled = true;
      taskSubjectCustomInput.placeholder = '리스트에서 과목을 선택하셨습니다';
    } else {
      taskSubjectSelect.value = '';
      taskSubjectCustomInput.value = task.subject;
      taskSubjectCustomInput.disabled = false;
      taskSubjectCustomInput.placeholder = '직접 과목명을 입력하세요';
    }
    
    taskDeadlineInput.value = task.deadline;
    taskImportanceSelect.value = task.importance;
  } else {
    // Add mode
    modalTitle.textContent = '새로운 할일 추가';
    taskIdInput.value = '';
    taskSubjectSelect.value = '';
    taskSubjectCustomInput.value = '';
    taskSubjectCustomInput.disabled = false;
    taskSubjectCustomInput.placeholder = '직접 과목명을 입력하세요';
    
    // Default deadline to today
    taskDeadlineInput.value = new Date().toISOString().split('T')[0];
    taskImportanceSelect.value = 'medium';
  }
  
  taskModal.classList.add('active');
  taskTitleInput.focus();
}

function closeTaskModal() {
  taskModal.classList.remove('active');
}

// Delete Confirmation Modal Management
function openDeleteConfirm(taskId) {
  taskIdToDelete = taskId;
  confirmDeleteDialog.classList.add('active');
}

function closeDeleteConfirm() {
  confirmDeleteDialog.classList.remove('active');
  taskIdToDelete = null;
}

// Setup Event Listeners
function setupEventListeners() {
  // Profile Event Listeners
  editProfileBtn.addEventListener('click', openProfileModal);
  closeProfileModalBtn.addEventListener('click', closeProfileModal);
  cancelProfileModalBtn.addEventListener('click', closeProfileModal);
  
  profileModal.addEventListener('click', (e) => {
    if (e.target === profileModal) closeProfileModal();
  });
  
  profileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    profile.school = profileSchoolInput.value.trim();
    profile.department = profileDeptInput.value.trim();
    profile.name = profileNameInput.value.trim();
    profile.grade = profileGradeInput.value;
    saveProfile();
    renderProfile();
    closeProfileModal();
  });

  // Modal toggle listeners
  openAddModalBtn.addEventListener('click', () => openTaskModal());
  addFirstTaskBtn.addEventListener('click', () => openTaskModal());
  closeAddModalBtn.addEventListener('click', closeTaskModal);
  cancelModalBtn.addEventListener('click', closeTaskModal);
  
  // Close modal when clicking on overlay background
  taskModal.addEventListener('click', (e) => {
    if (e.target === taskModal) closeTaskModal();
  });
  
  // Subject dropdown interaction logic
  taskSubjectSelect.addEventListener('change', (e) => {
    const selectedVal = e.target.value;
    if (selectedVal !== '') {
      taskSubjectCustomInput.value = '';
      taskSubjectCustomInput.disabled = true;
      taskSubjectCustomInput.placeholder = '리스트에서 과목을 선택하셨습니다';
    } else {
      taskSubjectCustomInput.disabled = false;
      taskSubjectCustomInput.placeholder = '직접 과목명을 입력하세요';
      taskSubjectCustomInput.focus();
    }
  });

  // Handle Form Submit
  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const id = taskIdInput.value;
    const title = taskTitleInput.value.trim();
    const deadline = taskDeadlineInput.value;
    const importance = taskImportanceSelect.value;
    
    // Determine subject value
    let subject = taskSubjectSelect.value;
    if (!subject) {
      subject = taskSubjectCustomInput.value.trim() || '일반';
    }
    
    if (id) {
      // Edit existing task
      const taskIndex = tasks.findIndex(t => t.id === id);
      if (taskIndex > -1) {
        tasks[taskIndex] = {
          ...tasks[taskIndex],
          title,
          subject,
          deadline,
          importance
        };
      }
    } else {
      // Create new task
      const newTask = {
        id: Date.now().toString(),
        title,
        subject,
        deadline,
        importance,
        completed: false
      };
      tasks.push(newTask);
    }
    
    saveTasks();
    render();
    closeTaskModal();
  });

  // Task Grid Event Delegation (for checkboxes, edit and delete buttons)
  taskGridContainer.addEventListener('change', (e) => {
    if (e.target.classList.contains('task-checkbox')) {
      const id = e.target.getAttribute('data-id');
      const task = tasks.find(t => t.id === id);
      if (task) {
        task.completed = e.target.checked;
        saveTasks();
        render();
      }
    }
  });

  taskGridContainer.addEventListener('click', (e) => {
    // Locate the button element if clicking child elements
    const editBtn = e.target.closest('.action-btn.edit');
    const deleteBtn = e.target.closest('.action-btn.delete');
    
    if (editBtn) {
      const id = editBtn.getAttribute('data-id');
      openTaskModal(id);
    } else if (deleteBtn) {
      const id = deleteBtn.getAttribute('data-id');
      openDeleteConfirm(id);
    }
  });

  // Confirm delete events
  confirmCancelBtn.addEventListener('click', closeDeleteConfirm);
  confirmDeleteBtn.addEventListener('click', () => {
    if (taskIdToDelete) {
      tasks = tasks.filter(t => t.id !== taskIdToDelete);
      saveTasks();
      render();
      closeDeleteConfirm();
    }
  });
  
  confirmDeleteDialog.addEventListener('click', (e) => {
    if (e.target === confirmDeleteDialog) closeDeleteConfirm();
  });

  // Filter Tabs Event Listeners
  filterTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      filterTabs.forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      currentFilter = e.target.getAttribute('data-filter');
      render();
    });
  });

  // Sort Selection Event Listener
  sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    render();
  });
}

// Start the Application
document.addEventListener('DOMContentLoaded', initApp);
