import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import EventDetail from "./pages/EventDetail";
import ReservationForm from "./pages/ReservationForm";
import ReservationComplete from "./pages/ReservationComplete";
import MyTickets from "./pages/MyTickets";
import HostDashboard from "./pages/host/Dashboard";
import HostEventCreate from "./pages/host/EventCreate";
import HostEventEdit from "./pages/host/EventEdit";
import HostParticipants from "./pages/host/Participants";
import HostCheckIn from "./pages/host/CheckIn";
import AdminDashboard from "./pages/admin/Dashboard";
import Profile from "./pages/Profile";
import ParticipantsList from "./pages/ParticipantsList";
import Announcements from "./pages/Announcements";
import LineLogin from "./pages/LineLogin";
import LineAuth from "./pages/LineAuth";
import { useEffect, useState } from "react";
import liff from "@line/liff";
import { trpc } from "@/lib/trpc";

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={Home} />
      <Route path="/events/:id" component={EventDetail} />
      <Route path="/events/:id/reserve" component={ReservationForm} />
      <Route path="/reservation/complete/:ticketId" component={ReservationComplete} />
      <Route path="/my-tickets" component={MyTickets} />
      <Route path="/profile" component={Profile} />
      <Route path="/events/:eventId/participants" component={ParticipantsList} />
      <Route path="/events/:eventId/announcements" component={Announcements} />
      <Route path="/line-login" component={LineLogin} />
      <Route path="/line-auth" component={LineAuth} />
      
      {/* Host routes */}
      <Route path="/host" component={HostDashboard} />
      <Route path="/host/events/new" component={HostEventCreate} />
      <Route path="/host/events/:id/edit" component={HostEventEdit} />
      <Route path="/host/events/:id/participants" component={HostParticipants} />
      <Route path="/host/events/:id/checkin" component={HostCheckIn} />
      
      {/* Admin routes */}
      <Route path="/admin" component={AdminDashboard} />
      
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [liffReady, setLiffReady] = useState(false);
  const [liffError, setLiffError] = useState<string | null>(null);
  const utils = trpc.useUtils();

  useEffect(() => {
    const initLiff = async () => {
      try {
        console.log('[LIFF] Initializing...');
        await liff.init({ liffId: import.meta.env.VITE_LIFF_ID });
        console.log('[LIFF] Initialized');
        console.log('[LIFF] isInClient:', liff.isInClient());
        console.log('[LIFF] isLoggedIn:', liff.isLoggedIn());
        console.log('[LIFF] OS:', liff.getOS());
        
        if (!liff.isLoggedIn()) {
          console.log('[LIFF] Not logged in, redirecting to LINE login...');
          // Clear any existing session data before login
          localStorage.clear();
          sessionStorage.clear();
          liff.login();
          return;
        }
        
        // Clear redirect flag on successful login
        sessionStorage.removeItem('liff_redirecting');

        console.log('[LIFF] Getting access token...');
        const accessToken = liff.getAccessToken();
        
        if (!accessToken) {
          console.error('[LIFF] Failed to get access token');
          setLiffError('アクセストークンの取得に失敗しました');
          setLiffReady(true);
          return;
        }

        console.log('[LIFF] Getting profile...');
        const profile = await liff.getProfile();
        console.log('[LIFF] Profile:', { userId: profile.userId, displayName: profile.displayName });
        
        // Store LIFF access token in LocalStorage for API requests
        localStorage.setItem('liff_access_token', accessToken);
        localStorage.setItem('liff_user_id', profile.userId);
        localStorage.setItem('liff_display_name', profile.displayName);
        if (profile.pictureUrl) {
          localStorage.setItem('liff_picture_url', profile.pictureUrl);
        }
        console.log('[LIFF] Access token stored in LocalStorage');
        
        // Invalidate and refetch auth to use new token
        await utils.auth.me.invalidate();
        console.log('[LIFF] Auth cache invalidated');
        
        // Wait a bit for the invalidation to complete
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Manually trigger refetch to ensure new token is used
        await utils.auth.me.refetch();
        console.log('[LIFF] Auth refetched with new token');
        
        setLiffReady(true);
      } catch (err) {
        console.error('[LIFF] Initialization failed', err);
        const errorMsg = err instanceof Error ? err.message : String(err);
        const errorStack = err instanceof Error ? err.stack : '';
        setLiffError(`LIFF初期化エラー: ${errorMsg}\n\n詳細: ${errorStack}`);
        setLiffReady(true); // Still show the app even if LIFF fails
      }
    };

    initLiff();
  }, [utils]);

  if (!liffReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="max-w-md w-full space-y-8 p-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold">読み込み中...</h2>
            <p className="mt-4 text-muted-foreground">LINEアプリを起動しています</p>
          </div>
        </div>
      </div>
    );
  }

  if (liffError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-2xl w-full space-y-8 p-8 bg-card rounded-lg border">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-destructive">エラー</h2>
            <p className="mt-4 text-muted-foreground whitespace-pre-wrap text-left">{liffError}</p>
            <p className="mt-4 text-sm text-muted-foreground">
              このアプリはLINEアプリ内でのみ動作します。
            </p>
            <div className="mt-6 text-left">
              <h3 className="font-semibold mb-2">デバッグ情報:</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>LIFF ID: {import.meta.env.VITE_LIFF_ID}</li>
                <li>URL: {window.location.href}</li>
                <li>User Agent: {navigator.userAgent.substring(0, 100)}...</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
