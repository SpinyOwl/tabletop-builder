// Whether a pull request accepts the contributor terms in CONTRIBUTING.md.
export const TERMS_CHECKBOX = /^\s*[-*]\s*\[[xX]\]\s*I agree to the \[contributor terms\]/m;

/** The repository owner and members don't need to accept the terms on each PR. */
const EXEMPT_ASSOCIATIONS = new Set(["OWNER", "MEMBER"]);

/** True when the PR author is exempt or ticked the contributor terms checkbox. */
export function acceptsContributorTerms({ body, authorAssociation }) {
  return EXEMPT_ASSOCIATIONS.has(authorAssociation) || TERMS_CHECKBOX.test(body ?? "");
}
