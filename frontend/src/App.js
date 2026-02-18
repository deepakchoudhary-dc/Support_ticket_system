import React, { useState, useCallback } from "react";
import TicketForm from "./components/TicketForm";
import TicketList from "./components/TicketList";
import StatsDashboard from "./components/StatsDashboard";

/**
 * Root application component.
 *
 * Manages a `refreshKey` counter that increments whenever a new ticket
 * is created, causing child components to refetch their data without
 * a full page reload.
 */
const App = () => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState("tickets");

  const handleTicketCreated = useCallback(() => {
    setRefreshKey((k) => k + 1);
    setActiveTab("tickets");
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>🎫 Support Ticket System</h1>
          <nav className="tab-nav">
            <button
              className={`tab-btn ${activeTab === "submit" ? "active" : ""}`}
              onClick={() => setActiveTab("submit")}
            >
              Submit Ticket
            </button>
            <button
              className={`tab-btn ${activeTab === "tickets" ? "active" : ""}`}
              onClick={() => setActiveTab("tickets")}
            >
              Tickets
            </button>
            <button
              className={`tab-btn ${activeTab === "stats" ? "active" : ""}`}
              onClick={() => setActiveTab("stats")}
            >
              Dashboard
            </button>
          </nav>
        </div>
      </header>

      <main className="app-main">
        {activeTab === "submit" && (
          <TicketForm onTicketCreated={handleTicketCreated} />
        )}
        {activeTab === "tickets" && <TicketList refreshKey={refreshKey} />}
        {activeTab === "stats" && <StatsDashboard refreshKey={refreshKey} />}
      </main>
    </div>
  );
};

export default App;
