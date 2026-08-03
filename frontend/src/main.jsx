import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { router } from "./router";
import { AuthProvider } from "./providers/AuthProvider";
import { BlockchainProvider } from "./providers/BlockchainProvider";
import { ToastProvider } from "./providers/ToastProvider";
import "./styles/index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ToastProvider>
      <BlockchainProvider>
        <AuthProvider>
          <RouterProvider router={router} future={{ v7_startTransition: true }} />
        </AuthProvider>
      </BlockchainProvider>
    </ToastProvider>
  </React.StrictMode>
);
