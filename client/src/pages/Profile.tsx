import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { User, Mail, Phone, Save, Loader2, MessageCircle } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function Profile() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const utils = trpc.useUtils();
  
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  
  // Get LINE connection status
  const { data: lineStatus } = trpc.line.status.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  
  // Load user data into form
  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  const updateProfile = trpc.users.updateProfile.useMutation({
    onSuccess: () => {
      toast.success("プロフィールを更新しました");
      utils.auth.me.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "更新に失敗しました");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!displayName.trim()) {
      toast.error("表示名を入力してください");
      return;
    }
    
    updateProfile.mutate({
      displayName: displayName.trim(),
      email: email.trim() || null,
      phone: phone.trim() || null,
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 max-w-2xl">
          <Skeleton className="h-10 w-1/3 mb-6" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 text-center">
          <User className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h1 className="text-2xl font-bold mb-2">ログインが必要です</h1>
          <p className="text-muted-foreground mb-4">
            プロフィールを編集するにはログインしてください。
          </p>
          <Button asChild>
            <a href={getLoginUrl()}>ログイン</a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8 max-w-2xl">
        <h1 className="text-2xl font-bold mb-6">プロフィール設定</h1>

        <Card>
          <CardHeader>
            <CardTitle>基本情報</CardTitle>
            <CardDescription>
              イベント予約時に使用される情報です
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="displayName">
                  <User className="inline mr-2 h-4 w-4" />
                  表示名 <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="山田 太郎"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  イベント参加時に表示される名前です
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">
                  <Mail className="inline mr-2 h-4 w-4" />
                  メールアドレス
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                />
                <p className="text-xs text-muted-foreground">
                  予約確認メールの送信先（任意）
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">
                  <Phone className="inline mr-2 h-4 w-4" />
                  電話番号
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="090-1234-5678"
                />
                <p className="text-xs text-muted-foreground">
                  緊急連絡先（任意）
                </p>
              </div>

              <Button 
                type="submit" 
                className="w-full"
                disabled={updateProfile.isPending}
              >
                {updateProfile.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    保存中...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    保存する
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* LINE Connection */}
        <Card className={`mt-6 ${lineStatus?.linked ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className={`h-5 w-5 ${lineStatus?.linked ? 'text-green-600' : 'text-orange-600'}`} />
              LINE連携
            </CardTitle>
            <CardDescription>
              {lineStatus?.linked 
                ? 'LINE公式アカウントと連携済みです'
                : 'LINE公式アカウントを友達追加して、予約通知やリマインダーを受け取りましょう'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {lineStatus?.linked ? (
              <div className="space-y-3">
                <div className="bg-white rounded-lg p-4 border border-green-200">
                  <p className="text-sm font-medium text-green-900 mb-2">✓ 連携完了</p>
                  <p className="text-xs text-green-700">
                    以下の通知をLINEで受け取れます：
                  </p>
                  <ul className="text-xs text-green-700 mt-2 space-y-1">
                    <li>• 予約完了通知</li>
                    <li>• イベント前日リマインダー</li>
                    <li>• 当日2時間前・30分前リマインダー</li>
                    <li>• ホストからのアナウンス</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-white rounded-lg p-4 border border-orange-200">
                  <p className="text-sm font-medium text-orange-900 mb-2">連携手順：</p>
                  <ol className="text-xs text-orange-700 space-y-2">
                    <li className="flex gap-2">
                      <span className="font-bold">1.</span>
                      <span>下のボタンでLINE公式アカウントを友達追加</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold">2.</span>
                      <span>送られてくるメッセージ内の「LINE連携を完了する」ボタンをタップ</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold">3.</span>
                      <span>連携完了！</span>
                    </li>
                  </ol>
                </div>
                <div className="bg-white rounded-lg p-3 border border-gray-200">
                  <p className="text-xs font-medium text-gray-700 mb-1">受け取れる通知：</p>
                  <ul className="text-xs text-gray-600 space-y-1">
                    <li>• 予約完了通知（詳細情報）</li>
                    <li>• イベント前日リマインダー</li>
                    <li>• 当日2時間前・30分前リマインダー</li>
                    <li>• ホストからのアナウンス</li>
                  </ul>
                </div>
                <Button 
                  variant="default" 
                  className="w-full bg-green-600 hover:bg-green-700"
                  onClick={() => {
                    const lineOfficialUrl = "https://line.me/R/ti/p/@470arpgt";
                    window.open(lineOfficialUrl, "_blank");
                    toast.info("友達追加後、メッセージ内のリンクをタップしてください", {
                      duration: 5000,
                    });
                  }}
                >
                  <MessageCircle className="mr-2 h-4 w-4" />
                  LINE公式アカウントを友達追加
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Account Info */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>アカウント情報</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">アカウント作成日</span>
                <span>
                  {user?.createdAt 
                    ? new Date(user.createdAt).toLocaleDateString('ja-JP')
                    : '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">ロール</span>
                <span>
                  {user?.role === 'admin' ? '管理者' : 
                   user?.role === 'host' ? 'ホスト' : '参加者'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
