import type { ReactNode } from "react";
import { useStore } from "zustand";
import { findUsages, renameResource, type Project, type ResourceRef } from "@ttb/core";
import { Row, Section } from "../../editor/fields";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Slot } from "../slots";
import { acceptedName } from "../useResourceActions";
import { NameField } from "./NameField";
import { UsageLinks } from "./UsageLinks";

/** A read-only line of the properties panel. */
export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Row label={label}>
      <span className="f-value">{children}</span>
    </Row>
  );
}

interface Props {
  project: Project;
  resource: ResourceRef;
  name: string;
  title: string;
  /** Rows of this kind of resource, between its name and where it is used. */
  children?: ReactNode;
}

/** The properties panel of a resource tab: name, what it is, and where it is used. */
export function ResourceProperties({ project, resource, name, title, children }: Props) {
  const { t } = useI18n();
  const update = useStore(useProjectStore(), (s) => s.update);
  const usages = findUsages(project, resource);
  const rename = (raw: string) => {
    const accepted = acceptedName(project, resource, raw);
    if (accepted) update((d) => renameResource(d, resource, accepted));
  };
  return (
    <Slot name="properties">
      <div className="inspector">
        <Section title={title}>
          <NameField label={t("common.name")} value={name} onCommit={rename} />
          {children}
          <InfoRow label={t("properties.usedIn")}>
            {usages.length ? (
              <UsageLinks project={project} refs={usages} />
            ) : (
              t("properties.unused")
            )}
          </InfoRow>
        </Section>
      </div>
    </Slot>
  );
}
