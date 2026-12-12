import './LoadingStore.css';

export default function LoadingStore({ text = 'Loading exhibition...' }) {
  return (
    <div
      className="min-h-[60vh] flex flex-col items-center justify-center bg-canvas text-ink px-4"
      role="status"
      aria-label={text}
    >
      <div className="w-14 h-14 border border-grid flex items-center justify-center relative mb-4 bg-surface">
        <span className="font-display font-bold text-xl tracking-tight">V</span>
        <span className="loading-store-bar" aria-hidden="true" />
      </div>
      <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">{text}</p>
    </div>
  );
}
