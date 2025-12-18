import { eq, and, desc, sql, gte, lte, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  events, InsertEvent, Event,
  tickets, InsertTicket, Ticket,
  orders, InsertOrder, Order,
  onsitePayments, InsertOnsitePayment,
  lineAccounts, InsertLineAccount,
  consents, InsertConsent,
  lineNotifications, InsertLineNotification,
  participantListSettings, InsertParticipantListSetting,
  announcements, InsertAnnouncement, Announcement,
  announcementReactions, InsertAnnouncementReaction
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ==================== USER QUERIES ====================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "displayName", "phone"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateUserRole(userId: number, role: "participant" | "host" | "admin" | "user") {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ role }).where(eq(users.id, userId));
}

export async function updateUserProfile(userId: number, profile: {
  displayName: string;
  email: string | null;
  phone: string | null;
}) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({
    displayName: profile.displayName,
    email: profile.email,
    phone: profile.phone,
  }).where(eq(users.id, userId));
}

// ==================== EVENT QUERIES ====================

export async function createEvent(event: InsertEvent) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(events).values(event);
  return result[0].insertId;
}

export async function getEventById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(events).where(eq(events.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getPublicEvents(limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events)
    .where(and(
      eq(events.visibility, "public"),
      eq(events.status, "published")
    ))
    .orderBy(desc(events.startsAt))
    .limit(limit);
}

export async function getEventsByHost(hostUserId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events)
    .where(eq(events.hostUserId, hostUserId))
    .orderBy(desc(events.createdAt));
}

export async function updateEvent(id: number, data: Partial<InsertEvent>) {
  const db = await getDb();
  if (!db) return;
  await db.update(events).set(data).where(eq(events.id, id));
}

export async function deleteEvent(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(events).where(eq(events.id, id));
}

// ==================== TICKET QUERIES ====================

export async function createTicket(ticket: InsertTicket) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(tickets).values(ticket);
  return result[0].insertId;
}

export async function getTicketById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(tickets).where(eq(tickets.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getTicketByQrCode(qrCode: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(tickets).where(eq(tickets.qrCode, qrCode)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getTicketsByEvent(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(tickets)
    .where(eq(tickets.eventId, eventId))
    .orderBy(desc(tickets.createdAt));
}

export async function getTicketsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(tickets)
    .where(eq(tickets.userId, userId))
    .orderBy(desc(tickets.createdAt));
}

export async function getActiveTicketCount(eventId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ count: sql<number>`count(*)` })
    .from(tickets)
    .where(and(
      eq(tickets.eventId, eventId),
      or(
        eq(tickets.status, "reserved"),
        eq(tickets.status, "paid"),
        eq(tickets.status, "attended")
      )
    ));
  return result[0]?.count ?? 0;
}

export async function updateTicket(id: number, data: Partial<InsertTicket>) {
  const db = await getDb();
  if (!db) return;
  await db.update(tickets).set(data).where(eq(tickets.id, id));
}

export async function updateTicketStatus(id: number, status: Ticket["status"]) {
  const db = await getDb();
  if (!db) return;
  await db.update(tickets).set({ status }).where(eq(tickets.id, id));
}

// ==================== ORDER QUERIES ====================

export async function createOrder(order: InsertOrder) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(orders).values(order);
  return result[0].insertId;
}

