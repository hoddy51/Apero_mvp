import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, MapPin, Ticket } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import Header from "@/components/Header";

export default function MyTickets() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { data: tickets, isLoading } = trpc.tickets.myTickets.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8">
          <Skeleton className="h-10 w-1/3 mb-6" />
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 text-center">
          <Ticket className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h1 className="text-2xl font-bold mb-2">ログインが必要です</h1>
          <p className="text-muted-foreground mb-4">
            チケットを確認するにはログインしてください。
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
      
      <div className="container py-8">
        <h1 className="text-2xl font-bold mb-6">マイチケット</h1>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        ) : tickets && tickets.length > 0 ? (
          <div className="space-y-4">
            {tickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Ticket className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">チケットがありません</p>
            <Button asChild>
              <Link href="/">イベントを探す</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function TicketCard({ ticket }: { ticket: any }) {
  const event = ticket.event;
  const startsAt = event ? new Date(event.startsAt) : null;
  const isUpcoming = startsAt && startsAt > new Date();
  const isCanceled = ticket.status === 'canceled' || ticket.status === 'refunded';

  const getStatusBadge = () => {
    switch (ticket.status) {
      case 'paid':
        return <Badge className="bg-green-500">支払い済み</Badge>;
      case 'reserved':
        return <Badge variant="secondary">予約済み</Badge>;
      case 'attended':
        return <Badge className="bg-blue-500">参加済み</Badge>;
      case 'canceled':
        return <Badge variant="destructive">キャンセル</Badge>;
      case 'refunded':
        return <Badge variant="destructive">返金済み</Badge>;
      case 'no_show':
        return <Badge variant="outline">不参加</Badge>;
      default:
        return <Badge variant="outline">{ticket.status}</Badge>;
    }
  };

  return (
    <Card className={isCanceled ? 'opacity-60' : ''}>
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Ticket Icon */}
          <div className="flex-shrink-0 flex items-center justify-center">
            <div className="w-16 h-16 bg-primary/10 rounded-lg flex items-center justify-center">
              <Ticket className="h-8 w-8 text-primary" />
            </div>
          </div>

          {/* Ticket Info */}
          <div className="flex-1">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-semibold text-lg">{event?.title || 'イベント'}</h3>
              {getStatusBadge()}
            </div>

            {event && startsAt && (
              <div className="space-y-1 text-sm text-muted-foreground mb-3">
                <div className="flex items-center">
                  <Calendar className="mr-2 h-4 w-4" />
                  {format(startsAt, "M月d日(E) HH:mm", { locale: ja })}
                </div>
                {event.locationName && (
                  <div className="flex items-center">
                    <MapPin className="mr-2 h-4 w-4" />
                    {event.locationName}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {ticket.paymentMode === 'prepaid' ? '事前決済' : '当日決済'}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {ticket.guestName}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 justify-center">
            {!isCanceled && isUpcoming && (
              <Button size="sm" asChild>
                <Link href={`/reservation/complete/${ticket.id}`}>
                  詳細を見る
                </Link>
              </Button>
            )}
            {event && !isUpcoming && (
              <Button size="sm" variant="outline" asChild>
                <Link href={`/events/${event.id}`}>
                  イベント詳細
                </Link>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
