import React, { useState, useEffect } from 'react';
import api from '../api';
import './KioskManagement.css';

function KioskManagement() {
  const [kiosks, setKiosks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    kiosk_location: '',
    is_active: true,
  });
  const [selectedKiosk, setSelectedKiosk] = useState(null);

  useEffect(() => {
    fetchKiosks();
  }, []);

  const fetchKiosks = async () => {
    try {
      setLoading(true);
      const response = await api.get('/cms/kiosks');
      setKiosks(response.data);
    } catch (err) {
      setError('Failed to load kiosks');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingId) {
        await api.put(`/cms/kiosks/${editingId}`, formData);
        setSuccess('Kiosk updated successfully');
      } else {
        await api.post('/cms/kiosks', formData);
        setSuccess('Kiosk created successfully');
      }
      setShowForm(false);
      setFormData({ kiosk_location: '', is_active: true });
      setEditingId(null);
      await fetchKiosks();
    } catch (err) {
      setError(err.response?.data?.detail || 'Operation failed');
    }
  };

  const handleEdit = (kiosk) => {
    setFormData({
      kiosk_location: kiosk.kiosk_location,
      is_active: kiosk.is_active,
    });
    setEditingId(kiosk.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this kiosk?')) {
      try {
        await api.delete(`/cms/kiosks/${id}`);
        setSuccess('Kiosk deleted successfully');
        await fetchKiosks();
      } catch (err) {
        setError('Failed to delete kiosk');
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setFormData({ kiosk_location: '', is_active: true });
    setEditingId(null);
  };

  if (loading) {
    return (
      <div className="page">
        <h1>Kiosk Management</h1>
        <div className="loading"><div className="spinner"></div></div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Kiosk Management</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(true)}
          disabled={showForm}
        >
          + New Kiosk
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
            <h3>{editingId ? 'Edit Kiosk' : 'Create New Kiosk'}</h3>
          </div>
          <div className="card-body p-3">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="location">Location Name</label>
                <input
                  type="text"
                  id="location"
                  value={formData.kiosk_location}
                  onChange={(e) =>
                    setFormData({ ...formData, kiosk_location: e.target.value })
                  }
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
                  Active
                </label>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleCancel}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {kiosks.length === 0 ? (
        <div className="alert alert-info">No kiosks created yet.</div>
      ) : (
        <div className="kiosks-grid">
          {kiosks.map((kiosk) => (
            <div key={kiosk.id} className="kiosk-card card">
              <div className="card-header">
                <h3>{kiosk.kiosk_location}</h3>
                <span className={`badge badge-${kiosk.is_active ? 'success' : 'danger'}`}>
                  {kiosk.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="card-body">
                <p>
                  <strong>ID:</strong> {kiosk.id}
                </p>
                <div className="kiosk-actions">
                  <button className="btn btn-sm btn-primary" onClick={() => handleEdit(kiosk)}>
                    Edit
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => handleDelete(kiosk.id)}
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

export default KioskManagement;
