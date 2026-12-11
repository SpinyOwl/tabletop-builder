import { describe, expect, it } from "vitest";
import { acceptsContributorTerms } from "./contributor-terms.mjs";

const ticked =
  "- [x] I agree to the [contributor terms](../blob/main/CONTRIBUTING.md#contributor-terms): …";
const unticked =
  "- [ ] I agree to the [contributor terms](../blob/main/CONTRIBUTING.md#contributor-terms): …";

describe("acceptsContributorTerms", () => {
  it("accepts a ticked checkbox from an outside contributor", () => {
    expect(
      acceptsContributorTerms({ body: `## Terms\n${ticked}`, authorAssociation: "CONTRIBUTOR" }),
    ).toBe(true);
  });

  it("accepts an upper-case X and a star bullet", () => {
    expect(
      acceptsContributorTerms({
        body: ticked.replace("- [x]", "* [X]"),
        authorAssociation: "NONE",
      }),
    ).toBe(true);
  });

  it("refuses an unticked checkbox or a missing body", () => {
    expect(
      acceptsContributorTerms({ body: unticked, authorAssociation: "FIRST_TIME_CONTRIBUTOR" }),
    ).toBe(false);
    expect(acceptsContributorTerms({ body: undefined, authorAssociation: "NONE" })).toBe(false);
  });

  it("exempts the owner and members", () => {
    expect(acceptsContributorTerms({ body: "", authorAssociation: "OWNER" })).toBe(true);
    expect(acceptsContributorTerms({ body: "", authorAssociation: "MEMBER" })).toBe(true);
  });
});
