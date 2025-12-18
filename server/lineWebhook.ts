import { Request, Response } from "express";
import crypto from "crypto";
import { ENV } from "./_core/env";
import { linkLineOfficialAccount, getUserIdByLineUserId } from "./db";

/**
 * LINE Webhook署名検証
 */
function verifyLineSignature(body: string, signature: string): boolean {
  if (!ENV.lineChannelSecret) {
    console.error("[LINE Webhook] Channel secret not configured");
    return false;
  }

  const hash = crypto
    .createHmac("SHA256", ENV.lineChannelSecret)
    .update(body)
    .digest("base64");

  return hash === signature;
}

/**
 * LINE Webhookハンドラー
 */
export async function handleLineWebhook(req: Request, res: Response) {
  const signature = req.headers["x-line-signature"] as string;
  const body = JSON.stringify(req.body);

  // 署名検証
  if (!verifyLineSignature(body, signature)) {
    console.error("[LINE Webhook] Invalid signature");
    return res.status(401).json({ error: "Invalid signature" });
  }

  const events = req.body.events || [];

  for (const event of events) {
    try {
      await handleLineEvent(event);
    } catch (error) {
      console.error("[LINE Webhook] Error handling event:", error);
    }
  }

  res.status(200).json({ success: true });
}

/**
 * LINE イベント処理
 */
async function handleLineEvent(event: any) {
  const { type, source, message, replyToken } = event;

  console.log("[LINE Webhook] Event type:", type);

  switch (type) {
    case "follow":
      // 友達追加イベント
      await handleFollowEvent(source);
      break;

    case "unfollow":
      // ブロック・友達削除イベント
      await handleUnfollowEvent(source);
      break;

    case "message":
      // メッセージ受信イベント
      await handleMessageEvent(source, message, replyToken);
      break;

    default:
      console.log("[LINE Webhook] Unhandled event type:", type);
  }
}

/**
 * 友達追加イベント処理
 */
async function handleFollowEvent(source: any) {
  const lineUserId = source.userId;
  console.log("[LINE Webhook] User followed:", lineUserId);

  // ここではLINE User IDのみを記録
  // 実際のユーザーIDとの紐付けは、ユーザーがWebアプリで「LINE連携」ボタンを押した時に行う
  // そのため、一時的にlineUserIdのみを保存する仕組みが必要

  // Welcome メッセージを送信
  await sendWelcomeMessage(lineUserId);
}

/**
 * ブロック・友達削除イベント処理
 */
async function handleUnfollowEvent(source: any) {
  const lineUserId = source.userId;
  console.log("[LINE Webhook] User unfollowed:", lineUserId);

  // LINE連携を解除（オプトアウト）
  // DBのlineAccountsテーブルでisOptInを0に設定
}

/**
 * メッセージ受信イベント処理
 */
async function handleMessageEvent(source: any, message: any, replyToken: string) {
  const lineUserId = source.userId;
  const messageText = message.text;

  console.log("[LINE Webhook] Message from", lineUserId, ":", messageText);

  // ユーザーIDを取得
  const userId = await getUserIdByLineUserId(lineUserId);

  if (!userId) {
    // まだアプリと連携していない場合
    await replyMessage(replyToken, {
      type: "text",
      text: "Aperoへようこそ！\nアプリでLINE連携を行うと、予約通知やリマインダーを受け取れます。",
    });
    return;
  }

  // メッセージに応じた処理
  if (messageText === "予約一覧") {
    // 予約一覧を返す（今後実装）
    await replyMessage(replyToken, {
      type: "text",
      text: "予約一覧機能は準備中です。",
    });
  } else {
    // デフォルトレスポンス
    await replyMessage(replyToken, {
      type: "text",
      text: "ご連絡ありがとうございます。\nAperoアプリでイベントを確認できます。",
    });
  }
}

/**
 * Welcomeメッセージ送信
 */
async function sendWelcomeMessage(lineUserId: string) {
  if (!ENV.lineOfficialAccountAccessToken) {
    console.error("[LINE Webhook] Access token not configured");
    return;
  }

  // LIFF アプリのURLを使用
  const authUrl = "https://liff.line.me/2008709909-gmvb0Rkf";
  
  const message = {
    type: "flex",
    altText: "Aperoへようこそ！LINE連携を完了してください",
    contents: {
      type: "bubble",
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "text",
            text: "Aperoへようこそ！",
            weight: "bold",
            size: "xl",
            color: "#7C3AED",
          },
          {
            type: "text",
            text: "イベント予約の通知を受け取るには、LINE連携を完了してください。",
            wrap: true,
            margin: "md",
            color: "#666666",
          },
          {
            type: "separator",
            margin: "lg",
          },
          {
            type: "text",
            text: "受け取れる通知：",
            weight: "bold",
            margin: "lg",
          },
          {
            type: "text",
            text: "・予約完了通知\n・前日リマインダー\n・当日リマインダー\n・アナウンス通知",
            wrap: true,
            margin: "sm",
            color: "#666666",
            size: "sm",
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "button",
            action: {
              type: "uri",
              label: "LINE連携を完了する",
              uri: authUrl,
            },
            style: "primary",
            color: "#7C3AED",
          },
        ],
      },
    },
  };

  try {
    const response = await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ENV.lineOfficialAccountAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: lineUserId,
        messages: [message],
      }),
    });

    if (!response.ok) {
      console.error("[LINE Webhook] Failed to send welcome message:", await response.text());
    }
  } catch (error) {
    console.error("[LINE Webhook] Error sending welcome message:", error);
  }
}

/**
 * Reply メッセージ送信
 */
async function replyMessage(replyToken: string, message: any) {
  if (!ENV.lineOfficialAccountAccessToken) {
    console.error("[LINE Webhook] Access token not configured");
    return;
  }

  try {
    const response = await fetch("https://api.line.me/v2/bot/message/reply", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ENV.lineOfficialAccountAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        replyToken,
        messages: [message],
      }),
    });

    if (!response.ok) {
      console.error("[LINE Webhook] Failed to reply message:", await response.text());
    }
  } catch (error) {
    console.error("[LINE Webhook] Error replying message:", error);
  }
}
