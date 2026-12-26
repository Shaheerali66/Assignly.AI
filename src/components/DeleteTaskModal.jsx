import { useState, useEffect } from 'react';

const CONFIRM_PHRASE = 'Yes I want to delete';

export default function DeleteTaskModal({ task, isOpen, onClose, onConfirm }) {
    const [confirmText, setConfirmText] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            setConfirmText('');
            setError('');
            setDeleting(false);
        }
    }, [isOpen, task?.id]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !deleting) onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, deleting, onClose]);

    if (!isOpen || !task) return null;

    const isMatch = confirmText.trim() === CONFIRM_PHRASE;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isMatch || deleting) return;

        setDeleting(true);
        setError('');
        try {
            await onConfirm(task.id);
            onClose();
        } catch (err) {
            setError(err?.message || 'Failed to delete task. Please try again.');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-task-title"
            onClick={(e) => {
                if (e.target === e.currentTarget && !deleting) onClose();
            }}
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 1000,
                backgroundColor: 'rgba(15, 23, 42, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
            }}
        >
            <div
                className="card"
                style={{
                    width: '100%',
                    maxWidth: 440,
                    backgroundColor: 'var(--bg-surface, #ffffff)',
                    borderRadius: 12,
                    padding: 24,
                    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <span
                        className="material-symbols-outlined"
                        style={{ color: '#dc2626', fontSize: 24 }}
                    >
                        delete_forever
                    </span>
                    <h2
                        id="delete-task-title"
                        style={{ margin: 0, fontSize: 18, color: 'var(--text-primary, #0f172a)' }}
                    >
                        Delete Task
                    </h2>
                </div>

                <p style={{ fontSize: 14, color: 'var(--text-secondary, #475569)', margin: '0 0 12px' }}>
                    Are you sure you want to permanently delete{' '}
                    <strong style={{ color: 'var(--text-primary, #0f172a)' }}>"{task.title}"</strong>?
                    This action cannot be undone.
                </p>

                <form onSubmit={handleSubmit}>
                    <label
                        htmlFor="delete-confirm-input"
                        style={{
                            display: 'block',
                            fontSize: 13,
                            color: 'var(--text-secondary, #475569)',
                            marginBottom: 6,
                        }}
                    >
                        Type <strong style={{ color: '#dc2626', userSelect: 'all' }}>{CONFIRM_PHRASE}</strong> to confirm:
                    </label>
                    <input
                        id="delete-confirm-input"
                        type="text"
                        className="input-field"
                        style={{ width: '100%', marginBottom: error ? 8 : 16 }}
                        placeholder={CONFIRM_PHRASE}
                        value={confirmText}
                        onChange={(e) => setConfirmText(e.target.value)}
                        disabled={deleting}
                        autoFocus
                        autoComplete="off"
                    />

                    {error && (
                        <p style={{ fontSize: 13, color: '#dc2626', margin: '0 0 12px' }}>
                            {error}
                        </p>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                            disabled={deleting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn"
                            disabled={!isMatch || deleting}
                            style={{
                                backgroundColor: isMatch && !deleting ? '#dc2626' : '#fca5a5',
                                color: '#ffffff',
                                border: 'none',
                                cursor: isMatch && !deleting ? 'pointer' : 'not-allowed',
                            }}
                        >
                            {deleting ? 'Deleting...' : 'Delete Task'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}