import React, { useEffect, useState, useCallback } from "react";
import { fetchStats } from "../api/tickets";
import { PRIORITY_COLORS } from "../utils/constants";

/**
 * StatsDashboard — shows aggregated ticket metrics from the backend.
 * Auto-refreshes when refreshKey changes (i.e., after a new ticket is created).
 */
const StatsDashboard = ({ refreshKey }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchStats();
      setStats(data);
    } catch {
      setError("Failed to load statistics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats, refreshKey]);

  if (loading) return <div className="card stats-card"><p>Loading stats...</p></div>;
  if (error) return <div className="card stats-card"><p className="alert alert-error">{error}</p></div>;
  if (!stats) return null;

  return (
    <div className="card stats-card">
      <h2>Dashboard</h2>

      <div className="stats-summary">
        <div className="stat-box">
          <span className="stat-value">{stats.total_tickets}</span>
          <span className="stat-label">Total Tickets</span>
        </div>
        <div className="stat-box">
          <span className="stat-value">{stats.open_tickets}</span>
          <span className="stat-label">Open</span>
        </div>
        <div className="stat-box">
          <span className="stat-value">{stats.avg_tickets_per_day}</span>
          <span className="stat-label">Avg / Day</span>
        </div>
      </div>

      <div className="breakdown-section">
        <div className="breakdown">
          <h3>Priority Breakdown</h3>
          {Object.entries(stats.priority_breakdown).map(([key, count]) => (
            <div key={key} className="breakdown-row">
              <span
                className="breakdown-label"
                style={{ color: PRIORITY_COLORS[key] || "#666" }}
              >
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </span>
              <div className="breakdown-bar-container">
                <div
                  className="breakdown-bar"
                  style={{
                    width: stats.total_tickets
                      ? `${(count / stats.total_tickets) * 100}%`
                      : "0%",
                    backgroundColor: PRIORITY_COLORS[key] || "#666",
                  }}
                />
              </div>
              <span className="breakdown-count">{count}</span>
            </div>
          ))}
        </div>

        <div className="breakdown">
          <h3>Category Breakdown</h3>
          {Object.entries(stats.category_breakdown).map(([key, count]) => (
            <div key={key} className="breakdown-row">
              <span className="breakdown-label">
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </span>
              <div className="breakdown-bar-container">
                <div
                  className="breakdown-bar"
                  style={{
                    width: stats.total_tickets
                      ? `${(count / stats.total_tickets) * 100}%`
                      : "0%",
                    backgroundColor: "#5c6bc0",
                  }}
                />
              </div>
              <span className="breakdown-count">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StatsDashboard;
