import { useState } from "react";
import "./App.css";
import EngineersView from "./EngineersView";
import InitiativesView from "./InitiativesView";

export default function App() {
  const [view, setView] = useState<"engineers" | "initiatives">("engineers");

  return (
    <div className="app-container">
      <div className="view-toggle">
        <button
          className={view === "engineers" ? "active" : ""}
          onClick={() => setView("engineers")}
        >
          Engineers View
        </button>
        <button
          className={view === "initiatives" ? "active" : ""}
          onClick={() => setView("initiatives")}
        >
          Initiatives View
        </button>
      </div>

      {view === "engineers" ? <EngineersView /> : <InitiativesView />}
    </div>
  );
}
