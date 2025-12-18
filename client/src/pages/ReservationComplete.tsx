import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, Calendar, MapPin, MessageCircle, AlertCircle, Ticket } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Link, useParams } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import Header from "@/components/Header";

export default function ReservationComplete() {
  const params = useParams<{ ticketId: string }>();
  const ticketId = parseInt(params.ticketId || "0");
  const { user } = useAuth();
  
  const { data: ticket, isLoading, error } = trpc.tickets.get.useQuery(
    { id: ticketId },
    { enabled: ticketId > 0 }
  );

  const handleLineConnect = () => {
    if (!user) {
      toast.error("LINE連携にはログインが必要です");
      return;
    }
    // LINE公式アカウントのURL（@470arpgt）
    const lineOfficialUrl = "https://line.me/R/ti/p/@470arpgt";
    window.open(lineOfficialUrl, "_blank");
    toast.success("LINE公式アカウントを友達追加してください");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 max-w-2xl">
          <Skeleton className="h-10 w-1/2 mx-auto mb-8" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h1 className="text-2xl font-bold mb-2">チケットが見つかりません</h1>
          <Button asChild>
            <Link href="/">トップに戻る</Link>
          </Button>
        </div>
      </div>
    );
  }

  const event = ticket.event;
  const startsAt = event ? new Date(event.startsAt) : null;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8 max-w-2xl">
        {/* Success Message */}
        <div className="text-center mb-8">
          <CheckCircle className="mx-auto h-16 w-16 text-green-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">予約が完了しました</h1>
          <p className="text-muted-foreground">
            ご予約ありがとうございます
          </p>
        </div>

        {/* Ticket Card */}
        <Card className="mb-6">
          <CardHeader className="text-center border-b">
            <CardTitle className="text-xl">{event?.title}</CardTitle>
            <div className="flex justify-center gap-2 mt-2">
              <Badge variant={ticket.paymentMode === 'prepaid' ? 'default' : 'secondary'}>
                {ticket.paymentMode === 'prepaid' ? '事前決済済み' : '当日決済'}
              </Badge>
              <Badge variant="outline">
                {ticket.status === 'paid' ? '支払い済み' : 
                 ticket.status === 'reserved' ? '予約済み' : ticket.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {/* Event Details */}
            {event && startsAt && (
              <div className="space-y-3">
                <div className="flex items-center text-sm">
                  <Calendar className="mr-3 h-4 w-4 text-muted-foreground" />
                  <span>{format(startsAt, "yyyy年M月d日(E) HH:mm", { locale: ja })}</span>
                </div>
                {event.locationName && (
                  <div className="flex items-center text-sm">
                    <MapPin className="mr-3 h-4 w-4 text-muted-foreground" />
                    <span>{event.locationName}</span>
                  </div>
                )}
              </div>
            )}

            {/* Guest Info */}
            <div className="mt-4 p-3 bg-muted rounded-lg">
              <p className="text-sm">
                <span className="text-muted-foreground">参加者名:</span> {ticket.guestName}
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">連絡先:</span> {ticket.guestContact}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* LINE Connection */}
        <Card className="mb-6 border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-green-500 rounded-lg">
                <MessageCircle className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold mb-1">LINE連携で通知を受け取る</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  イベント前日や当日のリマインダーをLINEで受け取れます
                </p>
                <Button variant="outline" className="bg-white" onClick={handleLineConnect}>
                  <MessageCircle className="mr-2 h-4 w-4" />
                  LINEで連携する
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-4">
          <Button variant="outline" className="flex-1" asChild>
            <Link href="/my-tickets">
              <Ticket className="mr-2 h-4 w-4" />
              マイチケット
            </Link>
          </Button>
          <Button className="flex-1" asChild>
            <Link href="/">
              他のイベントを見る
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
