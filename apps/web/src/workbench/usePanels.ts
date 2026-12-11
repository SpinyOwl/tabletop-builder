import { useCallback, useEffect, useState } from "react";
import { useMediaQuery } from "./useMediaQuery";
import { useStoredFlag } from "./useStoredFlag";

/** Below these widths a side panel stops taking room and slides over the view instead. */
export const PROPERTIES_DRAWER_QUERY = "(max-width: 1279px)";
export const EXPLORER_DRAWER_QUERY = "(max-width: 1099px)";

const EXPLORER_KEY = "layout.explorer";
const PROPERTIES_KEY = "layout.properties";

export interface PanelState {
  open: boolean;
  /** Slides over the view instead of sitting beside it. */
  drawer: boolean;
  toggle(): void;
}

interface Slide {
  drawer: boolean;
  closesOn: string;
  open: boolean;
}

/** A drawer stays open only in the mode, and at the place, it was opened in. */
function isOpen(slide: Slide, drawer: boolean, closesOn: string): boolean {
  return slide.open && slide.drawer === drawer && slide.closesOn === closesOn;
}

/**
 * One side panel: docked, it remembers open/closed between visits; as a
 * drawer it starts closed, so a narrow window opens straight onto the view.
 */
function usePanel(key: string, query: string, closesOn = ""): PanelState {
  const [docked, , flipDocked] = useStoredFlag(key, true);
  const drawer = useMediaQuery(query);
  const [slide, setSlide] = useState<Slide>({ drawer, closesOn, open: false });
  const drawerOpen = isOpen(slide, drawer, closesOn);
  const toggleDrawer = useCallback(
    () => setSlide((was) => ({ drawer, closesOn, open: !isOpen(was, drawer, closesOn) })),
    [drawer, closesOn],
  );
  return drawer
    ? { open: drawerOpen, drawer, toggle: toggleDrawer }
    : { open: docked, drawer, toggle: flipDocked };
}

/**
 * The project tree and the properties panel; Ctrl+B and Ctrl+Alt+B show or hide them.
 * The tree's drawer closes once a resource opens, i.e. when `location` changes.
 */
export function usePanels(location: string) {
  const explorer = usePanel(EXPLORER_KEY, EXPLORER_DRAWER_QUERY, location);
  const properties = usePanel(PROPERTIES_KEY, PROPERTIES_DRAWER_QUERY);

  const toggleExplorer = explorer.toggle;
  const toggleProperties = properties.toggle;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "b" || e.shiftKey) return;
      e.preventDefault();
      if (e.altKey) toggleProperties();
      else toggleExplorer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleExplorer, toggleProperties]);

  return { explorer, properties };
}
