import { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { USER_EMPLOYEE_MAP } from '../../types/constants';
import './TeamChatFloating.css';

export default function TeamChatFloating() {
  const { user } = useAuth();
  const { teamChatMessages, sendTeamChatMessage, teams, employees } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);

  // Determine active employee and team
  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || (user?.role === 'teamLead' ? 'e5' : user?.role === 'employee' ? 'e1' : null);
  const currentEmployee = employees.find(e => e.id === currentEmpId);

  // Find team for current user (either lead or member)
  const currentTeam = teams.find(t => t.lead === currentEmpId || t.members?.includes(currentEmpId)) || teams[0];

  // Access check: only show chat for team leads and active team members
  const isDeactivated = currentEmployee?.status === 'deactivated' || user?.status === 'deactivated';
  const hasAccess = user && (user.role === 'teamLead' || user.role === 'employee') && currentTeam;

  // Filter messages for current team
  const chatMessages = teamChatMessages.filter(m => m.teamId === currentTeam?.id);

  const teamRoster = employees.filter(e => currentTeam?.members?.includes(e.id) || e.id === currentTeam?.lead);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [chatMessages.length, isOpen]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim() || isDeactivated) return;

    sendTeamChatMessage({
      teamId: currentTeam.id,
      text: inputText.trim(),
      senderId: currentEmpId || 'e1',
    });

    setInputText('');
  };

  if (!hasAccess) return null;

  return (
    <div className="team-chat-widget-wrap">
      {/* Floating Chat Trigger Button */}
      {!isOpen && (
        <button className="chat-floating-btn animate-scale-in" onClick={() => setIsOpen(true)}>
          <span className="material-symbols-outlined" style={{ fontSize: 24 }}>forum</span>
          <span className="chat-floating-label">Team Chat</span>
          {chatMessages.length > 0 && <span className="chat-unread-dot" />}
        </button>
      )}

      {/* Chat Window Panel */}
      {isOpen && (
        <div className="chat-window-panel card animate-fade-up">
          {/* Header */}
          <div className="chat-header">
            <div className="chat-header-info">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: 20 }}>groups</span>
                <span className="text-body-md" style={{ fontWeight: 700 }}>{currentTeam?.name} Chat</span>
              </div>
              <div className="chat-members-row">
                {teamRoster.slice(0, 5).map(m => (
                  <span key={m.id} className="chat-member-chip" title={`${m.name} (${m.title})`}>
                    {m.name.split(' ')[0]}
                  </span>
                ))}
              </div>
            </div>
            <button className="icon-btn" onClick={() => setIsOpen(false)}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {/* Messages List */}
          <div className="chat-messages-container hide-scrollbar">
            {chatMessages.map((msg) => {
              const isMe = msg.senderId === currentEmpId;
              const senderEmp = employees.find(e => e.id === msg.senderId);
              const isSenderDeactivated = senderEmp?.status === 'deactivated';

              return (
                <div key={msg.id} className={`chat-message-item ${isMe ? 'is-me' : ''}`}>
                  {!isMe && (
                    <img src={msg.avatar || senderEmp?.avatar} alt="" className="user-avatar-sm" />
                  )}
                  <div className="chat-bubble-wrap">
                    {!isMe && (
                      <div className="chat-sender-meta">
                        <span className="text-caption" style={{ fontWeight: 700 }}>{msg.senderName}</span>
                        <span className="text-caption" style={{ color: 'var(--on-surface-variant)', fontSize: 10 }}>
                          • {msg.senderRole} {isSenderDeactivated && '(Inactive)'}
                        </span>
                      </div>
                    )}
                    <div className={`chat-bubble ${isMe ? 'bubble-me' : 'bubble-other'}`}>
                      <span className="text-body-sm">{msg.text}</span>
                    </div>
                    <span className="chat-timestamp">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          {isDeactivated ? (
            <div className="chat-deactivated-banner">
              <span className="text-caption" style={{ color: 'var(--error)' }}>
                Your account is inactive. Messaging has been disabled.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSendMessage} className="chat-input-row">
              <input
                type="text"
                className="chat-input-field"
                placeholder="Message your team..."
                value={inputText}
                onChange={e => setInputText(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm chat-send-btn" disabled={!inputText.trim()}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
