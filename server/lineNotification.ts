import { notifyOwner } from './_core/notification';
import * as db from './db';

// LINE notification types (matches schema enum)
export type NotificationType = 
  | 'reservation_complete'
  | 'day_before'
  | 'two_hours_before'
  | 'thirty_minutes_before'
  | 'after_event';

interface NotificationParams {
  ticketId: number;
  eventTitle: string;
  eventDate: string;
  eventLocation?: string;
  qrCode?: string;
}

// Generate notification message based on type
function generateMessage(type: NotificationType, params: NotificationParams): string {
  const { eventTitle, eventDate, eventLocation, qrCode } = params;

  switch (type) {
    case 'reservation_complete':
      return `🎉 予約が完了しました！

イベント: ${eventTitle}
日時: ${eventDate}
${eventLocation ? `場所: ${eventLocation}` : ''}

当日はQRコードをご提示ください。
マイチケットページでQRコードを確認できます。`;

    case 'day_before':
      return `📅 明日のイベントのお知らせ

イベント: ${eventTitle}
日時: ${eventDate}
${eventLocation ? `場所: ${eventLocation}` : ''}

お忘れなく！QRコードをご準備ください。`;

    case 'two_hours_before':
      return `⏰ イベント開始2時間前です

イベント: ${eventTitle}
開始: ${eventDate}
${eventLocation ? `場所: ${eventLocation}` : ''}

そろそろ準備を始めましょう！`;

    case 'thirty_minutes_before':
      return `🔔 まもなくイベント開始！

イベント: ${eventTitle}
開始: ${eventDate}
${eventLocation ? `場所: ${eventLocation}` : ''}

QRコードをご準備ください。`;

    case 'after_event':
      return `✨ イベントにご参加いただきありがとうございました！

イベント: ${eventTitle}

またのご参加をお待ちしております。`;

    default:
      return `イベント「${eventTitle}」に関するお知らせです。`;
  }
}

// Send LINE notification (placeholder - actual LINE API integration would go here)
export async function sendLineNotification(
  userId: number,
  type: NotificationType,
  params: NotificationParams
): Promise<boolean> {
  try {
    // Check if user has LINE linked
    const lineAccount = await db.getLineAccountByUserId(userId);
    if (!lineAccount || !lineAccount.isOptIn) {
      console.log(`[LINE] User ${userId} has no LINE account linked or opted out`);
      return false;
    }

    const message = generateMessage(type, params);

    // Record notification
    await db.createLineNotification({
      ticketId: params.ticketId,
      notificationType: type,
      status: 'sent',
    });

    // In production, this would call LINE Messaging API
    // For now, we'll use the owner notification as a placeholder
    console.log(`[LINE] Sending ${type} notification to user ${userId}`);
    console.log(`[LINE] Message: ${message}`);

    // Notify owner about the notification (for demo purposes)
    await notifyOwner({
      title: `LINE通知送信: ${type}`,
      content: `ユーザーID: ${userId}\n\n${message}`,
    });

    // Update notification status
    // In production, update based on LINE API response
    
    return true;
  } catch (error) {
    console.error('[LINE] Failed to send notification:', error);
    return false;
  }
}

// Schedule notifications for a ticket
export async function scheduleTicketNotifications(
  ticketId: number,
  userId: number,
  event: {
    title: string;
    startsAt: number;
    endsAt: number;
    locationName?: string | null;
  }
): Promise<void> {
  const eventDate = new Date(event.startsAt).toLocaleString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const params: NotificationParams = {
    ticketId,
    eventTitle: event.title,
    eventDate,
    eventLocation: event.locationName || undefined,
  };

  // Send reservation complete notification immediately
  await sendLineNotification(userId, 'reservation_complete', params);

  // Schedule other notifications
  // In production, these would be scheduled via a job queue
  const now = Date.now();
  const dayBefore = event.startsAt - 24 * 60 * 60 * 1000;
  const twoHoursBefore = event.startsAt - 2 * 60 * 60 * 1000;
  const thirtyMinsBefore = event.startsAt - 30 * 60 * 1000;

  // Note: In production, scheduled notifications would be handled by a job queue
  // For now, we just log the scheduled times
  console.log(`[LINE] Scheduled notifications:`);
  if (dayBefore > now) {
    console.log(`  - day_before: ${new Date(dayBefore).toISOString()}`);
  }
  if (twoHoursBefore > now) {
    console.log(`  - two_hours_before: ${new Date(twoHoursBefore).toISOString()}`);
  }
  if (thirtyMinsBefore > now) {
    console.log(`  - thirty_minutes_before: ${new Date(thirtyMinsBefore).toISOString()}`);
  }
  console.log(`  - after_event: ${new Date(event.endsAt).toISOString()}`);

  console.log(`[LINE] Scheduled notifications for ticket ${ticketId}`);
}
