/**
 * Shared constants for the Support Ticket System.
 */

export const CATEGORIES = [
  { value: "billing", label: "Billing" },
  { value: "technical", label: "Technical" },
  { value: "account", label: "Account" },
  { value: "general", label: "General" },
];

export const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

export const STATUSES = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

export const PRIORITY_COLORS = {
  low: "#4caf50",
  medium: "#ff9800",
  high: "#f44336",
  critical: "#9c27b0",
};

export const STATUS_COLORS = {
  open: "#2196f3",
  in_progress: "#ff9800",
  resolved: "#4caf50",
  closed: "#9e9e9e",
};

export const CATEGORY_ICONS = {
  billing: "💳",
  technical: "🔧",
  account: "👤",
  general: "📋",
};
