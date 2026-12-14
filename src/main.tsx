import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { installAuthorClock } from "./lib/authorClock";
import { installSfx } from "./lib/sfx";
import "./index.css";

if (import.meta.env.DEV) installAuthorClock();
installSfx();

const root = document.getElementById("root");
if (!root) {
  throw new Error("Root element #root is missing");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
