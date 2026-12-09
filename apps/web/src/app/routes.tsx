import type { RouteObject } from "react-router";
import { EditorPage } from "../editor/EditorPage";
import { LibraryPage } from "../library/LibraryPage";
import { ProjectPage } from "../project/ProjectPage";
import { NotFound, Shell } from "./Shell";

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      { index: true, element: <LibraryPage /> },
      { path: "p/:projectId", element: <ProjectPage /> },
      { path: "p/:projectId/c/:componentId", element: <EditorPage /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];
