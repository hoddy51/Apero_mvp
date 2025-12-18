import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function LineAuth() {
  const [, setLocation] = useLocation();
  const { data: user } = trpc.auth.me.useQuery();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  const lineUserId = new URLSearchParams(window.location.search).get("lineUserId");

  const [hasAttemptedAuth, setHasAttemptedAuth] = useState(false);

  const completeAuthMutation = trpc.line.completeAuth.useMutation({
    onSuccess: () => {
      setStatus("success");
    },
    onError: (error) => {
      setStatus("error");
      setErrorMessage(error.message);
    },
  });

  useEffect(() => {
    if (!lineUserId) {
      setStatus("error");
      setErrorMessage("LINE User IDが見つかりません");
      return;
    }

    // ログイン状態が確定するまで待つ
    if (user === undefined) {
      return;
    }

    if (!user) {
      // ログインしていない場合は、ログインページにリダイレクト
      const loginUrl = `https://manus.im/app-auth?appId=${import.meta.env.VITE_APP_ID}&redirectUri=${encodeURIComponent(window.location.href)}&type=signIn`;
      window.location.href = loginUrl;
      return;
    }

    // ログイン済みで、まだ認証を試みていない場合のLINE連携を実行
    if (!hasAttemptedAuth && !completeAuthMutation.isPending) {
      setHasAttemptedAuth(true);
      completeAuthMutation.mutate({ lineUserId });
    }
  }, [lineUserId, user, hasAttemptedAuth, completeAuthMutation.isPending]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            {status === "loading" && <Loader2 className="h-16 w-16 text-violet-600 animate-spin" />}
            {status === "success" && <CheckCircle2 className="h-16 w-16 text-green-600" />}
            {status === "error" && <XCircle className="h-16 w-16 text-red-600" />}
          </div>
          <CardTitle className="text-2xl">
            {status === "loading" && "LINE連携中..."}
            {status === "success" && "LINE連携完了！"}
            {status === "error" && "エラーが発生しました"}
          </CardTitle>
          <CardDescription>
            {status === "loading" && "しばらくお待ちください"}
            {status === "success" && "イベント予約の通知をLINEで受け取れるようになりました"}
            {status === "error" && errorMessage}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === "success" && (
            <div className="bg-violet-50 border border-violet-200 rounded-lg p-4">
              <p className="text-sm text-violet-900 font-medium mb-2">受け取れる通知：</p>
              <ul className="text-sm text-violet-700 space-y-1">
                <li>✓ 予約完了通知</li>
                <li>✓ 前日リマインダー</li>
                <li>✓ 当日リマインダー（2時間前・30分前）</li>
                <li>✓ アナウンス通知</li>
              </ul>
            </div>
          )}
          <div className="flex gap-2">
            {status === "success" && (
              <>
                <Button
                  onClick={() => setLocation("/")}
                  className="flex-1 bg-violet-600 hover:bg-violet-700"
                >
                  ホームへ
                </Button>
                <Button
                  onClick={() => setLocation("/profile")}
                  variant="outline"
                  className="flex-1"
                >
                  プロフィール
                </Button>
              </>
            )}
            {status === "error" && (
              <Button
                onClick={() => setLocation("/")}
                variant="outline"
                className="w-full"
              >
                ホームへ戻る
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
