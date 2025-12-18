import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Loader2, Info } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Link, useParams, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import Header from "@/components/Header";
import { getLoginUrl } from "@/const";

const TERMS_VERSION = "1.0";
const PRIVACY_VERSION = "1.0";

export default function ReservationForm() {
  const params = useParams<{ id: string }>();
  const eventId = parseInt(params.id || "0");
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  
  const [paymentMode, setPaymentMode] = useState<"prepaid" | "onsite">("onsite");
  const [guestName, setGuestName] = useState("");
  const [guestContact, setGuestContact] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  // Pre-fill form with user data if logged in
  useEffect(() => {
    if (user) {
      setGuestName(user.displayName || user.name || "");
      setGuestContact(user.email || "");
    }
  }, [user]);

  const { data: event, isLoading } = trpc.events.get.useQuery(
    { id: eventId },
    { enabled: eventId > 0 }
  );

  const reserveMutation = trpc.tickets.reserve.useMutation();
  const checkoutMutation = trpc.payment.createCheckout.useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!termsAccepted || !privacyAccepted) {
      toast.error("利用規約とプライバシーポリシーに同意してください");
      return;
    }

    if (!guestName.trim() || !guestContact.trim()) {
      toast.error("氏名と連絡先を入力してください");
      return;
    }

    // Guest users can only use onsite payment
    if (!isAuthenticated && paymentMode === 'prepaid') {
      toast.error("事前決済にはログインが必要です");
      return;
    }

    try {
      // Create the reservation
      const result = await reserveMutation.mutateAsync({
        eventId,
        paymentMode,
        guestName: guestName.trim(),
        guestContact: guestContact.trim(),
        termsVersion: TERMS_VERSION,
        privacyVersion: PRIVACY_VERSION,
      });

      if (paymentMode === 'prepaid' && isAuthenticated) {
        // For prepaid, redirect to Stripe checkout
        toast.info("決済ページに移動します...");
        const checkout = await checkoutMutation.mutateAsync({ ticketId: result.ticketId });
        if (checkout.checkoutUrl) {
          window.open(checkout.checkoutUrl, '_blank');
          navigate(`/reservation/complete/${result.ticketId}`);
        }
      } else {
        // For onsite payment, go directly to completion
        toast.success("予約が完了しました");
        navigate(`/reservation/complete/${result.ticketId}`);
      }
    } catch (error: any) {
      toast.error(error.message || "予約に失敗しました");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 max-w-2xl">
          <Skeleton className="h-10 w-1/2 mb-8" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h1 className="text-2xl font-bold mb-2">イベントが見つかりません</h1>
          <Button asChild>
            <Link href="/">トップに戻る</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8 max-w-2xl">
        <h1 className="text-2xl font-bold mb-2">予約フォーム</h1>
        <p className="text-muted-foreground mb-6">{event.title}</p>

        {/* Guest booking notice */}
        {!isAuthenticated && (
          <Card className="mb-6 border-blue-200 bg-blue-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-blue-500 mt-0.5" />
                <div>
                  <p className="text-sm text-blue-800">
                    ゲストとして予約できます。当日決済のみ利用可能です。
                  </p>
                  <p className="text-sm text-blue-600 mt-1">
                    <a href={getLoginUrl()} className="underline hover:no-underline">
                      ログイン
                    </a>
                    すると事前決済やチケット管理が利用できます。
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Payment Mode Selection */}
          <Card>
            <CardHeader>
              <CardTitle>お支払い方法</CardTitle>
              <CardDescription>
                {isAuthenticated ? "事前決済がお得です" : "ゲスト予約は当日決済のみ"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={paymentMode}
                onValueChange={(v) => setPaymentMode(v as "prepaid" | "onsite")}
                className="space-y-3"
              >
                <div className={`flex items-center space-x-3 p-4 border rounded-lg ${
                  isAuthenticated ? 'hover:bg-accent cursor-pointer' : 'opacity-50 cursor-not-allowed'
                }`}>
                  <RadioGroupItem value="prepaid" id="prepaid" disabled={!isAuthenticated} />
                  <Label htmlFor="prepaid" className={`flex-1 ${isAuthenticated ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">事前決済</p>
                        <p className="text-sm text-muted-foreground">
                          {isAuthenticated ? "クレジットカードでお支払い" : "ログインが必要です"}
                        </p>
                      </div>
                      <p className="text-xl font-bold text-primary">
                        ¥{event.pricePrepaid.toLocaleString()}
                      </p>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-accent cursor-pointer">
                  <RadioGroupItem value="onsite" id="onsite" />
                  <Label htmlFor="onsite" className="flex-1 cursor-pointer">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">当日決済</p>
                        <p className="text-sm text-muted-foreground">現地でお支払い</p>
                      </div>
                      <p className="text-xl font-bold">
                        ¥{event.priceOnsite.toLocaleString()}
                      </p>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Guest Info */}
          <Card>
            <CardHeader>
              <CardTitle>参加者情報</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="guestName">氏名（ニックネーム可） <span className="text-destructive">*</span></Label>
                <Input
                  id="guestName"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="山田 太郎"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="guestContact">連絡先（メールまたは電話番号） <span className="text-destructive">*</span></Label>
                <Input
                  id="guestContact"
                  value={guestContact}
                  onChange={(e) => setGuestContact(e.target.value)}
                  placeholder="example@email.com"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  予約確認やイベント情報の連絡に使用します
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Terms & Privacy */}
          <Card>
            <CardHeader>
              <CardTitle>同意事項</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start space-x-3">
                <Checkbox
                  id="terms"
                  checked={termsAccepted}
                  onCheckedChange={(checked) => setTermsAccepted(checked === true)}
                />
                <Label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer">
                  <a href="/terms" target="_blank" className="text-primary hover:underline">
                    利用規約
                  </a>
                  に同意します
                </Label>
              </div>
              <div className="flex items-start space-x-3">
                <Checkbox
                  id="privacy"
                  checked={privacyAccepted}
                  onCheckedChange={(checked) => setPrivacyAccepted(checked === true)}
                />
                <Label htmlFor="privacy" className="text-sm leading-relaxed cursor-pointer">
                  <a href="/privacy" target="_blank" className="text-primary hover:underline">
                    プライバシーポリシー
                  </a>
                  に同意します
                </Label>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex gap-4">
            <Button type="button" variant="outline" asChild className="flex-1">
              <Link href={`/events/${eventId}`}>戻る</Link>
            </Button>
            <Button 
              type="submit" 
              className="flex-1"
              disabled={reserveMutation.isPending || !termsAccepted || !privacyAccepted}
            >
              {reserveMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  処理中...
                </>
              ) : paymentMode === 'prepaid' ? (
                '決済に進む'
              ) : (
                '予約を確定'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
