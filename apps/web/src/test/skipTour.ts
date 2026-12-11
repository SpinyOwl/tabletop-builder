import { beforeEach } from "vitest";

// The first-launch tour welcome would cover every screen; tests that need it clear this.
beforeEach(() => {
  localStorage.setItem("ttb:tour", JSON.stringify({ main: { state: "skipped" } }));
});
