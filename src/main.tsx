import React from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "sonner";
import App from "./App";
import { TooltipProvider } from "@/components/ui/primitives";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <TooltipProvider>
      <App />
      <Toaster
        position="top-center"
        offset={56}
        toastOptions={{
          className: "!rounded-2xl !border-black/5 !shadow-lift !font-sans",
          style: { fontFamily: "Poppins, sans-serif" },
        }}
      />
    </TooltipProvider>
  </React.StrictMode>,
);
