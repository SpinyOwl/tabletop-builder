import { pathToCustomShape } from "../shape/convert";
import { captionsToVariables } from "./captionsToVariables";
import { CURRENT_SCHEMA_VERSION, ProjectSchema, type Project } from "./project";

/** Upgrades a raw document from version N to N + 1. */
export type Migration = (doc: Record<string, unknown>) => Record<string, unknown>;

/**
 * Migrations keyed by the version they upgrade FROM. Every schema change adds
 * one entry here and a test with a document of the old version.
 */
export const MIGRATIONS: Record<number, Migration> = {
  /** v2: user folders in the project tree. */
  1: (doc) => ({ ...doc, folders: [] }),
  /** v3: HTML markups and stylesheets. */
  2: (doc) => ({ markups: [], stylesheets: [], ...doc }),
  /** v4: map grids — `numbering` becomes `labels`; terrains. */
  3: (doc) => ({ terrains: [], ...gridLabelsV4(doc) }),
  /** v5: "choice" columns with a list of values; older documents have none, nothing to change. */
  4: (doc) => doc,
  /** v6: keyword names in other languages; older keywords have none, nothing to change. */
  5: (doc) => doc,
  /** v7: {{t:key}} captions become text variables; the translation table goes. */
  6: captionsToVariables,
  /** v8: components lose `kind`; shape, size and content say what they are. */
  7: dropComponentKind,
  /** v9: components are called templates, in the document and in folder categories. */
  8: componentsToTemplates,
  /** v10: custom `path` outlines become editable `custom` contours. */
  9: pathShapesToContours,
};

function pathShapesToContours(doc: Record<string, unknown>): Record<string, unknown> {
  return {
    ...doc,
    templates: list(doc.templates).map((t) => {
      if (!isObject(t) || !isObject(t.shape) || t.shape.kind !== "path") return t;
      const d = typeof t.shape.d === "string" ? t.shape.d : "";
      return { ...t, shape: pathToCustomShape(d) ?? { kind: "rect" } };
    }),
  };
}

function componentsToTemplates(doc: Record<string, unknown>): Record<string, unknown> {
  const { components, ...rest } = doc;
  const folders = Array.isArray(doc.folders) ? doc.folders : [];
  return {
    ...rest,
    templates: [list(components), list(rest.templates)].flat(),
    folders: folders.map((f: unknown) =>
      isObject(f) && f.category === "components" ? { ...f, category: "templates" } : f,
    ),
  };
}

function dropComponentKind(doc: Record<string, unknown>): Record<string, unknown> {
  const components = Array.isArray(doc.components) ? doc.components : [];
  return {
    ...doc,
    components: components.map((c: unknown) => {
      if (!isObject(c)) return c;
      const { kind: _kind, ...rest } = c;
      return rest;
    }),
  };
}

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null;

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Grid `numbering: boolean` (≤ v3) → `labels: "colrow" | "none"`, in a node or a node patch. */
function numberingToLabels(props: Json): Json {
  if (!("numbering" in props)) return props;
  const { numbering, ...rest } = props;
  return { ...rest, labels: numbering ? "colrow" : "none" };
}

function migrateNode(node: unknown): unknown {
  if (!isObject(node)) return node;
  const out = node.type === "grid" ? numberingToLabels(node) : { ...node };
  if (Array.isArray(out.children)) out.children = out.children.map(migrateNode);
  if (out.child) out.child = migrateNode(out.child);
  return out;
}

/** Applies `numberingToLabels` to every patch of a `{ id: { prop: value } }` record. */
function migratePatches(patches: unknown): unknown {
  if (!isObject(patches)) return patches;
  return Object.fromEntries(
    Object.entries(patches).map(([id, p]) => [id, isObject(p) ? numberingToLabels(p) : p]),
  );
}

function gridLabelsV4(doc: Json): Json {
  const components = Array.isArray(doc.components) ? doc.components : [];
  const decks = Array.isArray(doc.decks) ? doc.decks : [];
  return {
    ...doc,
    components: components.map((c: unknown) =>
      isObject(c)
        ? {
            ...c,
            face: migrateNode(c.face),
            ...(c.back ? { back: migrateNode(c.back) } : {}),
            ...(c.patches ? { patches: migratePatches(c.patches) } : {}),
          }
        : c,
    ),
    decks: decks.map((d: unknown) =>
      isObject(d) && isObject(d.overrides)
        ? {
            ...d,
            overrides: Object.fromEntries(
              Object.entries(d.overrides).map(([row, p]) => [row, migratePatches(p)]),
            ),
          }
        : d,
    ),
  };
}

export class ProjectVersionError extends Error {
  constructor(readonly version: number) {
    super(
      `Project schema version ${version} is newer than this app supports (${CURRENT_SCHEMA_VERSION}).`,
    );
    this.name = "ProjectVersionError";
  }
}

export function migrate(
  input: unknown,
  migrations: Record<number, Migration> = MIGRATIONS,
  target = CURRENT_SCHEMA_VERSION,
): Record<string, unknown> {
  if (typeof input !== "object" || input === null) throw new Error("Project must be an object");
  let doc = { ...(input as Record<string, unknown>) };
  let version = typeof doc.schemaVersion === "number" ? doc.schemaVersion : 0;
  if (version > target) throw new ProjectVersionError(version);
  while (version < target) {
    const step = migrations[version];
    if (!step) throw new Error(`No migration from schema version ${version}`);
    doc = step(doc);
    version += 1;
    doc.schemaVersion = version;
  }
  return doc;
}

/** Migrates and validates a document of any known version. */
export function parseProject(input: unknown): Project {
  return ProjectSchema.parse(migrate(input)) as Project;
}
