// Client-side add / edit / delete reminders (uses localStorage)
// Defensive: works with your current all.html markup and moves existing .reminder nodes into a managed container.

document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'reminders_v1';

  const addArea = document.querySelector('.add-reminder');
  if (!addArea) return; // nothing to do on this page

  const input = document.getElementById('new-reminder-input') || addArea.querySelector('input');
  const addBtn = document.getElementById('add-reminder-btn') || addArea.querySelector('.add-btn') || addArea.querySelector('button');
  if (!input || !addBtn) return;

  // find or create container for reminders
  let container = document.getElementById('reminders-container') || document.querySelector('.reminders-list') || document.querySelector('.reminder-container');
  if (!container) {
    const sectionTitle = document.querySelector('.section-title');
    container = document.createElement('div');
    container.id = 'reminders-container';
    container.className = 'reminders-list';
    if (sectionTitle && sectionTitle.parentNode) {
      sectionTitle.parentNode.insertBefore(container, sectionTitle.nextSibling);
    } else {
      // fallback: insert before addArea
      addArea.parentNode.insertBefore(container, addArea);
    }

    // move any existing .reminder elements into the new container
    const existing = Array.from(document.querySelectorAll('.reminder'));
    existing.forEach(n => container.appendChild(n));
  }

  // load reminders from storage or seed from DOM
  let reminders = loadFromStorage();
  if (!reminders || reminders.length === 0) {
    reminders = readRemindersFromDOM();
    saveToStorage(reminders);
  }

  render();

  // prevent anchor/navigation if button is wrapped in <a>
  const outerAnchor = addBtn.closest && addBtn.closest('a');
  if (outerAnchor) {
    outerAnchor.addEventListener('click', (e) => {
      e.preventDefault();
      addReminder(input.value);
    });
  }

  addBtn.addEventListener('click', (e) => {
    e.preventDefault();
    addReminder(input.value);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addReminder(input.value);
    }
  });

  // delegated handler for edit/delete
  container.addEventListener('click', (e) => {
    const del = e.target.closest && e.target.closest('.delete-btn');
    if (del) {
      const id = del.dataset.id;
      if (id) deleteReminder(id);
      return;
    }
    const edit = e.target.closest && e.target.closest('.edit-btn');
    if (edit) {
      const id = edit.dataset.id;
      if (id) editReminder(id);
    }
  });

  // ---------- helpers ----------
  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveToStorage(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function readRemindersFromDOM() {
    const list = [];
    const nodes = container.querySelectorAll('.reminder');
    nodes.forEach(n => {
      const titleEl = n.querySelector('.reminder-title') || n.querySelector('span');
      const dateEl = n.querySelector('.reminder-date');
      list.push({
        id: (n.dataset.id) ? n.dataset.id : (Date.now().toString() + Math.random().toString(36).slice(2,6)),
        text: titleEl ? titleEl.textContent.trim() : (n.textContent || '').trim(),
        date: dateEl ? dateEl.textContent.trim() : ''
      });
    });
    return list;
  }

  function render() {
    // remove only JS-managed nodes (class=reminder) and "no-reminders"
    Array.from(container.querySelectorAll('.reminder')).forEach(n => n.remove());
    Array.from(container.querySelectorAll('.no-reminders')).forEach(n => n.remove());

    if (!reminders || reminders.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'no-reminders';
      empty.textContent = 'No reminders yet';
      container.appendChild(empty);
      return;
    }

    reminders.forEach(item => container.appendChild(createReminderElement(item)));
  }

  function createReminderElement(item) {
    const rem = document.createElement('div');
    rem.className = 'reminder';
    rem.dataset.id = item.id;

    rem.innerHTML = `
      <div class="reminder-left">
        <div class="circle"></div>
        <div class="reminder-text">
          <span class="reminder-title">${escapeHtml(item.text)}</span>
          <span class="reminder-date">${escapeHtml(item.date || '')}</span>
        </div>
      </div>
      <div class="reminder-actions">
        <button class="edit-btn" data-id="${item.id}" type="button">Edit</button>
        <button class="delete-btn" data-id="${item.id}" type="button">Delete</button>
      </div>
    `;
    return rem;
  }

  function addReminder(text) {
    if (!text || !text.trim()) return;
    const newRem = {
      id: Date.now().toString() + Math.random().toString(36).slice(2,6),
      text: text.trim(),
      date: '' // add date logic if you want
    };
    reminders.unshift(newRem);
    saveToStorage(reminders);
    render();
    input.value = '';
    input.focus();
  }

  function deleteReminder(id) {
    reminders = reminders.filter(r => r.id !== id);
    saveToStorage(reminders);
    render();
  }

  function editReminder(id) {
    const idx = reminders.findIndex(r => r.id === id);
    if (idx === -1) return;
    const newText = prompt('Edit reminder', reminders[idx].text);
    if (newText === null) return;
    reminders[idx].text = newText.trim();
    saveToStorage(reminders);
    render();
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>"']/g, s => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[s]));
  }
});