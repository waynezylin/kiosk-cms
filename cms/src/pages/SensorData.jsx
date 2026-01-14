import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { formatDistanceToNow } from 'date-fns';
import api from '../api';
import './SensorData.css';

function SensorData() {
  const [kiosks, setKiosks] = useState([]);
  const [selectedKiosk, setSelectedKiosk] = useState(null);
  const [sensorReadings, setSensorReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchKiosks();
  }, []);

  const fetchKiosks = async () => {
    try {
      setLoading(true);
      const response = await api.get('/cms/kiosks');
      setKiosks(response.data);
      if (response.data.length > 0) {
        setSelectedKiosk(response.data[0].id);
        await fetchSensorData(response.data[0].id);
      }
    } catch (err) {
      setError('Failed to load kiosks');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSensorData = async (kioskId) => {
    try {
      const response = await api.get(`/cms/sensor-readings/${kioskId}?limit=100`);
      const formattedData = response.data.map((reading) => ({
        ...reading,
        time: new Date(reading.recorded_at).toLocaleTimeString(),
        temperature: parseFloat(reading.temperature) || 0,
        humidity: parseFloat(reading.humidity) || 0,
        pressure: parseFloat(reading.pressure) || 0,
        air_quality: parseFloat(reading.air_quality) || 0,
        current: parseFloat(reading.current) || 0,
        voltage: parseFloat(reading.voltage) || 0,
      }));
      setSensorReadings(formattedData.reverse());
    } catch (err) {
      // No sensor data yet
      setSensorReadings([]);
    }
  };

  const handleKioskChange = (e) => {
    const kioskId = parseInt(e.target.value);
    setSelectedKiosk(kioskId);
    fetchSensorData(kioskId);
  };

  const getLatestReading = () => {
    return sensorReadings.length > 0 ? sensorReadings[sensorReadings.length - 1] : null;
  };

  if (loading) {
    return (
      <div className="page">
        <h1>Sensor Data</h1>
        <div className="loading"><div className="spinner"></div></div>
      </div>
    );
  }

  const latestReading = getLatestReading();
  const selectedKioskName = kiosks.find((k) => k.id === selectedKiosk)?.kiosk_location;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Sensor Data</h1>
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

      {kiosks.length === 0 ? (
        <div className="alert alert-info">No kiosks available.</div>
      ) : (
        <>
          <div className="card mb-3">
            <div className="card-header">
              <h3>Select Kiosk</h3>
            </div>
            <div className="card-body p-3">
              <div className="form-group">
                <label htmlFor="kiosk-select">Kiosk</label>
                <select
                  id="kiosk-select"
                  value={selectedKiosk || ''}
                  onChange={handleKioskChange}
                >
                  {kiosks.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.kiosk_location}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {latestReading && (
            <div className="sensor-stats-grid">
              <div className="sensor-stat-card">
                <h4>🌡️ Temperature</h4>
                <p className="sensor-value">{latestReading.temperature.toFixed(1)}°C</p>
              </div>
              <div className="sensor-stat-card">
                <h4>💧 Humidity</h4>
                <p className="sensor-value">{latestReading.humidity.toFixed(1)}%</p>
              </div>
              <div className="sensor-stat-card">
                <h4>📏 Pressure</h4>
                <p className="sensor-value">{latestReading.pressure.toFixed(2)} hPa</p>
              </div>
              <div className="sensor-stat-card">
                <h4>🌪️ Air Quality</h4>
                <p className="sensor-value">{latestReading.air_quality.toFixed(1)} AQI</p>
              </div>
              <div className="sensor-stat-card">
                <h4>🔌 Current</h4>
                <p className="sensor-value">{latestReading.current.toFixed(2)}A</p>
              </div>
              <div className="sensor-stat-card">
                <h4>🔋 Voltage</h4>
                <p className="sensor-value">{latestReading.voltage.toFixed(2)}V</p>
              </div>
            </div>
          )}

          {sensorReadings.length > 0 ? (
            <>
              <div className="card mt-3">
                <div className="card-header">
                  <h3>Temperature & Humidity Trend</h3>
                </div>
                <div className="card-body">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={sensorReadings}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        dataKey="time"
                        tick={{ fontSize: 12 }}
                        interval={Math.floor(sensorReadings.length / 10)}
                      />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="temperature"
                        stroke="#ef4444"
                        name="Temperature (°C)"
                        dot={false}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="humidity"
                        stroke="#3b82f6"
                        name="Humidity (%)"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card mt-3">
                <div className="card-header">
                  <h3>Electrical Parameters</h3>
                </div>
                <div className="card-body">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={sensorReadings}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        dataKey="time"
                        tick={{ fontSize: 12 }}
                        interval={Math.floor(sensorReadings.length / 10)}
                      />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="current"
                        stroke="#f59e0b"
                        name="Current (A)"
                        dot={false}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="voltage"
                        stroke="#8b5cf6"
                        name="Voltage (V)"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card mt-3">
                <div className="card-header">
                  <h3>Environmental Factors</h3>
                </div>
                <div className="card-body">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={sensorReadings}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        dataKey="time"
                        tick={{ fontSize: 12 }}
                        interval={Math.floor(sensorReadings.length / 10)}
                      />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="pressure"
                        stroke="#06b6d4"
                        name="Pressure (hPa)"
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="air_quality"
                        stroke="#10b981"
                        name="Air Quality (AQI)"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          ) : (
            <div className="alert alert-info mt-3">
              No sensor data for {selectedKioskName} yet. Sensor data will appear once the kiosk
              starts sending readings.
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default SensorData;
