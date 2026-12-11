import type { RouteObject } from "react-router";
import { CodePage } from "../code/CodePage";
import { DeckPage } from "../deck/DeckPage";
import { EditorPage } from "../editor/EditorPage";
import { HotkeysPage } from "../keys/HotkeysPage";
import { LibraryPage } from "../library/LibraryPage";
import { PlayPage } from "../play/PlayPage";
import { PrintProfilePage } from "../print/PrintProfilePage";
import { ProjectPage } from "../project/ProjectPage";
import { ResourcesPage } from "../resources/ResourcesPage";
import { SourcePage } from "../code/SourcePage";
import { TablePage } from "../table/TablePage";
import { TranslationsPage } from "../translations/TranslationsPage";
import { Workbench } from "../workbench/Workbench";
import { NotFound, Shell } from "./Shell";

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      { index: true, element: <LibraryPage /> },
      { path: "keys", element: <HotkeysPage /> },
      {
        path: "p/:projectId",
        element: <Workbench />,
        children: [
          { index: true, element: <ProjectPage /> },
          { path: "c/:templateId", element: <EditorPage /> },
          { path: "play/:templateId", element: <PlayPage /> },
          { path: "t/:tableId", element: <TablePage /> },
          { path: "d/:deckId", element: <DeckPage /> },
          { path: "p/:profileId", element: <PrintProfilePage /> },
          { path: "translations", element: <TranslationsPage /> },
          { path: "m/:itemId", element: <CodePage kind="markup" /> },
          { path: "s/:itemId", element: <CodePage kind="stylesheet" /> },
          { path: "resources/:section?", element: <ResourcesPage /> },
          { path: "src/*", element: <SourcePage /> },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
];
