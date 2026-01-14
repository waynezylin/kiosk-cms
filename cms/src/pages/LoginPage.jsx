import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import './LoginPage.css';

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/admin/login', { email, password });
      
      // Check if response contains session data or if cookie was set
      const sessionId = response.data?.session_id || 
        document.cookie
          .split('; ')
          .find((row) => row.startsWith('session_id='))
          ?.split('=')[1];

      if (sessionId) {
        // Update localStorage and call onLogin callback
        localStorage.setItem('sessionId', sessionId);
        onLogin(sessionId);
        
        // Navigate to dashboard after state update
        setTimeout(() => {
          navigate('/');
        }, 100);
      } else {
        // If no session ID found, still try to proceed
        // The backend might be setting an httpOnly cookie
        onLogin(true);
        setTimeout(() => {
          navigate('/');
        }, 100);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-card">
          <h1>Kiosk CMS</h1>
          <p className="login-subtitle">Admin Login</p>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}

export default LoginPage;