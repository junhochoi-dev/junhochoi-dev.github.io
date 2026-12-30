---
layout: default
title: ToDo
permalink: /todo/
---

<div class="page-banner">
<h1 class="page-banner-title">ToDo</h1>
<p class="page-banner-desc">진행 중이거나 앞으로 할 작업 목록을 관리합니다.</p>
</div>

<div id="todo-admin-bar" class="todo-admin-card" hidden>
  <form id="todo-add-form" class="todo-add-form">
    <select id="todo-status" aria-label="상태">
      <option value="todo">TODO</option>
      <option value="doing">DOING</option>
      <option value="done">DONE</option>
    </select>
    <input type="text" id="todo-title" placeholder="할 일을 입력하세요" required />
    <input type="text" id="todo-category" placeholder="분류 (예: Blog)" />
    <input type="text" id="todo-due" placeholder="목표 (예: 2026.12)" />
    <button type="submit" class="todo-add-btn">추가</button>
  </form>
  <p class="todo-admin-hint">상태 배지를 클릭하면 <code>TODO → DOING → DONE</code> 순으로 변경됩니다.</p>
</div>

<div class="info-card">
<div class="todo-header">
<span>상태</span>
<span>할 일</span>
<span>분류</span>
<span class="col-date">목표</span>
</div>
<ul class="todo-list" id="todo-list">
{% for item in site.data.todo %}
<li class="{% if item.status == 'done' %}todo-done{% endif %}" data-static="true">
<span>
{% if item.status == 'done' %}
<span class="edu-badge edu-badge-primary">DONE</span>
{% elsif item.status == 'doing' %}
<span class="edu-badge edu-badge-doing">DOING</span>
{% else %}
<span class="edu-badge edu-badge-secondary">TODO</span>
{% endif %}
</span>
<span class="col-name todo-title">{{ item.title }}</span>
<span class="col-issuer">{{ item.category }}</span>
<span class="col-date">{{ item.due }}</span>
</li>
{% endfor %}
</ul>
</div>

<style>
  #todo-admin-bar[hidden] {
    display: none !important;
  }
  .todo-admin-card {
    margin-bottom: 1rem;
    padding: 1rem 1.25rem;
    border: 1px solid var(--c-line);
    border-radius: 14px;
    background: var(--c-bg);
  }
  .todo-add-form {
    display: grid;
    grid-template-columns: 100px 1fr 140px 130px 80px;
    gap: 8px;
  }
  .todo-add-form select,
  .todo-add-form input {
    height: 40px;
    padding: 0 10px;
    border: 1px solid var(--c-line);
    border-radius: 8px;
    background: var(--c-bg-sub);
    color: var(--c-text);
    font-family: inherit;
    font-size: 0.9rem;
    box-sizing: border-box;
    outline: none;
  }
  .todo-add-form select:focus,
  .todo-add-form input:focus {
    border-color: var(--c-point);
    background: var(--c-bg);
  }
  .todo-add-btn {
    height: 40px;
    border: 0;
    border-radius: 8px;
    background: var(--c-point);
    color: #FFFFFF;
    font-family: inherit;
    font-size: 0.9rem;
    font-weight: 700;
    cursor: pointer;
  }
  .todo-add-btn:hover {
    background: var(--c-point-hover);
  }
  .todo-admin-hint {
    margin: 0.6rem 0 0 0;
    font-size: 0.8rem;
    color: var(--c-text-sub);
  }
  .todo-status-btn {
    border: 0;
    padding: 0;
    background: none;
    cursor: pointer;
  }
  .todo-del-btn {
    margin-left: 8px;
    border: 0;
    background: none;
    color: var(--c-text-mute);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
  }
  .todo-del-btn:hover {
    color: #E5484D;
  }
  @media (max-width: 768px) {
    .todo-add-form {
      grid-template-columns: 1fr 1fr;
    }
    .todo-add-form #todo-title,
    .todo-add-form .todo-add-btn {
      grid-column: 1 / -1;
    }
  }
</style>

