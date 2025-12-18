import { useParams } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Megaphone, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const REACTIONS = ["👍", "🙏", "🙌", "🎉"];

export default function Announcements() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const [isHost, setIsHost] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const eventIdNum = parseInt(eventId || "0", 10);

  const { data: event, isLoading: eventLoading } = trpc.events.get.useQuery(
    { id: eventIdNum },
    { enabled: !!eventIdNum }
  );

  const { data: announcements, isLoading: announcementsLoading, refetch } = 
    trpc.announcements.list.useQuery(
      { eventId: eventIdNum },
      { enabled: !!eventIdNum }
    );

  const { mutate: createAnnouncement, isPending: isCreating } = 
    trpc.announcements.create.useMutation({
      onSuccess: () => {
        setTitle("");
        setContent("");
        setShowForm(false);
        toast.success("アナウンスを投稿しました");
        refetch();
      },
      onError: (error) => {
        toast.error(error.message || "投稿に失敗しました");
      },
    });

  const { mutate: addReaction } = trpc.announcements.addReaction.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  const { mutate: removeReaction } = trpc.announcements.removeReaction.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  useEffect(() => {
    if (event && user) {
      setIsHost(event.hostUserId === user.id || user.role === "admin");
    }
  }, [event, user]);

  const handleCreateAnnouncement = () => {
    if (!title.trim() || !content.trim()) {
      toast.error("タイトルと内容を入力してください");
      return;
    }
    createAnnouncement({
      eventId: eventIdNum,
      title,
      content,
    });
  };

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

  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{event.title}</h1>
        <p className="text-gray-600 flex items-center gap-2">
          <Megaphone className="w-5 h-5" />
          アナウンス掲示板
        </p>
      </div>

      {isHost && (
        <div className="mb-6">
          {!showForm ? (
            <Button onClick={() => setShowForm(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              アナウンスを投稿
            </Button>
          ) : (
            <Card className="p-6 bg-blue-50 border-blue-200">
              <h3 className="font-semibold mb-4">新しいアナウンス</h3>
              <div className="space-y-4">
                <Input
                  placeholder="タイトル（例：場所変更、持ち物、遅刻時の連絡先）"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <Textarea
                  placeholder="内容"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={4}
                />
                <div className="flex gap-2">
                  <Button
                    onClick={handleCreateAnnouncement}
                    disabled={isCreating}
                  >
                    {isCreating ? <Loader2 className="animate-spin w-4 h-4" /> : "投稿"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowForm(false)}
                  >
                    キャンセル
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {announcementsLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="animate-spin w-8 h-8" />
        </div>
      ) : announcements && announcements.length > 0 ? (
        <div className="space-y-4">
          {announcements.map((announcement: any) => (
            <Card key={announcement.id} className="p-6">
              <h3 className="font-semibold text-lg mb-2">{announcement.title}</h3>
              <p className="text-gray-700 mb-4 whitespace-pre-wrap">{announcement.content}</p>
              
              <div className="flex flex-wrap gap-2">
                {REACTIONS.map((emoji) => {
                  const count = announcement.reactionSummary?.[emoji] || 0;
                  const hasReacted = false; // TODO: Check if current user reacted
                  
                  return (
                    <Button
                      key={emoji}
                      variant={hasReacted ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        if (hasReacted) {
                          removeReaction({
                            announcementId: announcement.id,
                            emoji: emoji as any,
                          });
                        } else {
                          addReaction({
                            announcementId: announcement.id,
                            emoji: emoji as any,
                            guestContact: user?.email || undefined,
                          });
                        }
                      }}
                      className="gap-2"
                    >
                      {emoji}
                      {count > 0 && <span className="text-xs">{count}</span>}
                    </Button>
                  );
                })}
              </div>

              <p className="text-xs text-gray-500 mt-4">
                投稿日時: {new Date(announcement.createdAt).toLocaleString("ja-JP")}
              </p>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-8 text-center">
          <Megaphone className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600">アナウンスがまだありません</p>
        </Card>
      )}
    </div>
  );
}
