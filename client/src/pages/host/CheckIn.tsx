import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, QrCode, Check, ArrowLeft, Camera, Loader2, Users } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Link, useParams } from "wouter";
import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import Header from "@/components/Header";

export default function CheckIn() {
  const params = useParams<{ id: string }>();
  const eventId = parseInt(params.id || "0");
  const { user, isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const [qrCode, setQrCode] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scannedTicket, setScannedTicket] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentAmount, setPaymentAmount] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);

  const { data: event } = trpc.events.get.useQuery(
    { id: eventId },
    { enabled: eventId > 0 }
  );

  const getTicketByQr = trpc.tickets.getByQr.useQuery(
    { qrCode },
    { enabled: qrCode.length >= 10 }
  );

  const checkInMutation = trpc.tickets.checkIn.useMutation({
    onSuccess: () => {
      toast.success("チェックイン完了！");
      setScannedTicket(null);
      setQrCode("");
      setPaymentAmount("");
      utils.events.participants.invalidate({ eventId });
    },
    onError: (error) => {
      toast.error(error.message || "チェックインに失敗しました");
    },
  });

  // Update scanned ticket when QR lookup succeeds
  useEffect(() => {
    if (getTicketByQr.data) {
      setScannedTicket(getTicketByQr.data);
      if (getTicketByQr.data.event) {
        setPaymentAmount(getTicketByQr.data.event.priceOnsite.toString());
      }
    }
  }, [getTicketByQr.data]);

  const handleManualInput = () => {
    if (qrCode.length < 10) {
      toast.error("QRコードを入力してください");
      return;
    }
    getTicketByQr.refetch();
  };

  const handleCheckIn = () => {
    if (!scannedTicket) return;

    const onsitePayment = scannedTicket.paymentMode === 'onsite' && !scannedTicket.onsitePayment
      ? { method: paymentMethod, amount: parseInt(paymentAmount) || 0 }
      : undefined;

    checkInMutation.mutate({
      ticketId: scannedTicket.id,
      onsitePayment,
    });
  };

  if (!isAuthenticated || (user?.role !== 'host' && user?.role !== 'admin')) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h1 className="text-2xl font-bold mb-2">アクセス権限がありません</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/host"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">QRチェックイン</h1>
            {event && <p className="text-muted-foreground">{event.title}</p>}
          </div>
          <Button variant="outline" asChild>
            <Link href={`/host/events/${eventId}/participants`}>
              <Users className="mr-2 h-4 w-4" />
              参加者一覧
            </Link>
          </Button>
        </div>

        {/* QR Input */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <QrCode className="mr-2 h-5 w-5" />
              QRコード入力
            </CardTitle>
            <CardDescription>
              参加者のQRコードをスキャンまたは手動入力してください
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="QRコードを入力..."
                value={qrCode}
                onChange={(e) => setQrCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleManualInput()}
              />
              <Button onClick={handleManualInput} disabled={getTicketByQr.isLoading}>
                {getTicketByQr.isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  '検索'
                )}
              </Button>
            </div>

            {/* Camera placeholder - in production, use a QR scanner library */}
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <Camera className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">
                カメラでQRコードをスキャン（開発中）
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                現在は手動入力をご利用ください
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Scanned Ticket Info */}
        {scannedTicket && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>チケット情報</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">参加者名</p>
                  <p className="font-medium">{scannedTicket.guestName || scannedTicket.userName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">支払方法</p>
                  <Badge variant={scannedTicket.paymentMode === 'prepaid' ? 'default' : 'secondary'}>
                    {scannedTicket.paymentMode === 'prepaid' ? '事前決済' : '当日決済'}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">ステータス</p>
                  <Badge variant={scannedTicket.status === 'attended' ? 'default' : 'outline'}>
                    {scannedTicket.status === 'paid' ? '支払済み' :
                     scannedTicket.status === 'reserved' ? '予約済み' :
                     scannedTicket.status === 'attended' ? '出席済み' : scannedTicket.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">イベント</p>
                  <p className="font-medium">{scannedTicket.event?.title}</p>
                </div>
              </div>

              {/* Already checked in */}
              {scannedTicket.status === 'attended' && (
                <div className="p-4 bg-blue-50 rounded-lg text-center">
                  <Check className="mx-auto h-8 w-8 text-blue-500 mb-2" />
                  <p className="font-medium text-blue-700">既にチェックイン済みです</p>
                </div>
              )}

              {/* Onsite payment form */}
              {scannedTicket.paymentMode === 'onsite' && 
               scannedTicket.status !== 'attended' && 
               !scannedTicket.onsitePayment && (
                <div className="border-t pt-4 space-y-4">
                  <h4 className="font-medium">当日決済の入金記録</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>支払方法</Label>
                      <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cash">現金</SelectItem>
                          <SelectItem value="paypay">PayPay</SelectItem>
                          <SelectItem value="credit">クレジット</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>金額 (円)</Label>
                      <Input
                        type="number"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Check-in button */}
              {scannedTicket.status !== 'attended' && (
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleCheckIn}
                  disabled={checkInMutation.isPending}
                >
                  {checkInMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      処理中...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      {scannedTicket.paymentMode === 'onsite' && !scannedTicket.onsitePayment
                        ? '入金記録 & チェックイン'
                        : 'チェックイン'}
                    </>
                  )}
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Error state */}
        {getTicketByQr.error && (
          <Card className="border-destructive">
            <CardContent className="pt-6 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-destructive mb-2" />
              <p className="text-destructive">チケットが見つかりません</p>
              <p className="text-sm text-muted-foreground">QRコードを確認してください</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
