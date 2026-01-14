import React, { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import './Layout.css';

function Layout({ onLogout }) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = async () => {
    try {
      await fetch('http://localhost:8000/admin/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      onLogout();
      navigate('/login');
    }
  };

  return (
    <div className="layout">
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <h1>Kiosk CMS</h1>
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            ☰
          </button>
        </div>

        <nav className="sidebar-nav">
          <Link to="/" className="nav-item">
            📊 Dashboard
          </Link>
          <Link to="/kiosks" className="nav-item">
            🖥️ Kiosks
          </Link>
          <Link to="/media" className="nav-item">
            🎬 Media
          </Link>
          <Link to="/announcements" className="nav-item">
            📢 Announcements
          </Link>
          <Link to="/avatar-sessions" className="nav-item">
            🤖 Avatar Sessions
          </Link>
          <Link to="/sensor-data" className="nav-item">
            📡 Sensor Data
          </Link>
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="btn btn-danger btn-sm">
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
