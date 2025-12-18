import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import Header from "@/components/Header";

const CATEGORIES = [
  "スポーツ",
  "音楽",
  "アート",
  "ビジネス",
  "テクノロジー",
  "フード",
  "交流会",
  "その他",
];

const CANCEL_POLICIES = [
  { id: "flexible", text: "開催3日前まで全額返金、それ以降は返金不可" },
  { id: "moderate", text: "開催7日前まで全額返金、3日前まで50%返金、それ以降は返金不可" },
  { id: "strict", text: "予約確定後の返金不可" },
];

export default function EventCreate() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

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
  const [cancelPolicyId, setCancelPolicyId] = useState("flexible");
  const [rulesText, setRulesText] = useState("");
  const [visibility, setVisibility] = useState<"public" | "unlisted">("public");
  const [status, setStatus] = useState<"draft" | "published">("draft");

  const createMutation = trpc.events.create.useMutation({
    onSuccess: (data) => {
      toast.success("イベントを作成しました");
      navigate(`/host/events/${data.id}/edit`);
    },
    onError: (error) => {
      toast.error(error.message || "イベントの作成に失敗しました");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !startsAt || !endsAt) {
      toast.error("必須項目を入力してください");
      return;
    }

    const cancelPolicy = CANCEL_POLICIES.find(p => p.id === cancelPolicyId);

    createMutation.mutate({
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
      cancelPolicyText: cancelPolicy?.text || "",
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
          <Button asChild>
            <Link href="/host">ホストダッシュボードへ</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8 max-w-3xl">
        <h1 className="text-2xl font-bold mb-6">イベント作成</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>基本情報</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">タイトル *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="イベントタイトル"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">説明</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="イベントの詳細説明"
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">カテゴリ</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="カテゴリを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Date & Time */}
          <Card>
            <CardHeader>
              <CardTitle>日時</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="startsAt">開始日時 *</Label>
                  <Input
                    id="startsAt"
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endsAt">終了日時 *</Label>
                  <Input
                    id="endsAt"
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Location */}
          <Card>
            <CardHeader>
              <CardTitle>開催場所</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="locationName">場所名</Label>
                <Input
                  id="locationName"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="例: 渋谷区民会館"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="locationUrl">地図URL</Label>
                <Input
                  id="locationUrl"
                  value={locationUrl}
                  onChange={(e) => setLocationUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                />
              </div>
            </CardContent>
          </Card>

          {/* Capacity & Pricing */}
          <Card>
            <CardHeader>
              <CardTitle>定員・価格</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="capacity">定員 *</Label>
                <Input
                  id="capacity"
                  type="number"
                  min="1"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  required
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="pricePrepaid">事前決済価格 (円)</Label>
                  <Input
                    id="pricePrepaid"
                    type="number"
                    min="0"
                    value={pricePrepaid}
                    onChange={(e) => setPricePrepaid(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priceOnsite">当日決済価格 (円)</Label>
                  <Input
                    id="priceOnsite"
                    type="number"
                    min="0"
                    value={priceOnsite}
                    onChange={(e) => setPriceOnsite(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>当日支払方法</Label>
                <div className="flex gap-4">
                  {["cash", "paypay", "credit"].map((method) => (
                    <div key={method} className="flex items-center space-x-2">
                      <Checkbox
                        id={method}
                        checked={onsitePaymentMethods.includes(method)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setOnsitePaymentMethods([...onsitePaymentMethods, method]);
                          } else {
                            setOnsitePaymentMethods(onsitePaymentMethods.filter(m => m !== method));
                          }
                        }}
                      />
                      <Label htmlFor={method} className="cursor-pointer">
                        {method === 'cash' ? '現金' : method === 'paypay' ? 'PayPay' : 'クレジット'}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rules & Policy */}
          <Card>
            <CardHeader>
              <CardTitle>ルール・ポリシー</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cancelPolicy">キャンセルポリシー</Label>
                <Select value={cancelPolicyId} onValueChange={setCancelPolicyId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CANCEL_POLICIES.map((policy) => (
                      <SelectItem key={policy.id} value={policy.id}>
                        {policy.text}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rulesText">参加ルール</Label>
                <Textarea
                  id="rulesText"
                  value={rulesText}
                  onChange={(e) => setRulesText(e.target.value)}
                  placeholder="参加者へのルールや注意事項"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Visibility */}
          <Card>
            <CardHeader>
              <CardTitle>公開設定</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>公開範囲</Label>
                <Select value={visibility} onValueChange={(v) => setVisibility(v as "public" | "unlisted")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">公開（一覧に表示）</SelectItem>
                    <SelectItem value="unlisted">限定公開（リンクを知っている人のみ）</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>ステータス</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as "draft" | "published")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">下書き</SelectItem>
                    <SelectItem value="published">公開</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex gap-4">
            <Button type="button" variant="outline" asChild className="flex-1">
              <Link href="/host">キャンセル</Link>
            </Button>
            <Button 
              type="submit" 
              className="flex-1"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  作成中...
                </>
              ) : (
                'イベントを作成'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
