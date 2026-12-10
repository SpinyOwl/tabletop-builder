import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { detectRuntime } from "@ttb/platform";
import { createWebPlatform } from "@ttb/platform/web";
import { AppRoot } from "./app/AppRoot";
import { routes } from "./app/routes";
import { UpdatePrompt } from "./app/UpdatePrompt";
import "./fonts";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/shell.css";
import "./styles/menus.css";
import "./styles/dialogs.css";
import "./styles/library.css";
import "./styles/project.css";
import "./styles/editor.css";
import "./styles/canvas.css";
import "./styles/panels.css";
import "./styles/inspector.css";
import "./styles/resources.css";
import "./styles/table.css";
import "./styles/deck.css";
import "./styles/play.css";
import "./styles/print.css";
import "./styles/code.css";
import "./styles/workbench.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root not found");

const platform = createWebPlatform();
const router = createBrowserRouter(routes);

createRoot(root).render(
  <StrictMode>
    <AppRoot platform={platform} router={router}>
      {import.meta.env.PROD && detectRuntime(globalThis) === "web" && <UpdatePrompt />}
    </AppRoot>
  </StrictMode>,
);
