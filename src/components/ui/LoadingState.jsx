export default function LoadingState({ message = 'Loading data...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: '16px 20px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-secondary)',
        fontSize: 14,
      }}
    >
      <style>{`
        @keyframes assignly-spinner-rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
      <span
        aria-hidden="true"
        style={{
          width: 18,
          height: 18,
          borderRadius: '50%',
          border: '2px solid var(--border-default)',
          borderTopColor: 'var(--primary)',
          display: 'inline-block',
          flexShrink: 0,
          animation: 'assignly-spinner-rotate 0.75s linear infinite',
        }}
      />
      <span>{message}</span>
    </div>
  );
}
