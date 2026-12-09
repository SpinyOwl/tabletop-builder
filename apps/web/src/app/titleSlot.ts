import { createContext, useContext } from "react";

/** The middle of the app title bar; an open project fills it through a portal. */
export const TitleSlotContext = createContext<HTMLElement | null>(null);

export const useTitleSlot = () => useContext(TitleSlotContext);
