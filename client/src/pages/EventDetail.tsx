import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Calendar, MapPin, Users, Clock, ExternalLink, AlertCircle } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Link, useParams } from "wouter";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import Header from "@/components/Header";

export default function EventDetail() {
  const params = useParams<{ id: string }>();
  const eventId = parseInt(params.id || "0");
  const { isAuthenticated } = useAuth();
  
  const { data: event, isLoading, error } = trpc.events.get.useQuery(
    { id: eventId },
    { enabled: eventId > 0 }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8">
          <Skeleton className="h-10 w-2/3 mb-4" />
          <Skeleton className="h-6 w-1/3 mb-8" />
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h1 className="text-2xl font-bold mb-2">イベントが見つかりません</h1>
          <p className="text-muted-foreground mb-4">
            このイベントは存在しないか、削除された可能性があります。
          </p>
          <Button asChild>
            <Link href="/">トップに戻る</Link>
          </Button>
        </div>
      </div>
    );
  }

  const startsAt = new Date(event.startsAt);
  const endsAt = new Date(event.endsAt);
  const remainingSpots = event.capacity - (event.currentTickets || 0);
  const isSoldOut = remainingSpots <= 0;
  const isUpcoming = startsAt > new Date();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8">
        {/* Event Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            {event.category && <Badge variant="secondary">{event.category}</Badge>}
            {event.visibility === 'unlisted' && <Badge variant="outline">限定公開</Badge>}
          </div>
          <h1 className="text-3xl font-bold mb-4">{event.title}</h1>
          
          <div className="flex flex-wrap gap-4 text-muted-foreground">
            <div className="flex items-center">
              <Calendar className="mr-2 h-5 w-5" />
              {format(startsAt, "yyyy年M月d日(E)", { locale: ja })}
            </div>
            <div className="flex items-center">
              <Clock className="mr-2 h-5 w-5" />
              {format(startsAt, "HH:mm")} - {format(endsAt, "HH:mm")}
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Main Content */}
          <div className="md:col-span-2 space-y-6">
            {/* Description */}
            {event.description && (
              <Card>
                <CardHeader>
                  <CardTitle>イベント詳細</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap">{event.description}</p>
                </CardContent>
              </Card>
            )}

            {/* Location */}
            <Card>
              <CardHeader>
                <CardTitle>開催場所</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start">
                  <MapPin className="mr-2 h-5 w-5 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{event.locationName || "未定"}</p>
                    {event.locationUrl && (
                      <a 
                        href={event.locationUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline flex items-center mt-1"
                      >
                        地図を見る <ExternalLink className="ml-1 h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Rules */}
            {event.rulesText && (
              <Card>
                <CardHeader>
                  <CardTitle>参加ルール</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap text-sm">{event.rulesText}</p>
                </CardContent>
              </Card>
            )}

            {/* Cancel Policy */}
            {event.cancelPolicyText && (
              <Card>
                <CardHeader>
                  <CardTitle>キャンセルポリシー</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap text-sm">{event.cancelPolicyText}</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar - Booking Card */}
          <div>
            <Card className="sticky top-20">
              <CardHeader>
                <CardTitle>予約</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Capacity */}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    <Users className="inline mr-2 h-4 w-4" />
                    残り席数
                  </span>
                  <span className={`font-bold ${isSoldOut ? 'text-destructive' : 'text-primary'}`}>
                    {isSoldOut ? '満席' : `${remainingSpots}/${event.capacity}席`}
                  </span>
                </div>

                <Separator />

                {/* Pricing */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">事前決済</p>
                      <p className="text-xs text-muted-foreground">お得な価格</p>
                    </div>
                    <p className="text-xl font-bold text-primary">
                      ¥{event.pricePrepaid.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">当日決済</p>
                      <p className="text-xs text-muted-foreground">現地でお支払い</p>
                    </div>
                    <p className="text-xl font-bold">
                      ¥{event.priceOnsite.toLocaleString()}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* CTA */}
                {isUpcoming && !isSoldOut ? (
                  isAuthenticated ? (
                    <Button className="w-full" size="lg" asChild>
                      <Link href={`/events/${event.id}/reserve`}>
                        予約する
                      </Link>
                    </Button>
                  ) : (
                    <Button className="w-full" size="lg" asChild>
                      <a href={getLoginUrl()}>ログインして予約</a>
                    </Button>
                  )
                ) : (
                  <Button className="w-full" size="lg" disabled>
                    {isSoldOut ? '満席です' : '受付終了'}
                  </Button>
                )}

                {/* Payment Methods */}
                {event.onsitePaymentMethods && (
                  <p className="text-xs text-muted-foreground text-center">
                    当日決済: {JSON.parse(event.onsitePaymentMethods || '["現金"]').join(', ')}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Additional Links */}
            <div className="space-y-2">
              <Button variant="outline" className="w-full" asChild>
                <Link href={`/events/${event.id}/participants`}>
                  参加者一覧
                </Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href={`/events/${event.id}/announcements`}>
                  アナウンス掲示板
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
