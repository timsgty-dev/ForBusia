import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { installAuthorClock } from "./lib/authorClock";
import { installSfx } from "./lib/sfx";
import { fillSandbox } from "./lib/sandbox";
import "./index.css";

if (import.meta.env.DEV) {
  installAuthorClock();
  fillSandbox();
}
installSfx();

// her progress has a copy in the cloud, see lib/questPass
try {
  if (import.meta.env.PROD && window.localStorage.getItem("kotik.pass.on.v1")) {
    import("./lib/questPass").then((m) => m.startPass()).catch(() => {});
  }
} catch {
  // the storage is closed (private mode): there is nothing to copy
}

const root = document.getElementById("root");
if (!root) {
  throw new Error("Root element #root is missing");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
