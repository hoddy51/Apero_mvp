import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function LineLogin() {
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { mutate: lineCallback } = trpc.auth.lineCallback.useMutation({
    onSuccess: () => {
      toast.success("LINEでログインしました");
      navigate("/");
    },
    onError: (error) => {
      setError(error.message || "LINEログインに失敗しました");
      toast.error("LINEログインに失敗しました");
    },
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");

    if (!code) {
      setError("認可コードが見つかりません");
      setIsLoading(false);
      return;
    }

    // Use production URL for LINE Login callback
    const redirectUri = 'https://aperomvp-5z2qsgrk.manus.space/line-login';

    // Call LINE callback API
    lineCallback({
      code,
      redirectUri,
    });
  }, [lineCallback]);

  if (isLoading && !error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="animate-spin w-8 h-8 mx-auto mb-4" />
          <p className="text-gray-600">LINEでログイン中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <Card className="max-w-md mx-auto p-6">
          <h1 className="text-2xl font-bold mb-4 text-red-600">ログインエラー</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Button onClick={() => navigate("/")} className="w-full">
            ホームに戻る
          </Button>
        </Card>
      </div>
    );
  }

  return null;
}
