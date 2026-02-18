import React, { useEffect, useState, useCallback } from "react";
import { fetchTickets } from "../api/tickets";
import TicketCard from "./TicketCard";
import TicketFilters from "./TicketFilters";

/**
 * TicketList — displays tickets with filters, search, and pagination.
 */
const TicketList = ({ refreshKey }) => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    category: "",
    priority: "",
    status: "",
    search: "",
  });
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [nextPage, setNextPage] = useState(null);
  const [prevPage, setPrevPage] = useState(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchTickets({ ...filters, page });
      setTickets(data.results || []);
      setTotalCount(data.count || 0);
      setNextPage(data.next);
      setPrevPage(data.previous);
    } catch {
      setError("Failed to load tickets. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  // Reload when filters, page, or refreshKey change
  useEffect(() => {
    loadTickets();
  }, [loadTickets, refreshKey]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [filters]);

  const handleTicketUpdated = (updatedTicket) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === updatedTicket.id ? updatedTicket : t))
    );
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  return (
    <div className="card ticket-list-card">
      <h2>Tickets ({totalCount})</h2>

      <TicketFilters filters={filters} onChange={handleFilterChange} />

      {loading && <div className="loading-indicator">Loading tickets...</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && tickets.length === 0 && (
        <div className="empty-state">
          <p>No tickets found. Try adjusting your filters or submit a new ticket.</p>
        </div>
      )}

      <div className="ticket-grid">
        {tickets.map((ticket) => (
          <TicketCard
            key={ticket.id}
            ticket={ticket}
            onUpdated={handleTicketUpdated}
          />
        ))}
      </div>

      {/* Pagination */}
      {(prevPage || nextPage) && (
        <div className="pagination">
          <button
            className="btn btn-secondary btn-sm"
            disabled={!prevPage}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ← Previous
          </button>
          <span className="page-info">Page {page}</span>
          <button
            className="btn btn-secondary btn-sm"
            disabled={!nextPage}
            onClick={() => setPage((p) => p + 1)}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
};

export default TicketList;
