import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Calendar, Users, QrCode, Edit, Eye, AlertCircle } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import Header from "@/components/Header";

export default function HostDashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { data: events, isLoading } = trpc.events.myEvents.useQuery(
    undefined,
    { enabled: isAuthenticated && (user?.role === 'host' || user?.role === 'admin') }
  );

  const upgradeToHostMutation = trpc.auth.upgradeToHost.useMutation({
    onSuccess: () => {
      window.location.reload();
    },
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8">
          <Skeleton className="h-10 w-1/3 mb-6" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-48" />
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
          <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h1 className="text-2xl font-bold mb-2">ログインが必要です</h1>
          <Button asChild>
            <a href={getLoginUrl()}>ログイン</a>
          </Button>
        </div>
      </div>
    );
  }

  // Check if user needs to upgrade to host
  if (user?.role !== 'host' && user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 text-center max-w-md mx-auto">
          <Calendar className="mx-auto h-12 w-12 text-primary mb-4" />
          <h1 className="text-2xl font-bold mb-2">ホストになりましょう</h1>
          <p className="text-muted-foreground mb-6">
            イベントを作成・管理するにはホストアカウントが必要です。
          </p>
          <Button 
            onClick={() => upgradeToHostMutation.mutate()}
            disabled={upgradeToHostMutation.isPending}
          >
            ホストになる
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">ホストダッシュボード</h1>
          <Button asChild>
            <Link href="/host/events/new">
              <Plus className="mr-2 h-4 w-4" />
              イベント作成
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : events && events.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">まだイベントがありません</p>
              <Button asChild>
                <Link href="/host/events/new">
                  <Plus className="mr-2 h-4 w-4" />
                  最初のイベントを作成
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function EventCard({ event }: { event: any }) {
  const startsAt = new Date(event.startsAt);
  const isUpcoming = startsAt > new Date();

  const getStatusBadge = () => {
    switch (event.status) {
      case 'published':
        return <Badge className="bg-green-500">公開中</Badge>;
      case 'draft':
        return <Badge variant="secondary">下書き</Badge>;
      case 'canceled':
        return <Badge variant="destructive">キャンセル</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg line-clamp-2">{event.title}</CardTitle>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm text-muted-foreground mb-4">
          <div className="flex items-center">
            <Calendar className="mr-2 h-4 w-4" />
            {format(startsAt, "M月d日(E) HH:mm", { locale: ja })}
          </div>
          <div className="flex items-center">
            <Users className="mr-2 h-4 w-4" />
            定員 {event.capacity}名
          </div>
        </div>

        <div className="flex gap-2">
          <Button size="sm" variant="outline" asChild className="flex-1">
            <Link href={`/host/events/${event.id}/edit`}>
              <Edit className="mr-1 h-3 w-3" />
              編集
            </Link>
          </Button>
          <Button size="sm" variant="outline" asChild className="flex-1">
            <Link href={`/host/events/${event.id}/participants`}>
              <Users className="mr-1 h-3 w-3" />
              参加者
            </Link>
          </Button>
          {isUpcoming && event.status === 'published' && (
            <Button size="sm" asChild className="flex-1">
              <Link href={`/host/events/${event.id}/checkin`}>
                <QrCode className="mr-1 h-3 w-3" />
                受付
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
