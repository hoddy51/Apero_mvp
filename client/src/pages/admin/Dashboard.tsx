import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, Search, Users, Calendar, CreditCard, RefreshCw, Loader2, Shield } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import Header from "@/components/Header";
import { format } from "date-fns";

export default function AdminDashboard() {
  const { user, isAuthenticated } = useAuth();
  const [userSearch, setUserSearch] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const utils = trpc.useUtils();

  const usersQuery = trpc.admin.searchUsers.useQuery(
    { query: userSearch },
    { enabled: isAuthenticated && user?.role === 'admin' && userSearch.length >= 2 }
  );

  const eventsQuery = trpc.admin.searchEvents.useQuery(
    { query: eventSearch },
    { enabled: isAuthenticated && user?.role === 'admin' && eventSearch.length >= 2 }
  );

  const ordersQuery = trpc.admin.orders.useQuery(
    undefined,
    { enabled: isAuthenticated && user?.role === 'admin' }
  );

  const refundMutation = trpc.admin.refund.useMutation({
    onSuccess: () => {
      toast.success("返金処理が完了しました");
      utils.admin.orders.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "返金処理に失敗しました");
    },
  });

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 text-center">
          <Shield className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h1 className="text-2xl font-bold mb-2">管理者権限が必要です</h1>
          <p className="text-muted-foreground mb-4">このページは管理者のみアクセスできます。</p>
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
      
      <div className="container py-8">
        <div className="flex items-center gap-2 mb-6">
          <Shield className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">管理画面</h1>
        </div>

        <Tabs defaultValue="users" className="space-y-6">
          <TabsList>
            <TabsTrigger value="users">
              <Users className="mr-2 h-4 w-4" />
              ユーザー検索
            </TabsTrigger>
            <TabsTrigger value="events">
              <Calendar className="mr-2 h-4 w-4" />
              イベント検索
            </TabsTrigger>
            <TabsTrigger value="refunds">
              <CreditCard className="mr-2 h-4 w-4" />
              返金管理
            </TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>ユーザー検索</CardTitle>
                <CardDescription>名前またはメールアドレスで検索</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 mb-4">
                  <Input
                    placeholder="検索キーワード..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                  <Button variant="outline">
                    <Search className="h-4 w-4" />
                  </Button>
                </div>

                {usersQuery.isLoading && (
                  <div className="text-center py-8">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                )}

                {usersQuery.data && usersQuery.data.length > 0 && (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>名前</TableHead>
                        <TableHead>メール</TableHead>
                        <TableHead>ロール</TableHead>
                        <TableHead>登録日</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {usersQuery.data.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell>{u.id}</TableCell>
                          <TableCell>{u.displayName || u.name || '-'}</TableCell>
                          <TableCell>{u.email || '-'}</TableCell>
                          <TableCell>
                            <Badge variant={u.role === 'admin' ? 'default' : 'secondary'}>
                              {u.role}
                            </Badge>
                          </TableCell>
                          <TableCell>{format(new Date(u.createdAt), 'yyyy/MM/dd')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

                {userSearch.length >= 2 && usersQuery.data?.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">ユーザーが見つかりません</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Events Tab */}
          <TabsContent value="events">
            <Card>
              <CardHeader>
                <CardTitle>イベント検索</CardTitle>
                <CardDescription>タイトルで検索</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 mb-4">
                  <Input
                    placeholder="イベント名..."
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                  />
                  <Button variant="outline">
                    <Search className="h-4 w-4" />
                  </Button>
                </div>

                {eventsQuery.isLoading && (
                  <div className="text-center py-8">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                )}

                {eventsQuery.data && eventsQuery.data.length > 0 && (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>タイトル</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead>開催日</TableHead>
                        <TableHead>操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {eventsQuery.data.map((e) => (
                        <TableRow key={e.id}>
                          <TableCell>{e.id}</TableCell>
                          <TableCell>{e.title}</TableCell>
                          <TableCell>
                            <Badge variant={e.status === 'published' ? 'default' : 'secondary'}>
                              {e.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{format(new Date(e.startsAt), 'yyyy/MM/dd HH:mm')}</TableCell>
                          <TableCell>
                            <Button size="sm" variant="outline" asChild>
                              <Link href={`/events/${e.id}`}>詳細</Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

                {eventSearch.length >= 2 && eventsQuery.data?.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">イベントが見つかりません</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Refunds Tab */}
          <TabsContent value="refunds">
            <Card>
              <CardHeader>
                <CardTitle>返金管理</CardTitle>
                <CardDescription>事前決済の返金処理（Stripe連携は開発中）</CardDescription>
              </CardHeader>
              <CardContent>
                {ordersQuery.isLoading && (
                  <div className="text-center py-8">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                )}

                {ordersQuery.data && ordersQuery.data.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>注文ID</TableHead>
                        <TableHead>チケットID</TableHead>
                        <TableHead>金額</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead>決済日</TableHead>
                        <TableHead>操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ordersQuery.data.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell>{order.id}</TableCell>
                          <TableCell>{order.ticketId}</TableCell>
                          <TableCell>¥{order.amount.toLocaleString()}</TableCell>
                          <TableCell>
                            <Badge variant={
                              order.status === 'paid' ? 'default' :
                              order.status === 'refunded' ? 'destructive' : 'secondary'
                            }>
                              {order.status === 'paid' ? '支払済' :
                               order.status === 'refunded' ? '返金済' :
                               order.status === 'pending' ? '保留中' : order.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {order.paidAt ? format(new Date(order.paidAt), 'yyyy/MM/dd HH:mm') : '-'}
                          </TableCell>
                          <TableCell>
                            {order.status === 'paid' && (
                              <Button 
                                size="sm" 
                                variant="destructive"
                                onClick={() => refundMutation.mutate({ orderId: order.id })}
                                disabled={refundMutation.isPending}
                              >
                                {refundMutation.isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <>
                                    <RefreshCw className="mr-1 h-3 w-3" />
                                    返金
                                  </>
                                )}
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center text-muted-foreground py-8">注文データがありません</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
