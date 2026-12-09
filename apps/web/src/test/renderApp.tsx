import { render } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { createMemoryPlatform, type Platform } from "@ttb/platform";
import { AppRoot } from "../app/AppRoot";
import { routes } from "../app/routes";

export function renderApp(path = "/", platform: Platform = createMemoryPlatform()) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const utils = render(<AppRoot platform={platform} router={router} />);
  return { ...utils, router, platform };
}
