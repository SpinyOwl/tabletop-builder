import { useState } from "react";
import type { Project } from "@ttb/core";
import { NewDeckDialog } from "./NewDeckDialog";
import { useAddResources } from "./useAddResources";

/** Opens the new deck dialog; render `dialog` where the opener lives. */
export function useNewDeck(project: Project) {
  const { addDeck } = useAddResources(project.id);
  const [isOpen, setOpen] = useState(false);
  const close = () => setOpen(false);
  const dialog = isOpen ? (
    <NewDeckDialog
      project={project}
      onCreate={(choice) => {
        close();
        addDeck(choice);
      }}
      onClose={close}
    />
  ) : null;
  return { openDeckDialog: () => setOpen(true), dialog };
}
