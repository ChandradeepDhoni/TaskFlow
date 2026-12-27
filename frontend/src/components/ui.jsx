import { LoaderCircle } from 'lucide-react';

export function LoadingScreen({ label = 'Loading…' }) {
  return <div className="loading-screen"><LoaderCircle className="spin" size={21} /><span>{label}</span></div>;
}

export function InlineError({ message, onRetry }) {
  if (!message) return null;
  return <div className="error-banner" role="alert"><span>{message}</span>{onRetry && <button className="text-button" onClick={onRetry}>Try again</button>}</div>;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return <div className="empty-state"><div className="empty-icon">{Icon && <Icon size={23} />}</div><h3>{title}</h3><p>{description}</p>{action}</div>;
}
