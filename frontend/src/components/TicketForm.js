import React, { useState, useCallback, useRef } from "react";
import { createTicket, classifyTicket } from "../api/tickets";
import { CATEGORIES, PRIORITIES } from "../utils/constants";

/**
 * TicketForm — allows users to submit a new support ticket.
 *
 * When the description field loses focus (onBlur), the component calls
 * the LLM classify endpoint to auto-suggest category and priority.
 * The user can accept or override the suggestions before submitting.
 */
const TicketForm = ({ onTicketCreated }) => {
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    priority: "",
  });
  const [classifying, setClassifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [llmNote, setLlmNote] = useState("");

  // Prevent duplicate classify calls for the same description
  const lastClassifiedDesc = useRef("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
    setSuccess("");
  };

  /**
   * Trigger LLM classification when the user finishes typing the description.
   */
  const handleDescriptionBlur = useCallback(async () => {
    const desc = form.description.trim();
    if (!desc || desc.length < 10 || desc === lastClassifiedDesc.current) {
      return;
    }

    lastClassifiedDesc.current = desc;
    setClassifying(true);
    setLlmNote("");

    try {
      const result = await classifyTicket(desc);
      setForm((prev) => ({
        ...prev,
        category: prev.category || result.suggested_category,
        priority: prev.priority || result.suggested_priority,
      }));
      setLlmNote(
        `AI suggested: ${result.suggested_category} / ${result.suggested_priority}`
      );
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        "Could not reach the AI classifier — please select manually.";
      setLlmNote(msg);
    } finally {
      setClassifying(false);
    }
  }, [form.description]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!form.description.trim()) {
      setError("Description is required.");
      return;
    }
    if (!form.category) {
      setError("Please select a category.");
      return;
    }
    if (!form.priority) {
      setError("Please select a priority.");
      return;
    }

    setSubmitting(true);
    try {
      const newTicket = await createTicket(form);
      setSuccess(`Ticket #${newTicket.id} created successfully!`);
      setForm({ title: "", description: "", category: "", priority: "" });
      lastClassifiedDesc.current = "";
      setLlmNote("");
      if (onTicketCreated) onTicketCreated(newTicket);
    } catch (err) {
      const detail =
        err.response?.data?.detail ||
        (typeof err.response?.data === "object"
          ? Object.values(err.response.data).flat().join(" ")
          : "Failed to create ticket.");
      setError(detail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card ticket-form-card">
      <h2>Submit a Support Ticket</h2>
      <form onSubmit={handleSubmit} noValidate>
        {/* Title */}
        <div className="form-group">
          <label htmlFor="title">Title *</label>
          <input
            id="title"
            name="title"
            type="text"
            maxLength={200}
            placeholder="Brief summary of your issue"
            value={form.title}
            onChange={handleChange}
            disabled={submitting}
            required
          />
          <span className="char-count">{form.title.length}/200</span>
        </div>

        {/* Description */}
        <div className="form-group">
          <label htmlFor="description">Description *</label>
          <textarea
            id="description"
            name="description"
            rows={5}
            placeholder="Describe your issue in detail..."
            value={form.description}
            onChange={handleChange}
            onBlur={handleDescriptionBlur}
            disabled={submitting}
            required
          />
          {classifying && (
            <span className="llm-loading">
              <span className="spinner" /> AI is analysing your description...
            </span>
          )}
          {llmNote && !classifying && (
            <span className="llm-note">{llmNote}</span>
          )}
        </div>

        {/* Category */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="category">Category *</label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              disabled={submitting}
              required
            >
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Priority */}
          <div className="form-group">
            <label htmlFor="priority">Priority *</label>
            <select
              id="priority"
              name="priority"
              value={form.priority}
              onChange={handleChange}
              disabled={submitting}
              required
            >
              <option value="">Select priority</option>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Ticket"}
        </button>
      </form>
    </div>
  );
};

export default TicketForm;
