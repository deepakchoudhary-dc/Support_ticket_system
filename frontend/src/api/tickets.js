/**
 * API client for the Support Ticket System backend.
 *
 * All API calls go through this module so there's a single place
 * to manage base URL, error handling, and request configuration.
 */

import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// ── Tickets ────────────────────────────────────────────────────────────────

/**
 * Create a new ticket.
 * @param {Object} ticketData - { title, description, category, priority }
 * @returns {Promise<Object>} The created ticket
 */
export const createTicket = async (ticketData) => {
  const response = await api.post("/tickets/", ticketData);
  return response.data;
};

/**
 * Fetch a paginated, filterable list of tickets.
 * @param {Object} params - Query params: category, priority, status, search, page
 * @returns {Promise<Object>} { count, results, next, previous }
 */
export const fetchTickets = async (params = {}) => {
  // Remove empty values to keep the URL clean
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v != null)
  );
  const response = await api.get("/tickets/", { params: cleanParams });
  return response.data;
};

/**
 * Partially update a ticket.
 * @param {number} id - Ticket ID
 * @param {Object} data - Fields to update
 * @returns {Promise<Object>} The updated ticket
 */
export const updateTicket = async (id, data) => {
  const response = await api.patch(`/tickets/${id}/`, data);
  return response.data;
};

/**
 * Fetch aggregated ticket statistics.
 * @returns {Promise<Object>} Stats payload
 */
export const fetchStats = async () => {
  const response = await api.get("/tickets/stats/");
  return response.data;
};

/**
 * Classify a ticket description using the LLM.
 * @param {string} description
 * @returns {Promise<Object>} { suggested_category, suggested_priority }
 */
export const classifyTicket = async (description) => {
  const response = await api.post("/tickets/classify/", { description });
  return response.data;
};
