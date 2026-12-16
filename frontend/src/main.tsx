import "@fontsource-variable/plus-jakarta-sans";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
import { ToastProvider } from "./components/overlay";
import "./index.css";
import { CaseProvider } from "./lib/case";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <CaseProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </CaseProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
