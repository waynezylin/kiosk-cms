import React, { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import api from '../api';
import './AnnouncementManagement.css';

function AnnouncementManagement() {
  const [announcements, setAnnouncements] = useState([]);
  const [kiosks, setKiosks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    kiosk_id: '',
    title: '',
    announcement_text: '',
    is_active: true,
    expires_at: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [announcementsRes, kiosksRes] = await Promise.all([
        api.get('/cms/announcements'),
        api.get('/cms/kiosks'),
      ]);
      setAnnouncements(announcementsRes.data);
      setKiosks(kiosksRes.data);
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getDefaultExpiry = () => {
    const now = new Date();
    now.setHours(now.getHours() + 1);
    return now.toISOString().slice(0, 16);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const data = {
        ...formData,
        kiosk_id: parseInt(formData.kiosk_id),
        expires_at: new Date(formData.expires_at).toISOString(),
      };

      if (editingId) {
        await api.put(`/cms/announcements/${editingId}`, data);
        setSuccess('Announcement updated successfully');
      } else {
        await api.post('/cms/announcements', data);
        setSuccess('Announcement created successfully');
      }

      setShowForm(false);
      setFormData({
        kiosk_id: '',
        title: '',
        announcement_text: '',
        is_active: true,
        expires_at: getDefaultExpiry(),
      });
      setEditingId(null);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Operation failed');
    }
  };

  const handleEdit = (announcement) => {
    const expiryDate = new Date(announcement.expires_at);
    setFormData({
      kiosk_id: announcement.kiosk_id.toString(),
      title: announcement.title,
      announcement_text: announcement.announcement_text,
      is_active: announcement.is_active,
      expires_at: expiryDate.toISOString().slice(0, 16),
    });
    setEditingId(announcement.id);
    setShowForm(true);
  };

  const handleToggleActive = async (id, currentStatus) => {
    try {
      const announcement = announcements.find((a) => a.id === id);
      await api.put(`/cms/announcements/${id}`, {
        is_active: !currentStatus,
      });
      setSuccess(currentStatus ? 'Announcement deactivated' : 'Announcement activated');
      await fetchData();
    } catch (err) {
      setError('Failed to toggle announcement');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this announcement?')) {
      try {
        await api.delete(`/cms/announcements/${id}`);
        setSuccess('Announcement deleted successfully');
        await fetchData();
      } catch (err) {
        setError('Failed to delete announcement');
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setFormData({
      kiosk_id: '',
      title: '',
      announcement_text: '',
      is_active: true,
      expires_at: getDefaultExpiry(),
    });
    setEditingId(null);
  };

  if (loading) {
    return (
      <div className="page">
        <h1>Announcement Management</h1>
        <div className="loading"><div className="spinner"></div></div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Announcement Management</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(true)}
          disabled={showForm}
        >
          + New Announcement
        </button>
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
      {success && (
        <div className="alert alert-success">
          {success}
          <button
            style={{
              float: 'right',
              background: 'none',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
            }}
            onClick={() => setSuccess('')}
          >
            ×
          </button>
        </div>
      )}

      {showForm && (
        <div className="card mb-3">
          <div className="card-header">
            <h3>{editingId ? 'Edit Announcement' : 'Create New Announcement'}</h3>
          </div>
          <div className="card-body p-3">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="kiosk">Kiosk</label>
                <select
                  id="kiosk"
                  value={formData.kiosk_id}
                  onChange={(e) => setFormData({ ...formData, kiosk_id: e.target.value })}
                  required
                >
                  <option value="">Select a kiosk</option>
                  {kiosks.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.kiosk_location}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="title">Announcement Title</label>
                <input
                  type="text"
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., System Maintenance"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="text">Announcement Text (TTS)</label>
                <textarea
                  id="text"
                  value={formData.announcement_text}
                  onChange={(e) =>
                    setFormData({ ...formData, announcement_text: e.target.value })
                  }
                  placeholder="This text will be converted to speech and loop on the kiosk"
                  required
                  rows="4"
                />
                <small>
                  Tip: Keep announcements concise for better TTS performance (under 100 words)
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="expires">Expires At</label>
                <input
                  type="datetime-local"
                  id="expires"
                  value={formData.expires_at}
                  onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) =>
                      setFormData({ ...formData, is_active: e.target.checked })
                    }
                  />
                  Active (will play immediately)
                </label>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button type="button" className="btn btn-outline" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {announcements.length === 0 ? (
        <div className="alert alert-info">No announcements created yet.</div>
      ) : (
        <div className="announcements-grid">
          {announcements.map((announcement) => (
            <div key={announcement.id} className="announcement-card card">
              <div className="card-header">
                <h3>{announcement.title}</h3>
                <span className={`badge badge-${announcement.is_active ? 'success' : 'warning'}`}>
                  {announcement.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="card-body">
                <p className="announcement-text">{announcement.announcement_text}</p>
                <div className="announcement-meta">
                  <p>
                    <strong>Kiosk:</strong>{' '}
                    {kiosks.find((k) => k.id === announcement.kiosk_id)?.kiosk_location ||
                      'Unknown'}
                  </p>
                  <p>
                    <strong>Expires:</strong>{' '}
                    {formatDistanceToNow(new Date(announcement.expires_at), {
                      addSuffix: true,
                    })}
                  </p>
                </div>
                <div className="announcement-actions">
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => handleToggleActive(announcement.id, announcement.is_active)}
                  >
                    {announcement.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => handleEdit(announcement)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => handleDelete(announcement.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AnnouncementManagement;
