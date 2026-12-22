import { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { USER_EMPLOYEE_MAP } from '../../types/constants';
import { Avatar } from '../ui/FlatUI';
import './TeamChatFloating.css';

export default function TeamChatFloating() {
  const { user } = useAuth();
  const { teamChatMessages, sendTeamChatMessage, teams, employees } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || (user?.role === 'teamLead' ? 'e5' : user?.role === 'employee' ? 'e1' : null);
  const currentEmployee = employees.find(e => e.id === currentEmpId);
  const currentTeam = teams.find(t => t.lead === currentEmpId || t.members?.includes(currentEmpId)) || teams[0];

  const isDeactivated = currentEmployee?.status === 'deactivated' || user?.status === 'deactivated';
  const hasAccess = user && (user.role === 'teamLead' || user.role === 'employee') && currentTeam;

  const chatMessages = teamChatMessages.filter(m => m.teamId === currentTeam?.id);
  const teamRoster = employees.filter(e => currentTeam?.members?.includes(e.id) || e.id === currentTeam?.lead);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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
      {!isOpen ? (
        <button type="button" className="chat-floating-btn" onClick={() => setIsOpen(true)}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>forum</span>
          <span>Team Chat</span>
          {chatMessages.length > 0 && <span className="chat-unread-dot" />}
        </button>
      ) : (
        <div className="chat-window-panel">
          <div className="chat-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: 18 }}>groups</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{currentTeam?.name} Chat</span>
              </div>
              <div className="chat-members-row">
                {teamRoster.slice(0, 5).map(m => (
                  <span key={m.id} className="chat-member-chip" title={`${m.name} (${m.title})`}>
                    {m.name.split(' ')[0]}
                  </span>
                ))}
              </div>
            </div>
            <button type="button" className="icon-btn" onClick={() => setIsOpen(false)} aria-label="Close chat">
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
            </button>
          </div>

          <div className="chat-messages-container">
            {chatMessages.map((msg) => {
              const isMe = msg.senderId === currentEmpId;
              const senderEmp = employees.find(e => e.id === msg.senderId);
              const isSenderDeactivated = senderEmp?.status === 'deactivated';

              return (
                <div key={msg.id} className={`chat-message-item ${isMe ? 'is-me' : ''}`}>
                  {!isMe && <Avatar src={msg.avatar || senderEmp?.avatar} name={msg.senderName} size="sm" />}
                  <div className="chat-bubble-wrap">
                    {!isMe && (
                      <div className="chat-sender-meta">
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)' }}>{msg.senderName}</span>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {msg.senderRole}{isSenderDeactivated ? ' (Inactive)' : ''}
                        </span>
                      </div>
                    )}
                    <div className={`chat-bubble ${isMe ? 'bubble-me' : 'bubble-other'}`}>
                      {msg.text}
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

          {isDeactivated ? (
            <div className="chat-deactivated-banner">
              <span style={{ fontSize: 12, color: 'var(--danger)' }}>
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
              <button type="submit" className="btn btn-primary btn-sm" disabled={!inputText.trim()}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>send</span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
