import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { EditorProvider } from "./context/EditorContext";
import "@fontsource/geist";
import "@fontsource/jetbrains-mono";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <EditorProvider>
      <App />
    </EditorProvider>
  </React.StrictMode>
);