<script>
  (function () {
    const listEl = document.getElementById('todo-list');
    const adminBar = document.getElementById('todo-admin-bar');
    const addForm = document.getElementById('todo-add-form');
    const statusSel = document.getElementById('todo-status');
    const titleInput = document.getElementById('todo-title');
    const catInput = document.getElementById('todo-category');
    const dueInput = document.getElementById('todo-due');
    let dbTodos = null;

    function badgeHtml(status) {
      if (status === 'done') return '<span class="edu-badge edu-badge-primary">DONE</span>';
      if (status === 'doing') return '<span class="edu-badge edu-badge-doing">DOING</span>';
      return '<span class="edu-badge edu-badge-secondary">TODO</span>';
    }

    function nextStatus(status) {
      if (status === 'todo') return 'doing';
      if (status === 'doing') return 'done';
      return 'todo';
    }

    function renderTodos() {
      const isAuthed = !!window.siteAuthUser;
      if (adminBar) adminBar.hidden = !isAuthed;
      if (!dbTodos || dbTodos.length === 0) return;

      listEl.innerHTML = '';
      dbTodos.forEach(function (item) {
        const li = document.createElement('li');
        if (item.status === 'done') li.className = 'todo-done';

        const statusWrap = document.createElement('span');
        if (isAuthed) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'todo-status-btn';
          btn.title = '상태 변경';
          btn.innerHTML = badgeHtml(item.status);
          btn.addEventListener('click', async function () {
            const sb = window.getSupabase();
            const next = nextStatus(item.status);
            const { error } = await sb.from('todo_items').update({ status: next }).eq('id', item.id);
            if (!error) {
              item.status = next;
              renderTodos();
            }
          });
          statusWrap.appendChild(btn);
        } else {
          statusWrap.innerHTML = badgeHtml(item.status);
        }

        const titleEl = document.createElement('span');
        titleEl.className = 'col-name todo-title';
        titleEl.textContent = item.title;

        const catEl = document.createElement('span');
        catEl.className = 'col-issuer';
        catEl.textContent = item.category || '';

        const dateEl = document.createElement('span');
        dateEl.className = 'col-date';
        dateEl.textContent = item.due || '';
        if (isAuthed) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'todo-del-btn';
          delBtn.textContent = '삭제';
          delBtn.addEventListener('click', async function () {
            const sb = window.getSupabase();
            const { error } = await sb.from('todo_items').delete().eq('id', item.id);
            if (!error) {
              dbTodos = dbTodos.filter(function (x) { return x.id !== item.id; });
              renderTodos();
            }
          });
          dateEl.appendChild(delBtn);
        }

        li.appendChild(statusWrap);
        li.appendChild(titleEl);
        li.appendChild(catEl);
        li.appendChild(dateEl);
        listEl.appendChild(li);
      });
    }

    async function loadTodosFromDB() {
      if (typeof window.getSupabase !== 'function') {
        setTimeout(loadTodosFromDB, 50);
        return;
      }
      const sb = window.getSupabase();
      const { data, error } = await sb
        .from('todo_items')
        .select('id, status, title, category, due, sort_order, created_at')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        dbTodos = data;
      } else if (!error && Array.isArray(data)) {
        dbTodos = [];
      }
      renderTodos();
    }

    if (addForm) {
      addForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!window.siteAuthUser || typeof window.getSupabase !== 'function') return;
        const title = titleInput.value.trim();
        if (!title) return;
        const sb = window.getSupabase();
        const { data, error } = await sb
          .from('todo_items')
          .insert({
            status: statusSel.value,
            title: title,
            category: catInput.value.trim() || 'General',
            due: dueInput.value.trim()
          })
          .select()
          .single();
        if (!error && data) {
          if (!Array.isArray(dbTodos)) dbTodos = [];
          dbTodos.unshift(data);
          titleInput.value = '';
          catInput.value = '';
          dueInput.value = '';
          renderTodos();
        } else if (error) {
          alert('저장 실패: ' + error.message);
        }
      });
    }

    window.addEventListener('site-auth-change', function () {
      renderTodos();
    });

    loadTodosFromDB();
  })();
</script>
