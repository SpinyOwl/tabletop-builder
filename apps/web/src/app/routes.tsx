import type { RouteObject } from "react-router";
import { DeckPage } from "../deck/DeckPage";
import { EditorPage } from "../editor/EditorPage";
import { LibraryPage } from "../library/LibraryPage";
import { PrintProfilePage } from "../print/PrintProfilePage";
import { ProjectPage } from "../project/ProjectPage";
import { ResourcesPage } from "../resources/ResourcesPage";
import { TablePage } from "../table/TablePage";
import { Workbench } from "../workbench/Workbench";
import { NotFound, Shell } from "./Shell";

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      { index: true, element: <LibraryPage /> },
      {
        path: "p/:projectId",
        element: <Workbench />,
        children: [
          { index: true, element: <ProjectPage /> },
          { path: "c/:componentId", element: <EditorPage /> },
          { path: "t/:tableId", element: <TablePage /> },
          { path: "d/:deckId", element: <DeckPage /> },
          { path: "p/:profileId", element: <PrintProfilePage /> },
          { path: "resources/:section?", element: <ResourcesPage /> },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
];
