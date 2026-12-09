import type { RouteObject } from "react-router";
import { EditorPage } from "../editor/EditorPage";
import { LibraryPage } from "../library/LibraryPage";
import { ProjectPage } from "../project/ProjectPage";
import { ResourcesPage } from "../resources/ResourcesPage";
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
          { path: "resources/:section?", element: <ResourcesPage /> },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
];
