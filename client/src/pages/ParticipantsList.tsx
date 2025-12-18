import { useParams, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Users, Lock } from "lucide-react";
import { useEffect, useState } from "react";

export default function ParticipantsList() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [isHost, setIsHost] = useState(false);

  const eventIdNum = parseInt(eventId || "0", 10);

  const { data: event, isLoading: eventLoading } = trpc.events.get.useQuery(
    { id: eventIdNum },
    { enabled: !!eventIdNum }
  );

  const { data: setting } = trpc.participants.list.useQuery(
    { eventId: eventIdNum },
    { enabled: !!eventIdNum }
  );

  const { data: fullList, isLoading: fullListLoading } = trpc.participants.fullList.useQuery(
    { eventId: eventIdNum },
    { enabled: !!eventIdNum && isHost }
  );

  const { mutate: setVisibility } = trpc.participants.setVisibility.useMutation({
    onSuccess: () => {
      window.location.reload();
    },
  });

  useEffect(() => {
    if (event && user) {
      setIsHost(event.hostUserId === user.id || user.role === "admin");
    }
  }, [event, user]);

  if (eventLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container mx-auto py-8">
        <p className="text-center text-red-500">イベントが見つかりません</p>
      </div>
    );
  }

  const displayList = isHost ? fullList : setting;
  const isPublic = setting && setting.length > 0;

  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{event.title}</h1>
        <p className="text-gray-600 flex items-center gap-2">
          <Users className="w-5 h-5" />
          参加者一覧
        </p>
      </div>

      {isHost && (
        <Card className="p-4 mb-6 bg-blue-50 border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold mb-1">参加者一覧の公開設定</p>
              <p className="text-sm text-gray-600">
                {isPublic ? "✅ 公開中" : "🔒 非公開"}
              </p>
            </div>
            <Button
              onClick={() => setVisibility({ eventId: eventIdNum, isPublic: !isPublic })}
              variant={isPublic ? "destructive" : "default"}
            >
              {isPublic ? "非公開にする" : "公開にする"}
            </Button>
          </div>
        </Card>
      )}

      {!isPublic && !isHost ? (
        <Card className="p-8 text-center">
          <Lock className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600">このイベントの参加者一覧は非公開です</p>
        </Card>
      ) : fullListLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="animate-spin w-8 h-8" />
        </div>
      ) : displayList && displayList.length > 0 ? (
        <div className="grid gap-4">
          {displayList.map((participant: any, idx: number) => (
            <Card key={idx} className="p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-lg">{participant.displayName}</p>
                  {isHost && participant.contact && (
                    <p className="text-sm text-gray-600 mt-1">
                      連絡先: {participant.contact}
                    </p>
                  )}
                  {isHost && participant.status && (
                    <p className="text-xs text-gray-500 mt-1">
                      ステータス: {participant.status === "paid" ? "✅ 支払済み" : "✅ 出席"}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-8 text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600">参加者がまだいません</p>
        </Card>
      )}
    </div>
  );
}
