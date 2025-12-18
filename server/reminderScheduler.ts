import { getDb } from "./db";
import { events, tickets, lineAccounts } from "../drizzle/schema";
import { eq, and, gte, lte, isNotNull } from "drizzle-orm";
import { notifyEventReminder } from "./lineOfficialAuth";

/**
 * リマインダー通知スケジューラー
 * 定期的に実行して、前日・当日のリマインダーを送信
 */

/**
 * 前日リマインダーを送信（イベント開始24時間前）
 */
export async function sendDayBeforeReminders() {
  const db = await getDb();
  if (!db) return;

  const now = Date.now();
  const tomorrow = now + 24 * 60 * 60 * 1000;
  const tomorrowEnd = tomorrow + 60 * 60 * 1000; // 1時間の範囲

  try {
    // 明日開催されるイベントを取得
    const upcomingEvents = await db
      .select()
      .from(events)
      .where(
        and(
          gte(events.startsAt, tomorrow),
          lte(events.startsAt, tomorrowEnd),
          eq(events.status, "published")
        )
      );

    for (const event of upcomingEvents) {
      // イベントの参加者を取得
      const eventTickets = await db
        .select({
          ticket: tickets,
          lineAccount: lineAccounts,
        })
        .from(tickets)
        .leftJoin(lineAccounts, eq(tickets.userId, lineAccounts.userId))
        .where(
          and(
            eq(tickets.eventId, event.id),
            eq(tickets.status, "reserved"),
            isNotNull(lineAccounts.lineUserId)
          )
        );

      // 各参加者にリマインダーを送信
      for (const { lineAccount } of eventTickets) {
        if (!lineAccount?.lineUserId) continue;

        try {
          await notifyEventReminder(
            lineAccount.lineUserId,
            event.title,
            new Date(event.startsAt),
            event.locationName || "未設定"
          );
          console.log(`[Reminder] Sent day-before reminder for event ${event.id} to user ${lineAccount.userId}`);
        } catch (error) {
          console.error(`[Reminder] Failed to send day-before reminder:`, error);
        }
      }
    }
  } catch (error) {
    console.error("[Reminder] Error in sendDayBeforeReminders:", error);
  }
}

/**
 * 当日2時間前リマインダーを送信
 */
export async function sendTwoHourReminders() {
  const db = await getDb();
  if (!db) return;

  const now = Date.now();
  const twoHoursLater = now + 2 * 60 * 60 * 1000;
  const twoHoursEnd = twoHoursLater + 15 * 60 * 1000; // 15分の範囲

  try {
    const upcomingEvents = await db
      .select()
      .from(events)
      .where(
        and(
          gte(events.startsAt, twoHoursLater),
          lte(events.startsAt, twoHoursEnd),
          eq(events.status, "published")
        )
      );

    for (const event of upcomingEvents) {
      const eventTickets = await db
        .select({
          ticket: tickets,
          lineAccount: lineAccounts,
        })
        .from(tickets)
        .leftJoin(lineAccounts, eq(tickets.userId, lineAccounts.userId))
        .where(
          and(
            eq(tickets.eventId, event.id),
            eq(tickets.status, "reserved"),
            isNotNull(lineAccounts.lineUserId)
          )
        );

      for (const { lineAccount } of eventTickets) {
        if (!lineAccount?.lineUserId) continue;

        try {
          await notifyEventReminder(
            lineAccount.lineUserId,
            event.title,
            new Date(event.startsAt),
            event.locationName || "未設定",
            "2時間前"
          );
          console.log(`[Reminder] Sent 2-hour reminder for event ${event.id} to user ${lineAccount.userId}`);
        } catch (error) {
          console.error(`[Reminder] Failed to send 2-hour reminder:`, error);
        }
      }
    }
  } catch (error) {
    console.error("[Reminder] Error in sendTwoHourReminders:", error);
  }
}

/**
 * 当日30分前リマインダーを送信
 */
export async function sendThirtyMinuteReminders() {
  const db = await getDb();
  if (!db) return;

  const now = Date.now();
  const thirtyMinutesLater = now + 30 * 60 * 1000;
  const thirtyMinutesEnd = thirtyMinutesLater + 10 * 60 * 1000; // 10分の範囲

  try {
    const upcomingEvents = await db
      .select()
      .from(events)
      .where(
        and(
          gte(events.startsAt, thirtyMinutesLater),
          lte(events.startsAt, thirtyMinutesEnd),
          eq(events.status, "published")
        )
      );

    for (const event of upcomingEvents) {
      const eventTickets = await db
        .select({
          ticket: tickets,
          lineAccount: lineAccounts,
        })
        .from(tickets)
        .leftJoin(lineAccounts, eq(tickets.userId, lineAccounts.userId))
        .where(
          and(
            eq(tickets.eventId, event.id),
            eq(tickets.status, "reserved"),
            isNotNull(lineAccounts.lineUserId)
          )
        );

      for (const { lineAccount } of eventTickets) {
        if (!lineAccount?.lineUserId) continue;

        try {
          await notifyEventReminder(
            lineAccount.lineUserId,
            event.title,
            new Date(event.startsAt),
            event.locationName || "未設定",
            "30分前"
          );
          console.log(`[Reminder] Sent 30-minute reminder for event ${event.id} to user ${lineAccount.userId}`);
        } catch (error) {
          console.error(`[Reminder] Failed to send 30-minute reminder:`, error);
        }
      }
    }
  } catch (error) {
    console.error("[Reminder] Error in sendThirtyMinuteReminders:", error);
  }
}

/**
 * リマインダースケジューラーを開始
 * 15分ごとに実行
 */
export function startReminderScheduler() {
  console.log("[Reminder] Scheduler started");

  // 15分ごとに実行
  setInterval(async () => {
    console.log("[Reminder] Running scheduled checks...");
    await sendDayBeforeReminders();
    await sendTwoHourReminders();
    await sendThirtyMinuteReminders();
  }, 15 * 60 * 1000); // 15分

  // 初回実行
  setTimeout(async () => {
    await sendDayBeforeReminders();
    await sendTwoHourReminders();
    await sendThirtyMinuteReminders();
  }, 5000); // 5秒後に初回実行
}
