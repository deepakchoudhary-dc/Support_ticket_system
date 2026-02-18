import React from "react";
import { CATEGORIES, PRIORITIES, STATUSES } from "../utils/constants";

/**
 * Filters panel for the ticket list.
 * Renders dropdowns for category, priority, status and a search bar.
 */
const TicketFilters = ({ filters, onChange }) => {
  const handleChange = (e) => {
    onChange({ ...filters, [e.target.name]: e.target.value });
  };

  const handleReset = () => {
    onChange({ category: "", priority: "", status: "", search: "" });
  };

  const hasActiveFilter = Object.values(filters).some((v) => v !== "");

  return (
    <div className="filters-bar">
      <div className="filter-group">
        <input
          type="text"
          name="search"
          placeholder="Search tickets..."
          value={filters.search}
          onChange={handleChange}
          className="search-input"
        />
      </div>

      <div className="filter-group">
        <select name="category" value={filters.category} onChange={handleChange}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <select name="priority" value={filters.priority} onChange={handleChange}>
          <option value="">All Priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <select name="status" value={filters.status} onChange={handleChange}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilter && (
        <button className="btn btn-secondary btn-sm" onClick={handleReset}>
          Clear Filters
        </button>
      )}
    </div>
  );
};

export default TicketFilters;
