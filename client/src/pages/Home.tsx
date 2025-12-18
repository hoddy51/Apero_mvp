import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, MapPin, Users, Clock, Plus, Ticket, Settings } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import Header from "@/components/Header";

export default function Home() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { data: events, isLoading } = trpc.events.list.useQuery();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative py-20 px-4 bg-gradient-to-br from-primary/10 via-background to-background">
        <div className="container mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            イベントを見つけて参加しよう
          </h1>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Aperoは、イベントの予約から当日のチェックインまでをシンプルにするプラットフォームです。
          </p>
          {isAuthenticated && (user?.role === 'host' || user?.role === 'admin') && (
            <Button size="lg" asChild>
              <Link href="/host/events/new">
                <Plus className="mr-2 h-4 w-4" />
                イベントを作成
              </Link>
            </Button>
          )}
        </div>
      </section>

      {/* Events List */}
      <section className="py-12 px-4">
        <div className="container mx-auto">
          <h2 className="text-2xl font-bold mb-6">開催予定のイベント</h2>
          
          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-6 w-3/4" />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : events && events.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">現在公開中のイベントはありません</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function EventCard({ event }: { event: any }) {
  const startsAt = new Date(event.startsAt);
  const isUpcoming = startsAt > new Date();

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg line-clamp-2">{event.title}</CardTitle>
          {event.category && (
            <Badge variant="secondary">{event.category}</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center text-sm text-muted-foreground">
          <Calendar className="mr-2 h-4 w-4" />
          {format(startsAt, "M月d日(E) HH:mm", { locale: ja })}
        </div>
        {event.locationName && (
          <div className="flex items-center text-sm text-muted-foreground">
            <MapPin className="mr-2 h-4 w-4" />
            {event.locationName}
          </div>
        )}
        <div className="flex items-center text-sm text-muted-foreground">
          <Users className="mr-2 h-4 w-4" />
          定員 {event.capacity}名
        </div>
        <div className="flex gap-2 mt-2">
          <Badge variant="outline">事前決済 ¥{event.pricePrepaid.toLocaleString()}</Badge>
          <Badge variant="outline">当日決済 ¥{event.priceOnsite.toLocaleString()}</Badge>
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full" asChild>
          <Link href={`/events/${event.id}`}>
            詳細を見る
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
