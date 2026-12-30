import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAuth } from '../context/AuthContext';
import './AskAssiChat.css';

const API_BASE = 'http://127.0.0.1:8000';

const STARTER_PROMPTS = {
    employee: [
        'Mere overdue tasks kaun se hain?',
        'Mera workload summary batao',
        'Mujhe kaun sa task pehle karna chahiye?',
    ],
    teamLead: [
        'Meri team ka workload aur availability dikhao',
        'Kaun se tasks high risk hain?',
        'Meri team ke overdue tasks kaun se hain?',
    ],
    manager: [
        'High risk aur unassigned tasks kaun se hain?',
        'Team progress summary do',
        'Sabse zyada overloaded employee kaun hai?',
    ],
    admin: [
        'System overview aur user count by role batao',
        'AI weighting settings kya hain?',
        'Working calendar schedule dikhao',
    ],
};

export default function AskAssiChat() {
    const { user, token } = useAuth();
    const roleKey = user?.role || 'employee';
    const prompts = STARTER_PROMPTS[roleKey] || STARTER_PROMPTS.employee;

    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content: `Assalam-o-Alaikum${user?.name ? `, **${user.name}**` : ''}! Main **Ask Assi** hoon. Apne tasks, workload, ya team ke baare mein kuch bhi poochain.`,
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, loading]);

    const sendMessage = async (textToSend) => {
        const cleanText = (textToSend ?? input).trim();
        if (!cleanText || loading) return;

        setError('');
        setInput('');

        const historyForApi = messages
            .filter((m, idx) => idx > 0 || m.role === 'user')
            .map((m) => ({ role: m.role, content: m.content }));

        const updatedMessages = [...messages, { role: 'user', content: cleanText }];
        setMessages(updatedMessages);
        setLoading(true);

        try {
            const authToken =
                token ||
                localStorage.getItem('assignly_token') ||
                localStorage.getItem('token') ||
                localStorage.getItem('access_token');

            const res = await fetch(`${API_BASE}/api/ai/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
                },
                body: JSON.stringify({
                    message: cleanText,
                    history: historyForApi,
                }),
            });

            const data = await res.json().catch(() => ({}));

            if (res.status === 429) {
                setError(data?.detail || 'Ask Assi rate limit reached. Please wait a moment and try again.');
                return;
            }

            if (!res.ok) {
                setError(data?.detail || 'Could not reach Ask Assi. Please try again.');
                return;
            }

            setMessages((prev) => [
                ...prev,
                { role: 'assistant', content: data.reply || 'No response received.' },
            ]);
        } catch {
            setError('Network error: Unable to connect to Ask Assi server.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        sendMessage();
    };

    return (
        <div className="ask-assi-container">
            <div className="ask-assi-header">
                <div>
                    <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>
                            auto_awesome
                        </span>
                        Ask Assi
                    </h1>
                    <p className="page-header-subtitle">
                        Role-scoped AI workspace assistant ({roleKey})
                    </p>
                </div>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                        setError('');
                        setMessages([
                            {
                                role: 'assistant',
                                content: 'Chat cleared! Naya sawal poochain.',
                            },
                        ]);
                    }}
                >
                    Clear Chat
                </button>
            </div>

            {/* Starter Prompt Chips */}
            <div className="ask-assi-prompts">
                {prompts.map((prompt) => (
                    <button
                        key={prompt}
                        type="button"
                        className="ask-assi-chip"
                        disabled={loading}
                        onClick={() => sendMessage(prompt)}
                    >
                        {prompt}
                    </button>
                ))}
            </div>

            {/* Messages Area */}
            <div className="ask-assi-messages">
                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        className={`ask-assi-bubble-row ${msg.role === 'user' ? 'is-user' : 'is-assistant'}`}
                    >
                        <div className={`ask-assi-bubble ${msg.role === 'user' ? 'is-user' : 'is-assistant'}`}>
                            {msg.role === 'assistant' ? (
                                <div className="ask-assi-markdown">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {msg.content}
                                    </ReactMarkdown>
                                </div>
                            ) : (
                                <p style={{ margin: 0 }}>{msg.content}</p>
                            )}
                        </div>
                    </div>
                ))}

                {loading && (
                    <div className="ask-assi-bubble-row is-assistant">
                        <div className="ask-assi-bubble is-assistant ask-assi-thinking">
                            Ask Assi is thinking...
                        </div>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {error && (
                <div className="ask-assi-error" role="alert">
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>error</span>
                    <span>{error}</span>
                </div>
            )}

            {/* Input Bar */}
            <form className="ask-assi-input-bar" onSubmit={handleSubmit}>
                <input
                    type="text"
                    className="input-field"
                    placeholder="Ask Assi about tasks, workload, risks, or code..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={loading}
                />
                <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading || !input.trim()}
                >
                    {loading ? 'Sending...' : 'Send'}
                </button>
            </form>
        </div>
    );
}