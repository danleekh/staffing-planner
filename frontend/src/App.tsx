import { useState } from "react";
import "./App.css";
import InitiativesView from "./InitiativesView";
import EngineerInitiativeView from "./EngineerInitiativeView";

export default function App() {
  const [view, setView] = useState<"initiatives" | "engineers">("initiatives");

  return (
    <div className="app-container">
      <div className="view-toggle">
        <button
          className={view === "initiatives" ? "active" : ""}
          onClick={() => setView("initiatives")}
        >
          Initiatives Timeline
        </button>
        <button
          className={view === "engineers" ? "active" : ""}
          onClick={() => setView("engineers")}
        >
          Engineers & Initiatives
        </button>
      </div>

      {view === "initiatives" && <InitiativesView />}
      {view === "engineers" && <EngineerInitiativeView />}
    </div>
  );
}
