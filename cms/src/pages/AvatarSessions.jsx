import React, { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import api from '../api';
import './AvatarSessions.css';

function AvatarSessions() {
  const [sessions, setSessions] = useState([]);
  const [kiosks, setKiosks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedSession, setExpandedSession] = useState(null);
  const [sessionMessages, setSessionMessages] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sessionsRes, kiosksRes] = await Promise.all([
        api.get('/cms/avatar-sessions'),
        api.get('/cms/kiosks'),
      ]);
      setSessions(sessionsRes.data);
      setKiosks(kiosksRes.data);
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExpandSession = async (sessionId) => {
    if (expandedSession === sessionId) {
      setExpandedSession(null);
      return;
    }

    try {
      const response = await api.get(`/cms/avatar-sessions/${sessionId}/messages`);
      setSessionMessages((prev) => ({
        ...prev,
        [sessionId]: response.data,
      }));
      setExpandedSession(sessionId);
    } catch (err) {
      setError('Failed to load session messages');
    }
  };

  if (loading) {
    return (
      <div className="page">
        <h1>Avatar Sessions</h1>
        <div className="loading"><div className="spinner"></div></div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Avatar Sessions</h1>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
          <button
            style={{
              float: 'right',
              background: 'none',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
            }}
            onClick={() => setError('')}
          >
            ×
          </button>
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="alert alert-info">No avatar sessions yet.</div>
      ) : (
        <div className="sessions-list">
          {sessions.map((session) => (
            <div key={session.id} className="session-item card">
              <div
                className="session-header"
                onClick={() => handleExpandSession(session.id)}
                style={{ cursor: 'pointer' }}
              >
                <div className="session-info">
                  <h3>
                    Session #{session.id}
                    {session.ended_at ? (
                      <span className="badge badge-danger">Ended</span>
                    ) : (
                      <span className="badge badge-success">Active</span>
                    )}
                  </h3>
                  <p>
                    <strong>Kiosk:</strong>{' '}
                    {kiosks.find((k) => k.id === session.kiosk_id)?.kiosk_location ||
                      'Unknown'}
                  </p>
                  <p>
                    <strong>Started:</strong>{' '}
                    {formatDistanceToNow(new Date(session.started_at), {
                      addSuffix: true,
                    })}
                  </p>
                  {session.ended_at && (
                    <p>
                      <strong>Ended:</strong>{' '}
                      {formatDistanceToNow(new Date(session.ended_at), {
                        addSuffix: true,
                      })}
                    </p>
                  )}
                </div>
                <div className="session-toggle">
                  {expandedSession === session.id ? '▲' : '▼'}
                </div>
              </div>

              {expandedSession === session.id && (
                <div className="session-details">
                  <h4>Messages</h4>
                  {sessionMessages[session.id] &&
                  sessionMessages[session.id].length > 0 ? (
                    <div className="messages-list">
                      {sessionMessages[session.id].map((msg) => (
                        <div
                          key={msg.id}
                          className={`message ${msg.sender === 'user' ? 'user' : 'avatar'}`}
                        >
                          <span className="message-sender">
                            {msg.sender === 'user' ? '👤 User' : '🤖 Avatar'}
                          </span>
                          <p className="message-text">{msg.message_text}</p>
                          <span className="message-time">
                            {new Date(msg.created_at).toLocaleTimeString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted">No messages in this session</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AvatarSessions;
