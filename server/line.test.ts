import { describe, expect, it } from "vitest";
import { ENV } from "./_core/env";

describe("LINE credentials", () => {
  it("should have LINE_CHANNEL_ID configured", () => {
    expect(ENV.lineChannelId).toBeDefined();
    expect(ENV.lineChannelId).toBeTruthy();
    expect(typeof ENV.lineChannelId).toBe("string");
    expect(ENV.lineChannelId.length).toBeGreaterThan(0);
  });

  it("should have LINE_CHANNEL_SECRET configured", () => {
    expect(ENV.lineChannelSecret).toBeDefined();
    expect(ENV.lineChannelSecret).toBeTruthy();
    expect(typeof ENV.lineChannelSecret).toBe("string");
    expect(ENV.lineChannelSecret.length).toBeGreaterThan(0);
  });

  it("LINE_CHANNEL_ID should be numeric string", () => {
    expect(/^\d+$/.test(ENV.lineChannelId)).toBe(true);
  });

  it("LINE_CHANNEL_SECRET should be hex string", () => {
    expect(/^[a-f0-9]+$/.test(ENV.lineChannelSecret)).toBe(true);
  });
});
