// Fails CI when an outside pull request has not accepted the contributor terms.
// Usage: PR_BODY=… AUTHOR_ASSOCIATION=… node scripts/check-contributor-terms.mjs
import { acceptsContributorTerms } from "./contributor-terms.mjs";

const pullRequest = {
  body: process.env.PR_BODY,
  authorAssociation: process.env.AUTHOR_ASSOCIATION,
};
if (!acceptsContributorTerms(pullRequest)) {
  console.error(
    "Tick «I agree to the contributor terms» in the pull request description (see CONTRIBUTING.md#contributor-terms).",
  );
  process.exit(1);
}
console.log("Contributor terms accepted.");
