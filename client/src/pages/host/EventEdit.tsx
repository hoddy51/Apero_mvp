import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, AlertCircle, Eye, Users, QrCode } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Link, useParams, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import Header from "@/components/Header";

const CATEGORIES = ["スポーツ", "音楽", "アート", "ビジネス", "テクノロジー", "フード", "交流会", "その他"];

const CANCEL_POLICIES = [
  { id: "flexible", text: "開催3日前まで全額返金、それ以降は返金不可" },
  { id: "moderate", text: "開催7日前まで全額返金、3日前まで50%返金、それ以降は返金不可" },
  { id: "strict", text: "予約確定後の返金不可" },
];

export default function EventEdit() {
  const params = useParams<{ id: string }>();
  const eventId = parseInt(params.id || "0");
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const { data: event, isLoading } = trpc.events.get.useQuery(
    { id: eventId },
    { enabled: eventId > 0 }
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [locationName, setLocationName] = useState("");
  const [locationUrl, setLocationUrl] = useState("");
  const [capacity, setCapacity] = useState("20");
  const [pricePrepaid, setPricePrepaid] = useState("1000");
  const [priceOnsite, setPriceOnsite] = useState("1500");
  const [onsitePaymentMethods, setOnsitePaymentMethods] = useState<string[]>(["cash"]);
  const [cancelPolicyText, setCancelPolicyText] = useState("");
  const [rulesText, setRulesText] = useState("");
  const [visibility, setVisibility] = useState<"public" | "unlisted">("public");
  const [status, setStatus] = useState<"draft" | "published" | "canceled">("draft");

  useEffect(() => {
    if (event) {
      setTitle(event.title);
      setDescription(event.description || "");
      setCategory(event.category || "");
      setStartsAt(new Date(event.startsAt).toISOString().slice(0, 16));
      setEndsAt(new Date(event.endsAt).toISOString().slice(0, 16));
      setLocationName(event.locationName || "");
      setLocationUrl(event.locationUrl || "");
      setCapacity(event.capacity.toString());
      setPricePrepaid(event.pricePrepaid.toString());
      setPriceOnsite(event.priceOnsite.toString());
      setOnsitePaymentMethods(event.onsitePaymentMethods ? JSON.parse(event.onsitePaymentMethods) : ["cash"]);
      setCancelPolicyText(event.cancelPolicyText || "");
      setRulesText(event.rulesText || "");
      setVisibility(event.visibility);
      setStatus(event.status);
    }
  }, [event]);

  const updateMutation = trpc.events.update.useMutation({
    onSuccess: () => {
      toast.success("イベントを更新しました");
      utils.events.get.invalidate({ id: eventId });
      utils.events.myEvents.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "更新に失敗しました");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    updateMutation.mutate({
      id: eventId,
      title,
      description,
      category,
      startsAt: new Date(startsAt).getTime(),
      endsAt: new Date(endsAt).getTime(),
      locationName,
      locationUrl,
      capacity: parseInt(capacity) || 20,
      pricePrepaid: parseInt(pricePrepaid) || 0,
      priceOnsite: parseInt(priceOnsite) || 0,
      onsitePaymentMethods: JSON.stringify(onsitePaymentMethods),
      cancelPolicyText,
      rulesText,
      visibility,
      status,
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8 max-w-3xl">
          <Skeleton className="h-10 w-1/3 mb-6" />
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
            <Link href="/host">ダッシュボードへ</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8 max-w-3xl">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">イベント編集</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/events/${eventId}`}>
                <Eye className="mr-2 h-4 w-4" />
                プレビュー
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/host/events/${eventId}/participants`}>
                <Users className="mr-2 h-4 w-4" />
                参加者
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href={`/host/events/${eventId}/checkin`}>
                <QrCode className="mr-2 h-4 w-4" />
                受付
              </Link>
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>基本情報</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">タイトル *</Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">説明</Label>
                <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
              </div>
              <div className="space-y-2">
                <Label>カテゴリ</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue placeholder="カテゴリを選択" /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (<SelectItem key={cat} value={cat}>{cat}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Date & Location */}
          <Card>
            <CardHeader><CardTitle>日時・場所</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>開始日時 *</Label>
                  <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>終了日時 *</Label>
                  <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>場所名</Label>
                <Input value={locationName} onChange={(e) => setLocationName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>地図URL</Label>
                <Input value={locationUrl} onChange={(e) => setLocationUrl(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          {/* Capacity & Pricing */}
          <Card>
            <CardHeader><CardTitle>定員・価格</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>定員 *</Label>
                <Input type="number" min="1" value={capacity} onChange={(e) => setCapacity(e.target.value)} required />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>事前決済価格 (円)</Label>
                  <Input type="number" min="0" value={pricePrepaid} onChange={(e) => setPricePrepaid(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>当日決済価格 (円)</Label>
                  <Input type="number" min="0" value={priceOnsite} onChange={(e) => setPriceOnsite(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>当日支払方法</Label>
                <div className="flex gap-4">
                  {["cash", "paypay", "credit"].map((method) => (
                    <div key={method} className="flex items-center space-x-2">
                      <Checkbox
                        id={`edit-${method}`}
                        checked={onsitePaymentMethods.includes(method)}
                        onCheckedChange={(checked) => {
                          if (checked) setOnsitePaymentMethods([...onsitePaymentMethods, method]);
                          else setOnsitePaymentMethods(onsitePaymentMethods.filter(m => m !== method));
                        }}
                      />
                      <Label htmlFor={`edit-${method}`} className="cursor-pointer">
                        {method === 'cash' ? '現金' : method === 'paypay' ? 'PayPay' : 'クレジット'}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rules & Status */}
          <Card>
            <CardHeader><CardTitle>ルール・公開設定</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>キャンセルポリシー</Label>
                <Textarea value={cancelPolicyText} onChange={(e) => setCancelPolicyText(e.target.value)} rows={2} />
              </div>
              <div className="space-y-2">
                <Label>参加ルール</Label>
                <Textarea value={rulesText} onChange={(e) => setRulesText(e.target.value)} rows={2} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>公開範囲</Label>
                  <Select value={visibility} onValueChange={(v) => setVisibility(v as "public" | "unlisted")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">公開</SelectItem>
                      <SelectItem value="unlisted">限定公開</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>ステータス</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as "draft" | "published" | "canceled")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">下書き</SelectItem>
                      <SelectItem value="published">公開</SelectItem>
                      <SelectItem value="canceled">キャンセル</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex gap-4">
            <Button type="button" variant="outline" asChild className="flex-1">
              <Link href="/host">戻る</Link>
            </Button>
            <Button type="submit" className="flex-1" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />更新中...</>) : '変更を保存'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
