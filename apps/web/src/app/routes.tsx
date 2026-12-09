import type { RouteObject } from "react-router";
import { LibraryPage } from "../library/LibraryPage";
import { NotFound, Shell } from "./Shell";

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      { index: true, element: <LibraryPage /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];