export async function getOrderById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getOrderByTicketId(ticketId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.ticketId, ticketId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getOrderBySessionId(sessionId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.providerSessionId, sessionId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateOrder(id: number, data: Partial<InsertOrder>) {
  const db = await getDb();
  if (!db) return;
  await db.update(orders).set(data).where(eq(orders.id, id));
}

// ==================== ONSITE PAYMENT QUERIES ====================

export async function createOnsitePayment(payment: InsertOnsitePayment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(onsitePayments).values(payment);
  return result[0].insertId;
}

export async function getOnsitePaymentByTicketId(ticketId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(onsitePayments).where(eq(onsitePayments.ticketId, ticketId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ==================== LINE ACCOUNT QUERIES ====================

export async function linkLineAccount(data: InsertLineAccount) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(lineAccounts).values(data).onDuplicateKeyUpdate({
    set: { isOptIn: data.isOptIn ?? 1 }
  });
}

export async function getLineAccountByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(lineAccounts).where(eq(lineAccounts.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getLineAccountByLineUserId(lineUserId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(lineAccounts).where(eq(lineAccounts.lineUserId, lineUserId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createLineAccount(data: InsertLineAccount) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(lineAccounts).values(data);
}

// ==================== CONSENT QUERIES ====================

export async function createConsent(consent: InsertConsent) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(consents).values(consent);
}

export async function getLatestConsent(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(consents)
    .where(eq(consents.userId, userId))
    .orderBy(desc(consents.acceptedAt))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ==================== LINE NOTIFICATION QUERIES ====================

export async function createLineNotification(notification: InsertLineNotification) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(lineNotifications).values(notification);
}

export async function getLineNotificationsByTicket(ticketId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(lineNotifications)
    .where(eq(lineNotifications.ticketId, ticketId));
}

// ==================== ADMIN QUERIES ====================

export async function searchUsers(query: string, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users)
    .where(or(
      sql`${users.name} LIKE ${`%${query}%`}`,
      sql`${users.email} LIKE ${`%${query}%`}`,
      sql`${users.displayName} LIKE ${`%${query}%`}`
    ))
    .limit(limit);
}

export async function searchEvents(query: string, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events)
    .where(sql`${events.title} LIKE ${`%${query}%`}`)
    .orderBy(desc(events.createdAt))
    .limit(limit);
}

export async function getAllOrders(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}


// ==================== PARTICIPANT LIST SETTINGS ====================

export async function getParticipantListSetting(eventId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(participantListSettings)
    .where(eq(participantListSettings.eventId, eventId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createParticipantListSetting(eventId: number) {
  const db = await getDb();
  if (!db) return;
  await db.insert(participantListSettings).values({
    eventId,
    isPublic: 1,
  }).onDuplicateKeyUpdate({
    set: { isPublic: 1 },
  });
}

export async function updateParticipantListVisibility(eventId: number, isPublic: boolean) {
  const db = await getDb();
  if (!db) return;
  await db.update(participantListSettings)
    .set({ isPublic: isPublic ? 1 : 0 })
    .where(eq(participantListSettings.eventId, eventId));
}

// ==================== ANNOUNCEMENTS ====================

export async function createAnnouncement(announcement: InsertAnnouncement) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(announcements).values(announcement);
  return result[0].insertId;
}

export async function getAnnouncementsByEvent(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(announcements)
    .where(eq(announcements.eventId, eventId))
    .orderBy(desc(announcements.createdAt));
}

export async function getAnnouncementById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(announcements)
    .where(eq(announcements.id, id))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function deleteAnnouncement(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(announcements).where(eq(announcements.id, id));
}

// ==================== ANNOUNCEMENT REACTIONS ====================

export async function addAnnouncementReaction(reaction: InsertAnnouncementReaction) {
  const db = await getDb();
  if (!db) return;
  await db.insert(announcementReactions).values(reaction);
}

export async function getReactionsByAnnouncement(announcementId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(announcementReactions)
    .where(eq(announcementReactions.announcementId, announcementId));
}

export async function removeAnnouncementReaction(announcementId: number, userId: number | null, emoji: string) {
  const db = await getDb();
  if (!db) return;
  if (userId) {
    await db.delete(announcementReactions)
      .where(and(
        eq(announcementReactions.announcementId, announcementId),
        eq(announcementReactions.userId, userId),
        eq(announcementReactions.emoji, emoji)
      ));
  } else {
    await db.delete(announcementReactions)
      .where(and(
        eq(announcementReactions.announcementId, announcementId),
        sql`${announcementReactions.userId} IS NULL`,
        eq(announcementReactions.emoji, emoji)
      ));
  }
}


// ==================== LINE OFFICIAL ACCOUNT ====================

export async function linkLineOfficialAccount(userId: number, lineUserId: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(lineAccounts).values({
    userId,
    lineUserId,
    isOptIn: 1,
  }).onDuplicateKeyUpdate({
    set: { lineUserId, isOptIn: 1 },
  });
}

export async function getLineUserIdByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(lineAccounts)
    .where(eq(lineAccounts.userId, userId))
    .limit(1);
  return result.length > 0 ? result[0].lineUserId : undefined;
}

export async function getUserIdByLineUserId(lineUserId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(lineAccounts)
    .where(eq(lineAccounts.lineUserId, lineUserId))
    .limit(1);
  return result.length > 0 ? result[0].userId : undefined;
}

export async function sendLineNotification(notification: InsertLineNotification) {
  const db = await getDb();
  if (!db) return;
  await db.insert(lineNotifications).values(notification);
}
