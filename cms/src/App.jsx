import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import api from './api';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import KioskManagement from './pages/KioskManagement';
import MediaManagement from './pages/MediaManagement';
import AnnouncementManagement from './pages/AnnouncementManagement';
import AvatarSessions from './pages/AvatarSessions';
import SensorData from './pages/SensorData';
import Layout from './components/Layout';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('sessionId'));
  const [user, setUser] = useState(null);

  useEffect(() => {
    const sessionId = localStorage.getItem('sessionId');
    if (sessionId) {
      api.defaults.headers.common['Cookie'] = `session_id=${sessionId}`;
      setIsLoggedIn(true);
    }
  }, []);

  const handleLogin = (sessionId) => {
    localStorage.setItem('sessionId', sessionId);
    api.defaults.headers.common['Cookie'] = `session_id=${sessionId}`;
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('sessionId');
    delete api.defaults.headers.common['Cookie'];
    setIsLoggedIn(false);
  };

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
        <Route
          element={
            isLoggedIn ? (
              <Layout onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="/kiosks" element={<KioskManagement />} />
          <Route path="/media" element={<MediaManagement />} />
          <Route path="/announcements" element={<AnnouncementManagement />} />
          <Route path="/avatar-sessions" element={<AvatarSessions />} />
          <Route path="/sensor-data" element={<SensorData />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;