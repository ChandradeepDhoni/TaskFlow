import { useEffect, useState } from 'react';
import { CalendarDays, Check, X } from 'lucide-react';
import { apiRequest } from '../api/client';

const blankTask = { title: '', description: '', assignedTo: '', status: 'To Do', priority: 'Medium', dueDate: '' };

export default function TaskDialog({ task, onClose, onSaved }) {
  const [form, setForm] = useState(blankTask);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const editing = Boolean(task);
  useEffect(() => {
    setForm(task ? { title: task.title || '', description: task.description || '', assignedTo: task.assignedTo || '', status: task.status || 'To Do', priority: task.priority || 'Medium', dueDate: task.dueDate?.slice(0, 10) || '' } : blankTask);
  }, [task]);
  function change(event) { setForm((old) => ({ ...old, [event.target.name]: event.target.value })); }
  async function submit(event) {
    event.preventDefault(); setError('');
    if (form.title.trim().length < 1 || form.title.trim().length > 200) return setError('Add a title between 1 and 200 characters.');
    setBusy(true);
    try {
      const data = await apiRequest(editing ? `/tasks/${task.id}` : '/tasks', { method: editing ? 'PUT' : 'POST', body: { ...form, title: form.title.trim(), dueDate: form.dueDate || null } });
      await onSaved(data.task);
    } catch (err) { setError(err.details?.join(' ') || err.message); }
    finally { setBusy(false); }
  }
  return <div className="dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="task-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div className="dialog-head"><div><span className="panel-eyebrow">TASK DETAILS</span><h2 id="dialog-title">{editing ? 'Edit task' : 'Create a task'}</h2><p>Keep the details clear and the next step simple.</p></div><button type="button" className="icon-button dialog-close" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></div><form onSubmit={submit} className="task-form">
    <label htmlFor="task-title">Task title <span className="required-star">*</span></label><input id="task-title" name="title" autoFocus maxLength={200} placeholder="e.g. Prepare the project brief" value={form.title} onChange={change} />
    <label htmlFor="task-description">Description <span className="optional-label">OPTIONAL</span></label><textarea id="task-description" name="description" rows="3" maxLength={5000} placeholder="Add a few helpful details…" value={form.description} onChange={change} />
    <label htmlFor="task-assignee">Assigned team member <span className="optional-label">OPTIONAL</span></label><input id="task-assignee" name="assignedTo" maxLength={100} placeholder="Name of a teammate" value={form.assignedTo} onChange={change} />
    <div className="form-two-col"><div><label htmlFor="task-status">Status</label><select id="task-status" name="status" value={form.status} onChange={change}><option>To Do</option><option>In Progress</option><option>Completed</option></select></div><div><label htmlFor="task-priority">Priority</label><select id="task-priority" name="priority" value={form.priority} onChange={change}><option>Low</option><option>Medium</option><option>High</option></select></div></div>
    <label htmlFor="task-due">Due date <span className="optional-label">OPTIONAL</span></label><div className="date-input-wrap"><CalendarDays size={16} /><input id="task-due" name="dueDate" type="date" value={form.dueDate} onChange={change} /></div>
    {error && <div className="auth-error" role="alert">{error}</div>}<div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create task'}{!busy && <Check size={16} />}</button></div>
  </form></section></div>;
}
