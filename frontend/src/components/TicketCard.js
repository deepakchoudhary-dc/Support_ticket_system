import React, { useState } from "react";
import { updateTicket } from "../api/tickets";
import {
  STATUSES,
  PRIORITY_COLORS,
  STATUS_COLORS,
  CATEGORY_ICONS,
} from "../utils/constants";

/**
 * Renders a single ticket as a card.
 * Clicking the status badge opens an inline dropdown to change status.
 */
const TicketCard = ({ ticket, onUpdated }) => {
  const [editingStatus, setEditingStatus] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleStatusChange = async (e) => {
    const newStatus = e.target.value;
    if (newStatus === ticket.status) {
      setEditingStatus(false);
      return;
    }
    setSaving(true);
    try {
      const updated = await updateTicket(ticket.id, { status: newStatus });
      if (onUpdated) onUpdated(updated);
    } catch {
      // Silently ignore — could add toast in production
    } finally {
      setSaving(false);
      setEditingStatus(false);
    }
  };

  const truncate = (text, maxLen = 150) =>
    text.length > maxLen ? text.slice(0, maxLen) + "..." : text;

  const formattedDate = new Date(ticket.created_at).toLocaleString();

  return (
    <div className="ticket-card">
      <div className="ticket-card-header">
        <h3 className="ticket-title">
          <span className="category-icon">
            {CATEGORY_ICONS[ticket.category] || "📋"}
          </span>
          {ticket.title}
        </h3>
        <span className="ticket-id">#{ticket.id}</span>
      </div>

      <p className="ticket-description">{truncate(ticket.description)}</p>

      <div className="ticket-meta">
        <span
          className="badge badge-priority"
          style={{ backgroundColor: PRIORITY_COLORS[ticket.priority] }}
        >
          {ticket.priority}
        </span>

        <span className="badge badge-category">{ticket.category}</span>

        {editingStatus ? (
          <select
            className="status-select"
            value={ticket.status}
            onChange={handleStatusChange}
            onBlur={() => setEditingStatus(false)}
            autoFocus
            disabled={saving}
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        ) : (
          <span
            className="badge badge-status clickable"
            style={{ backgroundColor: STATUS_COLORS[ticket.status] }}
            onClick={() => setEditingStatus(true)}
            title="Click to change status"
          >
            {STATUSES.find((s) => s.value === ticket.status)?.label ||
              ticket.status}
          </span>
        )}

        <span className="ticket-date">{formattedDate}</span>
      </div>
    </div>
  );
};

export default TicketCard;
