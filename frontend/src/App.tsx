import { useState } from "react";
import "./App.css";
import EngineersView from "./EngineersView";
import InitiativesView from "./InitiativesView";
import EngineerInitiativeView from "./EngineerInitiativeView";

export default function App() {
  const [view, setView] = useState<"engineers" | "initiatives" | "engineer-initiative">("engineer-initiative");

  return (
    <div className="app-container">
      <div className="view-toggle">
        <button
          className={view === "engineers" ? "active" : ""}
          onClick={() => setView("engineers")}
        >
          Engineers Schedule
        </button>
        <button
          className={view === "initiatives" ? "active" : ""}
          onClick={() => setView("initiatives")}
        >
          Initiatives Timeline
        </button>
        <button
          className={view === "engineer-initiative" ? "active" : ""}
          onClick={() => setView("engineer-initiative")}
        >
          Engineer Initiatives
        </button>
      </div>

      {view === "engineers" && <EngineersView />}
      {view === "initiatives" && <InitiativesView />}
      {view === "engineer-initiative" && <EngineerInitiativeView />}
    </div>
  );
}
