import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/global.css";
import "./styles/sections.css";
import "./styles/studio.css";
import App from "./App";
import { defaultApiClient } from "./services/apiClient";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App apiClient={defaultApiClient} />
  </React.StrictMode>
);
