import React, { useState, useEffect } from 'react';
import api from '../api';
import './MediaManagement.css';

function MediaManagement() {
  const [media, setMedia] = useState([]);
  const [kiosks, setKiosks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    kiosk_id: '',
    format: 'image',
    item_url: '',
    order: 0,
    display_time: 5,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [mediaRes, kiosksRes] = await Promise.all([
        api.get('/cms/media'),
        api.get('/cms/kiosks'),
      ]);
      setMedia(mediaRes.data);
      setKiosks(kiosksRes.data);
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const formDataFile = new FormData();
      formDataFile.append('file', file);
      const response = await api.post('/cms/upload', formDataFile, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFormData({ ...formData, item_url: response.data.url });
      setSuccess('File uploaded successfully');
    } catch (err) {
      setError('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const data = {
        ...formData,
        kiosk_id: parseInt(formData.kiosk_id),
        order: parseInt(formData.order),
        display_time: parseInt(formData.display_time),
      };

      if (editingId) {
        await api.put(`/cms/media/${editingId}`, data);
        setSuccess('Media updated successfully');
      } else {
        await api.post('/cms/media', data);
        setSuccess('Media created successfully');
      }

      setShowForm(false);
      setFormData({
        kiosk_id: '',
        format: 'image',
        item_url: '',
        order: 0,
        display_time: 5,
      });
      setEditingId(null);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Operation failed');
    }
  };

  const handleEdit = (item) => {
    setFormData({
      kiosk_id: item.kiosk_id.toString(),
      format: item.format,
      item_url: item.item_url,
      order: item.order,
      display_time: item.display_time,
    });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this media item?')) {
      try {
        await api.delete(`/cms/media/${id}`);
        setSuccess('Media deleted successfully');
        await fetchData();
      } catch (err) {
        setError('Failed to delete media');
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setFormData({
      kiosk_id: '',
      format: 'image',
      item_url: '',
      order: 0,
      display_time: 5,
    });
    setEditingId(null);
  };

  if (loading) {
    return (
      <div className="page">
        <h1>Media Management</h1>
        <div className="loading"><div className="spinner"></div></div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Media Management</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(true)}
          disabled={showForm}
        >
          + Upload Media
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
            <h3>{editingId ? 'Edit Media Item' : 'Upload New Media'}</h3>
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
                <label htmlFor="format">Format</label>
                <select
                  id="format"
                  value={formData.format}
                  onChange={(e) => setFormData({ ...formData, format: e.target.value })}
                >
                  <option value="image">Image</option>
                  <option value="video">Video</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="file">Upload File</label>
                <input
                  type="file"
                  id="file"
                  onChange={handleFileUpload}
                  accept={formData.format === 'image' ? 'image/*' : 'video/*'}
                  disabled={uploading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="url">Media URL</label>
                <input
                  type="text"
                  id="url"
                  value={formData.item_url}
                  onChange={(e) => setFormData({ ...formData, item_url: e.target.value })}
                  required
                  placeholder="File will be uploaded or enter URL"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="order">Order</label>
                  <input
                    type="number"
                    id="order"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: e.target.value })}
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="displayTime">Display Time (seconds)</label>
                  <input
                    type="number"
                    id="displayTime"
                    value={formData.display_time}
                    onChange={(e) => setFormData({ ...formData, display_time: e.target.value })}
                    min="1"
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={uploading}>
                  {uploading ? 'Uploading...' : editingId ? 'Update' : 'Create'}
                </button>
                <button type="button" className="btn btn-outline" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {media.length === 0 ? (
        <div className="alert alert-info">No media items created yet.</div>
      ) : (
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Kiosk</th>
                <th>Format</th>
                <th>URL</th>
                <th>Order</th>
                <th>Display Time</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {media.map((item) => (
                <tr key={item.id}>
                  <td>
                    {kiosks.find((k) => k.id === item.kiosk_id)?.kiosk_location || 'Unknown'}
                  </td>
                  <td>
                    <span className="badge badge-info">{item.format}</span>
                  </td>
                  <td className="text-small">{item.item_url}</td>
                  <td>{item.order}</td>
                  <td>{item.display_time}s</td>
                  <td>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(item.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default MediaManagement;
