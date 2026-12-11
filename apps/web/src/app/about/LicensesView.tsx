import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../i18n/useI18n";
import {
  APP_LICENSE,
  filterPackages,
  loadLicenses,
  type Licenses,
  type ThirdPartyPackage,
} from "./licenses";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; licenses: Licenses }
  | { status: "failed"; error: string };

function useLicenses(): LoadState {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  useEffect(() => {
    let current = true;
    loadLicenses().then(
      (licenses) => current && setState({ status: "ready", licenses }),
      (e: unknown) => current && setState({ status: "failed", error: (e as Error).message }),
    );
    return () => {
      current = false;
    };
  }, []);
  return state;
}

/** A collapsed license entry; its text is rendered only while open, as the full list is megabytes. */
function LicenseEntry({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="license-entry" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{title}</summary>
      {open && <pre>{text}</pre>}
    </details>
  );
}

function packageTitle(pkg: ThirdPartyPackage): string {
  return `${pkg.name} ${pkg.version} · ${pkg.license ?? "?"}`;
}

function LicenseList({ licenses }: { licenses: Licenses }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const { packages, texts } = licenses.thirdParty;
  const shown = useMemo(() => filterPackages(packages, query), [packages, query]);
  return (
    <>
      <LicenseEntry title={`${t("app.title")} · ${APP_LICENSE}`} text={licenses.own} />
      <input
        type="search"
        aria-label={t("licenses.search")}
        placeholder={t("licenses.search")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p className="muted">{t("licenses.thirdParty", { count: String(shown.length) })}</p>
      <div className="license-list">
        {shown.map((pkg) => (
          <LicenseEntry
            key={`${pkg.source}:${pkg.name}@${pkg.version}`}
            title={packageTitle(pkg)}
            text={pkg.text === null ? t("licenses.noText") : (texts[pkg.text] ?? "")}
          />
        ))}
      </div>
    </>
  );
}

/** The app's own license and every third-party license the build ships. */
export function LicensesView() {
  const { t } = useI18n();
  const state = useLicenses();
  if (state.status === "loading") return <p className="muted">{t("common.loading")}</p>;
  if (state.status === "failed")
    return <p className="dialog-error">{t("licenses.loadFailed", { error: state.error })}</p>;
  return <LicenseList licenses={state.licenses} />;
}
