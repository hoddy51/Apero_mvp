import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, bigint } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extended with role for Participant/Host/Admin
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  displayName: varchar("displayName", { length: 100 }),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 20 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["participant", "host", "admin", "user"]).default("participant").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * LINE account linkage
 */
export const lineAccounts = mysqlTable("line_accounts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  lineUserId: varchar("lineUserId", { length: 64 }).notNull().unique(),
  isOptIn: int("isOptIn").default(1).notNull(), // 1 = opted in, 0 = opted out
  linkedAt: timestamp("linkedAt").defaultNow().notNull(),
});

export type LineAccount = typeof lineAccounts.$inferSelect;
export type InsertLineAccount = typeof lineAccounts.$inferInsert;

/**
 * Events table
 */
export const events = mysqlTable("events", {
  id: int("id").autoincrement().primaryKey(),
  hostUserId: int("hostUserId").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 50 }),
  startsAt: bigint("startsAt", { mode: "number" }).notNull(), // UTC timestamp in ms
  endsAt: bigint("endsAt", { mode: "number" }).notNull(), // UTC timestamp in ms
  locationName: varchar("locationName", { length: 200 }),
  locationUrl: text("locationUrl"),
  capacity: int("capacity").notNull(),
  pricePrepaid: int("pricePrepaid").notNull(), // in JPY
  priceOnsite: int("priceOnsite").notNull(), // in JPY
  onsitePaymentMethods: text("onsitePaymentMethods"), // JSON string: ["cash", "paypay", etc]
  cancelPolicyTemplateId: int("cancelPolicyTemplateId"),
  cancelPolicyText: text("cancelPolicyText"),
  rulesText: text("rulesText"),
  visibility: mysqlEnum("visibility", ["public", "unlisted"]).default("public").notNull(),
  status: mysqlEnum("status", ["draft", "published", "canceled"]).default("draft").notNull(),
  imageUrl: text("imageUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;

/**
 * Tickets (reservations)
 */
export const tickets = mysqlTable("tickets", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  userId: int("userId"), // null for guest bookings
  qrCode: varchar("qrCode", { length: 64 }).notNull().unique(), // unique QR identifier
  paymentMode: mysqlEnum("paymentMode", ["prepaid", "onsite"]).notNull(),
  status: mysqlEnum("status", ["reserved", "paid", "canceled", "refunded", "attended", "no_show"]).default("reserved").notNull(),
  guestName: varchar("guestName", { length: 100 }),
  guestContact: varchar("guestContact", { length: 200 }), // email or phone
  checkedInAt: bigint("checkedInAt", { mode: "number" }), // UTC timestamp in ms
  canceledAt: bigint("canceledAt", { mode: "number" }), // UTC timestamp in ms
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Ticket = typeof tickets.$inferSelect;
export type InsertTicket = typeof tickets.$inferInsert;

/**
 * Orders (for prepaid payments via Stripe)
 */
export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  ticketId: int("ticketId").notNull(),
  provider: varchar("provider", { length: 20 }).default("stripe").notNull(),
  providerPaymentIntentId: varchar("providerPaymentIntentId", { length: 200 }),
  providerSessionId: varchar("providerSessionId", { length: 200 }),
  amount: int("amount").notNull(), // in JPY
  status: mysqlEnum("status", ["pending", "paid", "failed", "refunded"]).default("pending").notNull(),
  paidAt: bigint("paidAt", { mode: "number" }), // UTC timestamp in ms
  refundedAt: bigint("refundedAt", { mode: "number" }), // UTC timestamp in ms
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

/**
 * Onsite payments (manual recording by host)
 */
export const onsitePayments = mysqlTable("onsite_payments", {
  id: int("id").autoincrement().primaryKey(),
  ticketId: int("ticketId").notNull(),
  method: varchar("method", { length: 20 }).notNull(), // cash, paypay, etc
  amount: int("amount").notNull(), // in JPY
  paidAt: bigint("paidAt", { mode: "number" }).notNull(), // UTC timestamp in ms
  recordedBy: int("recordedBy").notNull(), // host user id
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type OnsitePayment = typeof onsitePayments.$inferSelect;
export type InsertOnsitePayment = typeof onsitePayments.$inferInsert;

/**
 * User consents (terms and privacy versions)
 */
export const consents = mysqlTable("consents", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  termsVersion: varchar("termsVersion", { length: 20 }).notNull(),
  privacyVersion: varchar("privacyVersion", { length: 20 }).notNull(),
  acceptedAt: timestamp("acceptedAt").defaultNow().notNull(),
});

export type Consent = typeof consents.$inferSelect;
export type InsertConsent = typeof consents.$inferInsert;

/**
 * LINE notifications log
 */
export const lineNotifications = mysqlTable("line_notifications", {
  id: int("id").autoincrement().primaryKey(),
  ticketId: int("ticketId").notNull(),
  notificationType: mysqlEnum("notificationType", ["reservation_complete", "day_before", "two_hours_before", "thirty_minutes_before", "after_event"]).notNull(),
  sentAt: timestamp("sentAt").defaultNow().notNull(),
  status: mysqlEnum("status", ["sent", "failed"]).default("sent").notNull(),
});

export type LineNotification = typeof lineNotifications.$inferSelect;
export type InsertLineNotification = typeof lineNotifications.$inferInsert;

/**
 * Participant list visibility settings (per event)
 */
export const participantListSettings = mysqlTable("participant_list_settings", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull().unique(),
  isPublic: int("isPublic").default(1).notNull(), // 1 = public, 0 = private
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ParticipantListSetting = typeof participantListSettings.$inferSelect;
export type InsertParticipantListSetting = typeof participantListSettings.$inferInsert;

/**
 * Event announcements (host posts only)
 */
export const announcements = mysqlTable("announcements", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  content: text("content").notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = typeof announcements.$inferInsert;

/**
 * Announcement reactions (participants can react with emoji)
 */
export const announcementReactions = mysqlTable("announcement_reactions", {
  id: int("id").autoincrement().primaryKey(),
  announcementId: int("announcementId").notNull(),
  userId: int("userId"),
  guestContact: varchar("guestContact", { length: 200 }),
  emoji: varchar("emoji", { length: 20 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AnnouncementReaction = typeof announcementReactions.$inferSelect;
export type InsertAnnouncementReaction = typeof announcementReactions.$inferInsert;
