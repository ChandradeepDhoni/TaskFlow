import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Check, CheckSquare2, CircleDashed, Filter, ListFilter, LoaderCircle, Pencil, Plus, Search, SlidersHorizontal, Trash2, UserRound, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import TaskDialog from '../components/TaskDialog';
import { EmptyState, InlineError, LoadingScreen } from '../components/ui';

function formatDate(value) {
  if (!value) return 'No due date';
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function TasksPage() {
  const [tasks, setTasks] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [search, setSearch] = useState(''); const [status, setStatus] = useState(''); const [priority, setPriority] = useState(''); const [assignedTo, setAssignedTo] = useState('');
  const [dialog, setDialog] = useState(null); const [deletingId, setDeletingId] = useState(''); const [showFilters, setShowFilters] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const query = new URLSearchParams();
      if (search.trim()) query.set('search', search.trim());
      if (status) query.set('status', status);
      if (priority) query.set('priority', priority);
      if (assignedTo.trim()) query.set('assignedTo', assignedTo.trim());
      const data = await apiRequest(`/tasks${query.size ? `?${query}` : ''}`);
      setTasks(data.tasks);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [search, status, priority, assignedTo]);
  useEffect(() => { const timer = setTimeout(load, search ? 250 : 0); return () => clearTimeout(timer); }, [load, search]);

  async function saveTask() { setDialog(null); await load(); }
  async function deleteTask(task) {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return;
    setDeletingId(task.id); setError('');
    try { await apiRequest(`/tasks/${task.id}`, { method: 'DELETE' }); await load(); }
    catch (err) { setError(err.message); }
    finally { setDeletingId(''); }
  }
  function resetFilters() { setSearch(''); setStatus(''); setPriority(''); setAssignedTo(''); }
  const hasFilters = Boolean(search || status || priority || assignedTo);
  const filterCount = [status, priority, assignedTo].filter(Boolean).length;

  return <div className="tasks-page"><div className="page-heading"><div><div className="page-kicker"><span className="live-dot" /> STAY ON TRACK</div><h1>My tasks</h1><p>Everything you need to move forward, all in one place.</p></div><button className="button button-primary" onClick={() => setDialog({ task: null })}><Plus size={17} /> New task</button></div>
    <InlineError message={error} onRetry={load} />
    <section className="tasks-toolbar"><div className="search-field"><Search size={17} /><input aria-label="Search tasks by title" placeholder="Search your tasks…" value={search} onChange={(e) => setSearch(e.target.value)} />{search && <button aria-label="Clear search" className="clear-search" onClick={() => setSearch('')}><X size={15} /></button>}<kbd>⌘ K</kbd></div><button className={`button button-filter ${showFilters ? 'filter-active' : ''}`} onClick={() => setShowFilters((v) => !v)}><SlidersHorizontal size={16} /> Filters{filterCount > 0 && <span className="filter-count">{filterCount}</span>}</button><span className="task-count"><span className="count-dot" />{loading ? 'Loading' : `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`}</span></section>
    {showFilters && <section className="filter-panel"><div className="filter-field"><label htmlFor="filter-status">Status</label><select id="filter-status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>To Do</option><option>In Progress</option><option>Completed</option></select></div><div className="filter-field"><label htmlFor="filter-priority">Priority</label><select id="filter-priority" value={priority} onChange={(e) => setPriority(e.target.value)}><option value="">All priorities</option><option>Low</option><option>Medium</option><option>High</option></select></div><div className="filter-field"><label htmlFor="filter-assignee">Assigned to</label><input id="filter-assignee" placeholder="Team member" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} /></div>{hasFilters && <button className="reset-filters" onClick={resetFilters}><X size={14} /> Clear filters</button>}</section>}
    <section className="task-list-panel"><div className="task-list-header"><div className="list-heading-icon"><CheckSquare2 size={17} /></div><div><h2>All tasks</h2><span>{hasFilters ? 'Filtered results' : 'Your personal task list'}</span></div><span className="list-header-count">{tasks.length}</span></div>
      {loading ? <div className="list-loading"><LoaderCircle size={20} className="spin" /> Loading your tasks…</div> : error ? <div className="list-loading list-error" role="status">Task data is unavailable. Use “Try again” above to reload.</div> : !tasks.length ? <EmptyState icon={hasFilters ? ListFilter : CircleDashed} title={hasFilters ? 'No matching tasks' : 'Nothing on your list yet'} description={hasFilters ? 'Try adjusting your search or filters.' : 'Create your first task and give your day a little direction.'} action={hasFilters ? <button className="button button-quiet button-small" onClick={resetFilters}><X size={14} /> Clear filters</button> : <button className="button button-primary button-small" onClick={() => setDialog({ task: null })}><Plus size={15} /> Create a task</button>} /> : <div className="task-list">{tasks.map((task) => <article className="task-row" key={task.id}><span className={`task-check ${task.status === 'Completed' ? 'is-done' : ''}`}>{task.status === 'Completed' && <Check size={12} />}</span><div className="task-main"><div className="task-title-line"><h3>{task.title}</h3><span className={`priority-pill priority-${task.priority.toLowerCase()}`}><span />{task.priority}</span></div>{task.description && <p className="task-description">{task.description}</p>}<div className="task-meta"><span className={`status-pill status-${task.status.toLowerCase().replace(' ', '-')}`}>{task.status}</span><span className="meta-item"><UserRound size={13} />{task.assignedTo || 'Unassigned'}</span><span className="meta-item"><CalendarDays size={13} />{formatDate(task.dueDate)}</span></div></div><div className="task-actions"><button className="icon-button task-action" aria-label={`Edit ${task.title}`} title="Edit task" onClick={() => setDialog({ task })}><Pencil size={16} /></button><button className="icon-button task-action delete-action" aria-label={`Delete ${task.title}`} title="Delete task" disabled={deletingId === task.id} onClick={() => deleteTask(task)}>{deletingId === task.id ? <LoaderCircle size={16} className="spin" /> : <Trash2 size={16} />}</button></div></article>)}</div>}
    </section><div className="tasks-bottom-note"><Filter size={14} /><span>Tasks stay in sync with your TaskFlow workspace.</span></div>
    {dialog && <TaskDialog task={dialog.task} onClose={() => setDialog(null)} onSaved={saveTask} />}
  </div>;
}
