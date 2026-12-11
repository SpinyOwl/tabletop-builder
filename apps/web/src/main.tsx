import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { AppRoot } from "./app/AppRoot";
import { createPlatform } from "./platform/createPlatform";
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
import "./styles/keys.css";
import "./styles/tour.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root not found");

const platform = await createPlatform();
const router = createBrowserRouter(routes);

createRoot(root).render(
  <StrictMode>
    <AppRoot platform={platform} router={router}>
      {import.meta.env.PROD && platform.kind === "web" && <UpdatePrompt />}
    </AppRoot>
  </StrictMode>,
);
