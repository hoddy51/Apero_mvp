import { ENV } from "./_core/env";
import axios from "axios";

/**
 * LINE公式アカウント経由でユーザーを認証
 * LINE公式アカウントの友達追加時にユーザーIDをリンク
 */
export async function linkLineOfficialAccount(
  userId: number,
  lineUserId: string
): Promise<void> {
  // LINE公式アカウントにユーザーIDを記録
  // Rich Menu や Flex Message でユーザーを識別可能にする
  try {
    // ここではユーザーIDとLINE User IDの関連付けをDBに保存
    // 実装は db.ts の linkLineAccount 関数で行う
    console.log(`[LINE Official] Linked user ${userId} with LINE user ${lineUserId}`);
  } catch (error) {
    console.error("[LINE Official] Failed to link account:", error);
    throw error;
  }
}

/**
 * LINE公式アカウント経由でメッセージを送信
 */
export async function sendLineOfficialMessage(
  lineUserId: string,
  message: {
    type: "text" | "flex";
    text?: string;
    altText?: string;
    contents?: any;
  }
): Promise<void> {
  if (!ENV.lineOfficialAccountAccessToken) {
    throw new Error("LINE Official Account Access Token is not configured");
  }

  try {
    const response = await axios.post(
      "https://api.line.me/v2/bot/message/push",
      {
        to: lineUserId,
        messages: [message],
      },
      {
        headers: {
          Authorization: `Bearer ${ENV.lineOfficialAccountAccessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("[LINE Official] Message sent successfully:", response.status);
  } catch (error) {
    console.error("[LINE Official] Failed to send message:", error);
    throw error;
  }
}

/**
 * 予約完了通知をLINE公式アカウント経由で送信
 */
export async function notifyReservationComplete(
  lineUserId: string,
  eventTitle: string,
  ticketId: number,
  eventDate: Date,
  locationName?: string,
  paymentMode?: string,
  amount?: number
): Promise<void> {
  const message = {
    type: "flex" as const,
    altText: `${eventTitle}の予約が完了しました`,
    contents: {
      type: "bubble",
      header: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: "予約完了",
            weight: "bold",
            size: "xl",
            color: "#ffffff",
          },
        ],
        backgroundColor: "#7C3AED",
        paddingAll: "20px",
      },
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: eventTitle,
            weight: "bold",
            size: "lg",
            wrap: true,
          },
          {
            type: "separator",
            margin: "lg",
          },
          {
            type: "box",
            layout: "vertical",
            margin: "lg",
            spacing: "sm",
            contents: [
              {
                type: "box",
                layout: "baseline",
                contents: [
                  {
                    type: "text",
                    text: "📅",
                    size: "sm",
                    flex: 0,
                  },
                  {
                    type: "text",
                    text: "日時",
                    color: "#aaaaaa",
                    size: "sm",
                    flex: 2,
                    margin: "sm",
                  },
                  {
                    type: "text",
                    text: eventDate.toLocaleString("ja-JP", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                    wrap: true,
                    color: "#666666",
                    size: "sm",
                    flex: 5,
                  },
                ],
              },
              ...(locationName ? [{
                type: "box" as const,
                layout: "baseline" as const,
                margin: "md" as const,
                contents: [
                  {
                    type: "text" as const,
                    text: "📍",
                    size: "sm" as const,
                    flex: 0,
                  },
                  {
                    type: "text" as const,
                    text: "場所",
                    color: "#aaaaaa",
                    size: "sm" as const,
                    flex: 2,
                    margin: "sm" as const,
                  },
                  {
                    type: "text" as const,
                    text: locationName,
                    wrap: true,
                    color: "#666666",
                    size: "sm" as const,
                    flex: 5,
                  },
                ],
              }] : []),
              {
                type: "box",
                layout: "baseline",
                margin: "md",
                contents: [
                  {
                    type: "text",
                    text: "🎫",
                    size: "sm",
                    flex: 0,
                  },
                  {
                    type: "text",
                    text: "チケットID",
                    color: "#aaaaaa",
                    size: "sm",
                    flex: 2,
                    margin: "sm",
                  },
                  {
                    type: "text",
                    text: `#${ticketId}`,
                    wrap: true,
                    color: "#666666",
                    size: "sm",
                    flex: 5,
                  },
                ],
              },
              ...(paymentMode ? [{
                type: "box" as const,
                layout: "baseline" as const,
                margin: "md" as const,
                contents: [
                  {
                    type: "text" as const,
                    text: "💳",
                    size: "sm" as const,
                    flex: 0,
                  },
                  {
                    type: "text" as const,
                    text: "支払方法",
                    color: "#aaaaaa",
                    size: "sm" as const,
                    flex: 2,
                    margin: "sm" as const,
                  },
                  {
                    type: "text" as const,
                    text: paymentMode === "prepaid" ? "事前決済" : "当日決済",
                    wrap: true,
                    color: "#666666",
                    size: "sm" as const,
                    flex: 5,
                  },
                ],
              }] : []),
              ...(amount ? [{
                type: "box" as const,
                layout: "baseline" as const,
                margin: "md" as const,
                contents: [
                  {
                    type: "text" as const,
                    text: "💰",
                    size: "sm" as const,
                    flex: 0,
                  },
                  {
                    type: "text" as const,
                    text: "金額",
                    color: "#aaaaaa",
                    size: "sm" as const,
                    flex: 2,
                    margin: "sm" as const,
                  },
                  {
                    type: "text" as const,
                    text: `¥${amount.toLocaleString()}`,
                    wrap: true,
                    color: "#666666",
                    size: "sm" as const,
                    flex: 5,
                  },
                ],
              }] : []),
            ],
          },
        ],
        paddingAll: "20px",
      },
      footer: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: "当日お会いできるのを楽しみにしています！",
            size: "xs",
            color: "#aaaaaa",
            wrap: true,
          },
        ],
        paddingAll: "12px",
      },
    },
  };

  await sendLineOfficialMessage(lineUserId, message);
}

