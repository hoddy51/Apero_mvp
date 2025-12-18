import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { getLineUserProfile, createOrUpdateUserFromLine } from "../lineAuth";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    // Check for LIFF access token in Authorization header
    const authHeader = opts.req.headers.authorization;
    console.log('[Context] Request headers:', {
      authorization: authHeader ? `${authHeader.substring(0, 20)}...` : 'none',
      url: opts.req.url,
    });
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const liffAccessToken = authHeader.substring(7); // Remove 'Bearer ' prefix
      console.log('[Context] LIFF token detected (length:', liffAccessToken.length, '), verifying...');
      
      try {
        // Verify LIFF access token with LINE API
        const lineProfile = await getLineUserProfile(liffAccessToken);
        console.log('[Context] LIFF token verified for user:', lineProfile.lineUserId);
        
        // Create or update user in database
        user = await createOrUpdateUserFromLine(lineProfile);
        console.log('[Context] User authenticated via LIFF:', {
          id: user.id,
          openId: user.openId,
          displayName: user.displayName,
        });
      } catch (liffError) {
        console.error('[Context] LIFF token verification failed:', liffError);
        // No fallback - LIFF authentication is required
        user = null;
      }
    } else {
      // No LIFF token - authentication failed
      // Cookie-based authentication is disabled for LINE-only app
      console.log('[Context] No LIFF token, authentication failed');
      user = null;
    }
  } catch (error) {
    // Authentication is optional for public procedures.
    console.log('[Context] Authentication failed:', error instanceof Error ? error.message : String(error));
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
