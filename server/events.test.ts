import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock database functions
vi.mock("./db", () => ({
  getPublicEvents: vi.fn().mockResolvedValue([
    {
      id: 1,
      title: "テストイベント",
      description: "テスト説明",
      startsAt: Date.now() + 86400000,
      endsAt: Date.now() + 90000000,
      capacity: 50,
      pricePrepaid: 3000,
      priceOnsite: 3500,
      status: "published",
      visibility: "public",
    },
  ]),
  getEventById: vi.fn().mockImplementation((id: number) => {
    if (id === 1) {
      return Promise.resolve({
        id: 1,
        title: "テストイベント",
        description: "テスト説明",
        startsAt: Date.now() + 86400000,
        endsAt: Date.now() + 90000000,
        capacity: 50,
        pricePrepaid: 3000,
        priceOnsite: 3500,
        status: "published",
        visibility: "public",
        hostUserId: 1,
      });
    }
    return Promise.resolve(undefined);
  }),
  getActiveTicketCount: vi.fn().mockResolvedValue(10),
  getEventsByHost: vi.fn().mockResolvedValue([]),
  createEvent: vi.fn().mockResolvedValue(1),
  updateEvent: vi.fn().mockResolvedValue(undefined),
  deleteEvent: vi.fn().mockResolvedValue(undefined),
  getTicketsByEvent: vi.fn().mockResolvedValue([]),
  getUserById: vi.fn().mockResolvedValue(null),
  getLineAccountByUserId: vi.fn().mockResolvedValue(null),
  getOnsitePaymentByTicketId: vi.fn().mockResolvedValue(null),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function createAuthContext(role: "user" | "host" | "admin" = "user"): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    displayName: "Test User",
    phone: null,
    loginMethod: "manus",
    role,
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
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("events.list", () => {
  it("returns public events list", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.events.list();

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("テストイベント");
    expect(result[0].status).toBe("published");
  });
});

describe("events.get", () => {
  it("returns event with ticket count", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.events.get({ id: 1 });

    expect(result.id).toBe(1);
    expect(result.title).toBe("テストイベント");
    expect(result.currentTickets).toBe(10);
  });

  it("throws NOT_FOUND for non-existent event", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.events.get({ id: 999 })).rejects.toThrow("Event not found");
  });
});

describe("events.myEvents", () => {
  it("requires authentication", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.events.myEvents()).rejects.toThrow();
  });

  it("returns events for authenticated user", async () => {
    const ctx = createAuthContext("host");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.events.myEvents();

    expect(Array.isArray(result)).toBe(true);
  });
});

describe("events.create", () => {
  it("requires host or admin role", async () => {
    const ctx = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.events.create({
        title: "新イベント",
        startsAt: Date.now() + 86400000,
        endsAt: Date.now() + 90000000,
        capacity: 30,
        pricePrepaid: 2000,
        priceOnsite: 2500,
      })
    ).rejects.toThrow("Host or Admin access required");
  });

  it("creates event for host user", async () => {
    const ctx = createAuthContext("host");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.events.create({
      title: "新イベント",
      startsAt: Date.now() + 86400000,
      endsAt: Date.now() + 90000000,
      capacity: 30,
      pricePrepaid: 2000,
      priceOnsite: 2500,
    });

    expect(result.id).toBe(1);
  });
});
