import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, CheckCircle2, CircleDashed, Clock3, ListTodo, Plus, Sparkles, Target, TrendingUp, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EmptyState, InlineError, LoadingScreen } from '../components/ui';

const stats = [
  { key: 'totalTasks', label: 'Total tasks', icon: ListTodo, tone: 'blue', footer: 'Across your workspace' },
  { key: 'toDo', label: 'To do', icon: CircleDashed, tone: 'violet', footer: 'Ready when you are' },
  { key: 'inProgress', label: 'In progress', icon: Clock3, tone: 'amber', footer: 'Work in motion' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, tone: 'green', footer: 'Nice work so far' },
  { key: 'highPriority', label: 'High priority', icon: Zap, tone: 'rose', footer: 'Worth a closer look' }
];

function dateLabel(value) {
  if (!value) return 'No due date';
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [dashboard, list] = await Promise.all([apiRequest('/tasks/dashboard'), apiRequest('/tasks')]);
      setSummary(dashboard);
      setRecent(list.tasks.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5));
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingScreen label="Getting your workspace ready…" />;
  const completedPct = summary?.totalTasks ? Math.round((summary.completed / summary.totalTasks) * 100) : 0;
  return <div className="dashboard-page">
    <div className="page-heading"><div><div className="page-kicker"><span className="live-dot" /> YOUR WORKSPACE</div><h1>Good to see you, {user?.name?.split(' ')[0]}<span className="wave">✦</span></h1><p>Here’s what’s happening with your work today.</p></div><Link to="/tasks" className="button button-primary"><Plus size={17} /> New task</Link></div>
    <InlineError message={error} onRetry={load} />
    {summary && <>
      <section className="stats-grid" aria-label="Task statistics">{stats.map(({ key, label, icon: Icon, tone, footer }, index) => <article className={`stat-card stat-${tone}`} key={key} style={{ '--card-index': index }}><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={17} /></span></div><div className="stat-value">{summary[key]}</div><div className="stat-foot"><span className="stat-mini-dot" />{footer}</div><div className="stat-accent" /></article>)}</section>
      <section className="dashboard-lower"><article className="panel recent-panel"><div className="panel-heading"><div><span className="panel-eyebrow">YOUR QUEUE</span><h2>Recent tasks</h2></div><Link className="subtle-link" to="/tasks">View all <ArrowRight size={15} /></Link></div>
        {!recent.length ? <EmptyState icon={Target} title="A clear runway" description="Your tasks will show up here once you add one." action={<Link className="button button-primary button-small" to="/tasks"><Plus size={15} /> Add your first task</Link>} /> : <div className="recent-list">{recent.map((task) => <div className="recent-row" key={task.id}><span className={`task-check ${task.status === 'Completed' ? 'is-done' : ''}`}>{task.status === 'Completed' && <Check size={12} />}</span><div className="recent-task-copy"><strong>{task.title}</strong><span>{task.assignedTo ? `Assigned to ${task.assignedTo}` : 'Unassigned'}</span></div><span className={`status-pill status-${task.status.toLowerCase().replace(' ', '-')}`}>{task.status}</span><span className="recent-date"><CalendarDays size={14} />{dateLabel(task.dueDate)}</span></div>)}</div>}
      </article>
      <aside className="progress-panel"><div className="progress-head"><span className="progress-icon"><TrendingUp size={18} /></span><span className="progress-label">YOUR MOMENTUM</span></div><div className="progress-number">{completedPct}<span>%</span></div><p>of your tasks are complete</p><div className="progress-track"><span style={{ width: `${completedPct}%` }} /></div><div className="progress-foot"><span>{summary.completed} finished</span><span>{summary.totalTasks} total</span></div><div className="progress-divider" /><div className="progress-note"><Sparkles size={15} /><span>Every completed task is a little win. Keep it going.</span></div></aside></section>
      <section className="dashboard-footer-note"><div className="footer-note-icon"><CheckCircle2 size={17} /></div><span><strong>You’re building good habits.</strong> One focused step at a time.</span><Link to="/tasks" aria-label="Go to your tasks"><ArrowUpRight size={18} /></Link></section>
    </>}
  </div>;
}
