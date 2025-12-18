import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import { getLoginUrl } from "./const";
import "./index.css";
import { initLineOrMock } from "./lib/line";

const queryClient = new QueryClient();

const redirectToLoginIfUnauthorized = (error: unknown) => {
  // Disabled for LIFF app - authentication is handled by LIFF SDK
  // if (!(error instanceof TRPCClientError)) return;
  // if (typeof window === "undefined") return;

  // const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  // if (!isUnauthorized) return;

  // window.location.href = getLoginUrl();
  console.log('[Auth] Unauthorized error detected, but redirect disabled for LIFF app:', error);
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Mutation Error]", error);
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch(input, init) {
        const liffAccessToken = localStorage.getItem('liff_access_token');
        const headers: Record<string, string> = {};
        
        // Copy existing headers
        if (init?.headers) {
          if (init.headers instanceof Headers) {
            init.headers.forEach((value, key) => {
              headers[key] = value;
            });
          } else if (Array.isArray(init.headers)) {
            init.headers.forEach(([key, value]) => {
              headers[key] = value;
            });
          } else {
            Object.assign(headers, init.headers);
          }
        }
        
        // Add Authorization header if LIFF token exists
        if (liffAccessToken) {
          headers['Authorization'] = `Bearer ${liffAccessToken}`;
          console.log('[tRPC] Adding Authorization header (token length:', liffAccessToken.length, ')');
        } else {
          console.log('[tRPC] No LIFF token found in LocalStorage');
        }
        
        console.log('[tRPC] Request to:', input, 'with headers:', Object.keys(headers));
        
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
          headers,
        });
      },
    }),
  ],
});

async function bootstrap() {
  // LIFF が無いローカル環境ではモックを使う
  try {
    const profile = await initLineOrMock();
    // 一部のコードが localStorage のトークンやユーザー情報を期待するため簡易にセット
    try {
      // 簡易トークン（サーバ認証は通らないが、フロントの分岐回避用）
      if ((import.meta as any).env?.VITE_DISABLE_LINE === "true") {
        localStorage.setItem('liff_access_token', 'mock_liff_access_token');
      }
      // フロントが参照する可能性のあるランタイムユーザー情報
      localStorage.setItem('manus-runtime-user-info', JSON.stringify(profile));
    } catch (e) {
      console.warn('[bootstrap] localStorage write failed:', e);
    }
  } catch (err) {
    console.warn('[bootstrap] initLineOrMock error, continuing without mock:', err);
  }

  createRoot(document.getElementById("root")!).render(
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </trpc.Provider>
  );
}

bootstrap().catch(console.error);
