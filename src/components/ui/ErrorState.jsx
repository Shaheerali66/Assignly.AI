export default function ErrorState({
  message = 'Something went wrong while loading data. Please try again.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        padding: '14px 16px',
        background: 'var(--danger-soft)',
        border: '1px solid #FECACA',
        borderLeft: '4px solid var(--danger)',
        borderRadius: 'var(--radius-sm)',
        color: '#991B1B',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
        <span
          className="material-symbols-outlined"
          style={{ fontSize: 20, color: 'var(--danger)', flexShrink: 0 }}
        >
          error
        </span>
        <span style={{ fontSize: 14, lineHeight: '20px' }}>{message}</span>
      </div>

      {typeof onRetry === 'function' && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onRetry}
          style={{
            borderColor: '#FECACA',
            color: 'var(--danger)',
            background: 'var(--bg-surface)',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>refresh</span>
          Retry
        </button>
      )}
    </div>
  );
}