/**
 * アナウンス通知をLINE公式アカウント経由で送信
 */
export async function notifyAnnouncement(
  lineUserId: string,
  eventTitle: string,
  announcementTitle: string,
  announcementContent: string
): Promise<void> {
  const message = {
    type: "flex" as const,
    altText: `${eventTitle}からのアナウンス: ${announcementTitle}`,
    contents: {
      type: "bubble",
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: announcementTitle,
            weight: "bold",
            size: "lg",
            color: "#1DB446",
          },
          {
            type: "text",
            text: eventTitle,
            size: "xs",
            color: "#aaaaaa",
            margin: "md",
          },
          {
            type: "text",
            text: announcementContent,
            wrap: true,
            color: "#666666",
            size: "sm",
            margin: "lg",
          },
        ],
      },
    },
  };

  await sendLineOfficialMessage(lineUserId, message);
}

/**
 * イベント前日通知をLINE公式アカウント経由で送信
 */
export async function notifyEventReminder(
  lineUserId: string,
  eventTitle: string,
  eventDate: Date,
  locationName: string,
  reminderType: string = "明日"
): Promise<void> {
  const message = {
    type: "flex" as const,
    altText: `${eventTitle}は明日開催です`,
    contents: {
      type: "bubble",
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: `${reminderType}のイベント`,
            weight: "bold",
            size: "xl",
            color: "#1DB446",
          },
          {
            type: "box",
            layout: "vertical",
            margin: "lg",
            spacing: "sm",
            contents: [
              {
                type: "text",
                text: eventTitle,
                weight: "bold",
                size: "lg",
              },
              {
                type: "box",
                layout: "baseline",
                margin: "md",
                contents: [
                  {
                    type: "text",
                    text: "時間",
                    color: "#aaaaaa",
                    size: "sm",
                    flex: 1,
                  },
                  {
                    type: "text",
                    text: eventDate.toLocaleString("ja-JP"),
                    wrap: true,
                    color: "#666666",
                    size: "sm",
                    flex: 5,
                  },
                ],
              },
              {
                type: "box",
                layout: "baseline",
                margin: "md",
                contents: [
                  {
                    type: "text",
                    text: "場所",
                    color: "#aaaaaa",
                    size: "sm",
                    flex: 1,
                  },
                  {
                    type: "text",
                    text: locationName,
                    wrap: true,
                    color: "#666666",
                    size: "sm",
                    flex: 5,
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  };

  await sendLineOfficialMessage(lineUserId, message);
}
