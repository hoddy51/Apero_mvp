import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircle, Users, MessageCircle, Check, X, ArrowLeft, QrCode } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Link, useParams } from "wouter";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import Header from "@/components/Header";

export default function Participants() {
  const params = useParams<{ id: string }>();
  const eventId = parseInt(params.id || "0");
  const { user, isAuthenticated } = useAuth();

  const { data: event } = trpc.events.get.useQuery(
    { id: eventId },
    { enabled: eventId > 0 }
  );

  const { data: participants, isLoading } = trpc.events.participants.useQuery(
    { eventId },
    { enabled: eventId > 0 && isAuthenticated && (user?.role === 'host' || user?.role === 'admin') }
  );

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

  // Calculate stats
  const stats = participants ? {
    total: participants.length,
    prepaid: participants.filter(p => p.paymentMode === 'prepaid').length,
    onsite: participants.filter(p => p.paymentMode === 'onsite').length,
    attended: participants.filter(p => p.status === 'attended').length,
    canceled: participants.filter(p => p.status === 'canceled' || p.status === 'refunded').length,
    lineLinked: participants.filter(p => p.lineLinked).length,
  } : null;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid': return <Badge className="bg-green-500">支払済</Badge>;
      case 'reserved': return <Badge variant="secondary">予約</Badge>;
      case 'attended': return <Badge className="bg-blue-500">出席</Badge>;
      case 'canceled': return <Badge variant="destructive">キャンセル</Badge>;
      case 'refunded': return <Badge variant="destructive">返金</Badge>;
      case 'no_show': return <Badge variant="outline">不参加</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/host"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">参加者リスト</h1>
            {event && <p className="text-muted-foreground">{event.title}</p>}
          </div>
          <Button asChild>
            <Link href={`/host/events/${eventId}/checkin`}>
              <QrCode className="mr-2 h-4 w-4" />
              受付開始
            </Link>
          </Button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid gap-4 md:grid-cols-6 mb-6">
            <Card>
              <CardContent className="pt-4 text-center">
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">総予約数</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <p className="text-2xl font-bold text-green-600">{stats.prepaid}</p>
                <p className="text-xs text-muted-foreground">事前決済</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <p className="text-2xl font-bold">{stats.onsite}</p>
                <p className="text-xs text-muted-foreground">当日決済</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <p className="text-2xl font-bold text-blue-600">{stats.attended}</p>
                <p className="text-xs text-muted-foreground">出席</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <p className="text-2xl font-bold text-red-600">{stats.canceled}</p>
                <p className="text-xs text-muted-foreground">キャンセル</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <p className="text-2xl font-bold">{stats.lineLinked}/{stats.total}</p>
                <p className="text-xs text-muted-foreground">LINE連携率</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Participants Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="mr-2 h-5 w-5" />
              参加者一覧
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : participants && participants.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>参加者名</TableHead>
                    <TableHead>連絡先</TableHead>
                    <TableHead>支払方法</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead>LINE</TableHead>
                    <TableHead>チェックイン</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {participants.map((participant) => (
                    <TableRow key={participant.id}>
                      <TableCell className="font-medium">{participant.guestName || participant.userName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{participant.guestContact || participant.userEmail}</TableCell>
                      <TableCell>
                        <Badge variant={participant.paymentMode === 'prepaid' ? 'default' : 'secondary'}>
                          {participant.paymentMode === 'prepaid' ? '事前' : '当日'}
                        </Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(participant.status)}</TableCell>
                      <TableCell>
                        {participant.lineLinked ? (
                          <MessageCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {participant.checkedInAt ? (
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(participant.checkedInAt), "HH:mm")}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8">
                <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">まだ参加者がいません</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
