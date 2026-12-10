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
};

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
