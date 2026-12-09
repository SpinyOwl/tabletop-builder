import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { createWebPlatform } from "@ttb/platform/web";
import { AppRoot } from "./app/AppRoot";
import { routes } from "./app/routes";
import "./styles/tokens.css";
import "./styles/app.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root not found");

const platform = createWebPlatform();
const router = createBrowserRouter(routes);

createRoot(root).render(
  <StrictMode>
    <AppRoot platform={platform} router={router} />
  </StrictMode>,
);
