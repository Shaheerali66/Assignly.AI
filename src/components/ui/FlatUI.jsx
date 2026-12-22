import { useState } from 'react';

export function BrandLogo({ size = 28, showWordmark = true }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <span
        style={{
          width: size,
          height: size,
          borderRadius: 6,
          background: 'var(--primary)',
          color: '#FFFFFF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 700,
          fontSize: Math.round(size * 0.56),
          lineHeight: 1,
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        A
      </span>
      {showWordmark && (
        <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Assignly
        </span>
      )}
    </span>
  );
}

export function getWorkloadTone(value) {
  if (value > 80) return { cls: 'danger', color: 'var(--danger)', soft: 'var(--danger-soft)', label: 'Overloaded' };
  if (value >= 50) return { cls: 'warning', color: 'var(--warning)', soft: 'var(--warning-soft)', label: 'Moderate' };
  return { cls: 'success', color: 'var(--success)', soft: 'var(--success-soft)', label: 'Available' };
}

export function WorkloadBar({ value = 0, showLabel = true, small = false, width }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const tone = getWorkloadTone(clamped);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: width || '100%' }}>
      <div className={`progress-bar ${small ? 'progress-bar-sm' : ''}`} style={{ flex: 1 }}>
        <div
          className={`progress-bar-fill ${tone.cls}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <span style={{ fontSize: 12, fontWeight: 600, color: tone.color, minWidth: 34, textAlign: 'right' }}>
          {clamped}%
        </span>
      )}
    </div>
  );
}

export function ProgressBar({ value = 0, tone = 'primary', showLabel = true, small = false }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const colorMap = {
    primary: 'var(--primary)',
    success: 'var(--success)',
    warning: 'var(--warning)',
    danger: 'var(--danger)',
    muted: 'var(--text-muted)',
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
      <div className={`progress-bar ${small ? 'progress-bar-sm' : ''}`} style={{ flex: 1 }}>
        <div
          className="progress-bar-fill"
          style={{ width: `${clamped}%`, background: colorMap[tone] || 'var(--primary)' }}
        />
      </div>
      {showLabel && (
        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', minWidth: 32, textAlign: 'right' }}>
          {clamped}%
        </span>
      )}
    </div>
  );
}

export function Avatar({ src, name = '?', size = 'md' }) {
  const [errored, setErrored] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('');

  if (!src || errored) {
    return (
      <span className={`avatar avatar-${size}`} aria-label={name}>
        {initials || '?'}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={name}
      className={`avatar avatar-${size}`}
      onError={() => setErrored(true)}
    />
  );
}

export function StatusBadge({ status }) {
  const map = {
    'To Do': 'badge-neutral',
    'Assigned': 'badge-info',
    'In Progress': 'badge-primary',
    'Under Review': 'badge-warning',
    'Blocked': 'badge-danger',
    'Completed': 'badge-success',
    'At Risk': 'badge-danger',
    'On Track': 'badge-success',
  };
  return <span className={`badge ${map[status] || 'badge-neutral'}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const p = (priority || '').toLowerCase();
  const cls = p === 'critical' || p === 'high' ? 'badge-danger' : p === 'medium' ? 'badge-warning' : 'badge-neutral';
  return <span className={`badge ${cls}`}>{priority}</span>;
}

export function RiskBadge({ risk }) {
  const r = (risk || '').toLowerCase();
  const cls = r === 'high' ? 'badge-danger' : r === 'medium' ? 'badge-warning' : 'badge-success';
  return <span className={`badge ${cls}`}>{risk}</span>;
}

export function EmptyState({ icon = 'inbox', title, description, actionLabel, onAction }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</div>
      {description && (
        <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 380 }}>{description}</p>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function SkeletonBlock({ height = 16, width = '100%', style = {} }) {
  return <span className="skeleton" style={{ height, width, ...style }} />;
}

export function ProficiencyLabel(value = 0) {
  if (value >= 85) return 'Advanced';
  if (value >= 65) return 'Intermediate';
  return 'Beginner';
}
