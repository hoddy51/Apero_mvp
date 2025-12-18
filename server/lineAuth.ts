import { ENV } from "./_core/env";
import * as db from "./db";
import axios from "axios";

const LINE_OAUTH_URL = "https://api.line.me/oauth2/v2.1/token";
const LINE_PROFILE_URL = "https://api.line.me/v2/profile";

/**
 * Exchange LINE authorization code for access token
 */
export async function exchangeLineAuthCode(code: string, redirectUri: string) {
  try {
    const response = await axios.post(LINE_OAUTH_URL, {
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: ENV.lineLoginChannelId,
      client_secret: ENV.lineLoginChannelSecret,
    });

    return {
      accessToken: response.data.access_token,
      idToken: response.data.id_token,
      refreshToken: response.data.refresh_token,
    };
  } catch (error) {
    console.error("[LINE Auth] Failed to exchange code:", error);
    throw new Error("Failed to authenticate with LINE");
  }
}

/**
 * Get LINE user profile using access token
 */
export async function getLineUserProfile(accessToken: string) {
  try {
    const response = await axios.get(LINE_PROFILE_URL, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response || !response.data) {
      throw new Error("Invalid response from LINE API");
    }

    return {
      lineUserId: response.data.userId,
      displayName: response.data.displayName,
      pictureUrl: response.data.pictureUrl,
    };
  } catch (error) {
    console.error("[LINE Auth] Failed to get profile:", error);
    throw new Error("Failed to get LINE profile");
  }
}

/**
 * Create or update user from LINE profile and link LINE account
 */
export async function createOrUpdateUserFromLine(lineProfile: {
  lineUserId: string;
  displayName: string;
  pictureUrl?: string;
}) {
  // Check if LINE account already linked
  const existingLineAccount = await db.getLineAccountByLineUserId(lineProfile.lineUserId);

  if (existingLineAccount) {
    // Update last signed in
    const user = await db.getUserById(existingLineAccount.userId);
    if (user) {
      await db.upsertUser({
        openId: user.openId,
        lastSignedIn: new Date(),
      });
      return user;
    }
  }

  // Create new user with LINE as login method
  const openId = `line_${lineProfile.lineUserId}`;
  await db.upsertUser({
    openId,
    displayName: lineProfile.displayName,
    loginMethod: "line",
    lastSignedIn: new Date(),
  });

  const newUser = await db.getUserByOpenId(openId);
  if (!newUser) {
    throw new Error("Failed to create user");
  }

  // Link LINE account
  await db.createLineAccount({
    userId: newUser.id,
    lineUserId: lineProfile.lineUserId,
    isOptIn: 1,
  });

  return newUser;
}

/**
 * Send LINE notification to user
 * Note: This requires a valid Channel Access Token from LINE Messaging API
 */
export async function sendLineNotification(
  lineUserId: string,
  message: string,
  accessToken: string
) {
  try {
    const response = await axios.post(
      "https://api.line.me/v2/bot/message/push",
      {
        to: lineUserId,
        messages: [
          {
            type: "text",
            text: message,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.status === 200;
  } catch (error) {
    console.error("[LINE Notify] Failed to send notification:", error);
    return false;
  }
}
