import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-123",
    email: "test@example.com",
    name: "Test User",
    displayName: "Test Display",
    phone: "090-1234-5678",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

function createGuestContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("users.updateProfile", () => {
  it("requires authentication", async () => {
    const ctx = createGuestContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.users.updateProfile({
        displayName: "New Name",
        email: "new@example.com",
        phone: "090-9999-9999",
      })
    ).rejects.toThrow();
  });

  it("validates displayName is not empty", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.users.updateProfile({
        displayName: "",
        email: null,
        phone: null,
      })
    ).rejects.toThrow();
  });
});

describe("tickets.reserve (guest booking)", () => {
  it("allows guest to create reservation with onsite payment", async () => {
    const ctx = createGuestContext();
    const caller = appRouter.createCaller(ctx);

    // This will fail because there's no event, but it tests that the procedure
    // is accessible to guests (doesn't throw UNAUTHORIZED)
    await expect(
      caller.tickets.reserve({
        eventId: 999999,
        paymentMode: "onsite",
        guestName: "Guest User",
        guestContact: "guest@example.com",
        termsVersion: "1.0",
        privacyVersion: "1.0",
      })
    ).rejects.toThrow("Event not found");
  });
});
