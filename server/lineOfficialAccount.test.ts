import { describe, expect, it } from "vitest";
import { ENV } from "./_core/env";

describe("LINE Official Account credentials", () => {
  it("should have LINE_OFFICIAL_ACCOUNT_USER_ID set", () => {
    expect(ENV.lineOfficialAccountUserId).toBeDefined();
    expect(ENV.lineOfficialAccountUserId).toBe("@470arpgt");
  });

  it("should have LINE_OFFICIAL_ACCOUNT_ACCESS_TOKEN set", () => {
    expect(ENV.lineOfficialAccountAccessToken).toBeDefined();
    expect(ENV.lineOfficialAccountAccessToken?.length).toBeGreaterThan(0);
  });

  it("should have valid token format", () => {
    const token = ENV.lineOfficialAccountAccessToken;
    // LINE access tokens are typically long base64-encoded strings
    expect(token).toMatch(/^[A-Za-z0-9+/=]+$/);
  });
});
