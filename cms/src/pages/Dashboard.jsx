import React, { useState, useEffect } from 'react';
import api from '../api';
import './Dashboard.css';

function Dashboard() {
  const [stats, setStats] = useState({
    kiosks: 0,
    media: 0,
    announcements: 0,
    avatarSessions: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [kiosksRes, mediaRes, announcementsRes, sessionsRes] = await Promise.all([
          api.get('/cms/kiosks'),
          api.get('/cms/media'),
          api.get('/cms/announcements'),
          api.get('/cms/avatar-sessions'),
        ]);

        setStats({
          kiosks: kiosksRes.data.length,
          media: mediaRes.data.length,
          announcements: announcementsRes.data.length,
          avatarSessions: sessionsRes.data.length,
        });
      } catch (err) {
        setError('Failed to load dashboard data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="page">
        <h1>Dashboard</h1>
        <div className="loading"><div className="spinner"></div></div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-icon">🖥️</div>
          <div className="stat-content">
            <div className="stat-label">Active Kiosks</div>
            <div className="stat-value">{stats.kiosks}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🎬</div>
          <div className="stat-content">
            <div className="stat-label">Media Items</div>
            <div className="stat-value">{stats.media}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📢</div>
          <div className="stat-content">
            <div className="stat-label">Announcements</div>
            <div className="stat-value">{stats.announcements}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">💬</div>
          <div className="stat-content">
            <div className="stat-label">Avatar Sessions</div>
            <div className="stat-value">{stats.avatarSessions}</div>
          </div>
        </div>
      </div>

      <div className="dashboard-info">
        <div className="card">
          <div className="card-header">
            <h3>System Overview</h3>
          </div>
          <div className="card-body">
            <p>
              Welcome to the Kiosk CMS! Use the navigation menu to manage:
            </p>
            <ul style={{ marginLeft: '1.5rem', marginTop: '1rem' }}>
              <li><strong>Kiosks:</strong> Create and manage kiosk instances</li>
              <li><strong>Media:</strong> Upload and configure images/videos</li>
              <li><strong>Announcements:</strong> Create live announcements with TTS</li>
              <li><strong>Avatar Sessions:</strong> View avatar interaction logs</li>
              <li><strong>Sensor Data:</strong> Monitor sensor readings and trends</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
