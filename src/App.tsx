import { ArrowLeft, RefreshCw, WifiOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AlertsView } from './components/AlertsView';
import { ArrearsCard } from './components/ArrearsCard';
import { AttendanceView } from './components/AttendanceView';
import { CalendarView } from './components/CalendarView';
import { ChangePassword } from './components/ChangePassword';
import { CgpaSummaryCard } from './components/CgpaSummaryCard';
import { DynamicIsland } from './components/DynamicIsland';
import { EventsView } from './components/EventsView';
import { ExamsView } from './components/ExamsView';
import { FeedbackView } from './components/FeedbackView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { LoginView } from './components/LoginView';
import { MarksView } from './components/MarksView';
import { MessagesView } from './components/MessagesView';
import { PtmView } from './components/PtmView';
import { SideDrawer } from './components/SideDrawer';
import { TeacherHome } from './components/teacher/TeacherHome';
import { VisitFeedbackView } from './components/VisitFeedbackView';
import { APP_TEXT } from './data/appText';
import { COLLEGE_DATA } from './data/collegeData';
import { TRANSLATIONS } from './data/translations';
import { api, setAuthToken, setSignedOutHandler } from './services/api';
import type {
  Lang, OfflineSnapshot, ParentAlert, ParentPortalDataset, TabId, ThemeMode,
} from './types';
import { back, go, reset, useRoute } from './utils/router';
import { registerServiceWorker, syncThemeColor, usePwaInstall } from './utils/pwa';
import { disablePush, enablePush, forgetPush, pushState, syncPush, type PushState } from './utils/push';
import { buildSnapshot, storage, type Session, type StudentCache } from './utils/storage';

/** `/?visit` opens a form for anyone, whether or not this phone is signed in. */
const isVisitForm = new URLSearchParams(window.location.search).has('visit');

const pageFor = (open: unknown) => (open === 'att' || open === 'feedback' ? open : '');

// A tapped notification opens the app as `/?open=att`; turn that into the page's address.
const opened = pageFor(new URLSearchParams(window.location.search).get('open'));
if (opened) reset(opened);

// Older versions remembered the admin sign-in. End it, here and on the server.
const oldAdmin = storage.dropSavedAdmin();
if (oldAdmin) {
  setAuthToken(oldAdmin);
  api.logout().catch(() => undefined);
  setAuthToken('');
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => storage.getLang());
  const [theme, setTheme] = useState<ThemeMode>(() => storage.getTheme());
  const [session, setSession] = useState<Session | null>(() => {
    const saved = storage.getSession();
    if (saved) setAuthToken(saved.token);
    return saved;
  });
  const [cache, setCache] = useState<StudentCache | null>(() => storage.getCache());
  const [loadFailed, setLoadFailed] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && !navigator.onLine
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [islandExpanded, setIslandExpanded] = useState(false);
  const route = useRoute();
  /** Bumped by a tapped notification, so what it is about is fetched again. */
  const [refresh, setRefresh] = useState(0);
  const [push, setPush] = useState<PushState>('unsupported');
  const [askLater, setAskLater] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [swUpdate, setSwUpdate] = useState<(() => void) | null>(null);
  const toastTimer = useRef<number | null>(null);
  const pwa = usePwaInstall();

  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const isStudent = session?.user.role === 'student';
  // The cache must belong to whoever is signed in now.
  const portalData =
    isStudent && cache?.dataset.student.reg === session.user.username ? cache.dataset : null;

  useEffect(() => {
    document.documentElement.lang = lang;
    storage.setLang(lang);
  }, [lang]);

  useEffect(() => {
    if (theme === 'auto') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
    syncThemeColor(theme);
    storage.setTheme(theme);
  }, [theme]);

  useEffect(() => registerServiceWorker((apply) => setSwUpdate(() => apply)), []);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  function clearAccount() {
    storage.clearAccount();
    setAuthToken('');
    setSession(null);
    setCache(null);
    setMenuOpen(false);
    reset();
  }

  useEffect(() => {
    setSignedOutHandler(clearAccount);
  }, []);

  // Reload the student's record on sign-in, on reconnect, and on each return to Home.
  const onHome = route === '';
  const changing = route === 'password';
  useEffect(() => {
    if (!isStudent || session?.user.mustChange || isOffline) return;
    let cancelled = false;
    setLoadFailed(false);
    api
      .portal()
      .then((dataset) => {
        if (cancelled) return;
        const next = {
          dataset,
          savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setCache(next);
        storage.setCache(next);
      })
      .catch(() => !cancelled && setLoadFailed(true));
    return () => {
      cancelled = true;
    };
  }, [isStudent, session?.token, session?.user.mustChange, isOffline, onHome, refresh]);

  // Each sign-in and language change registers this phone again.
  const canNotify = !!session && !session.user.mustChange && !isVisitForm;
  useEffect(() => {
    if (!canNotify || isOffline) return;
    syncPush(lang)
      .catch(() => undefined)
      .then(pushState)
      .then(setPush)
      .catch(() => undefined);
  }, [canNotify, session?.token, lang, isOffline]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type !== 'OPEN') return;
      go(pageFor(event.data.open));
      setRefresh((n) => n + 1);
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, []);

  async function togglePush() {
    try {
      await (push === 'on' ? disablePush() : enablePush(lang));
    } catch {
      showToast(APP_TEXT[lang].notifyFailed);
    }
    setPush(await pushState());
  }

  function showToast(msg: string) {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 2600);
  }

  function handleCycleTheme() {
    const order: ThemeMode[] = ['auto', 'light', 'dark'];
    setTheme(order[(order.indexOf(theme) + 1) % order.length]);
  }

  function handleSignedIn(next: Session) {
    setAuthToken(next.token);
    storage.setSession(next);
    setSession(next);
  }

  function handleSignOut() {
    forgetPush().catch(() => undefined);
    api.logout().catch(() => undefined);
    clearAccount();
  }

  const handleNavigate = (tab: TabId) => go(tab === 'home' ? '' : tab);

  function handlePasswordChanged() {
    if (!session) return;
    const next = { ...session, user: { ...session.user, mustChange: false } };
    storage.setSession(next);
    setSession(next);
    reset();
    showToast(APP_TEXT[lang].saved);
  }

  const noop = () => {};

  /** Updates the screen at once; the server copy wins on the next reload. */
  function markAlertsRead(id?: string) {
    if (!cache) return;
    const initialAlerts = cache.dataset.initialAlerts.map((a) =>
      id === undefined || a.id === id ? { ...a, read: true } : a
    );
    const next = { ...cache, dataset: { ...cache.dataset, initialAlerts } };
    setCache(next);
    storage.setCache(next);
    // The low-attendance warning is not stored; it stays until attendance recovers.
    if (id !== 'low-attendance') api.alertsRead(id).catch(() => undefined);
  }

  function renderStudent() {
    if (!portalData || !cache) {
      return (
        <div className={`empty ${tamClass}`}>
          {loadFailed || isOffline ? APP_TEXT[lang].noConnection : APP_TEXT[lang].loading}
        </div>
      );
    }
    const snapshot = buildSnapshot(cache);
    const alerts = portalData.initialAlerts;
    return (
      <>
        {isOffline && (
          <div className={`offline-banner ${tamClass}`} role="status">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <WifiOff size={16} aria-hidden="true" />
              {t.offlineBanner(snapshot.savedAt)}
            </span>
          </div>
        )}

        {route !== '' && (
          <div className="subpage-bar">
            <button
              type="button"
              className={`back-pill-btn ${tamClass}`}
              onClick={back}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {APP_TEXT[lang].back}
            </button>
          </div>
        )}

        {renderPage(portalData, snapshot, alerts)}
      </>
    );
  }

  function renderPage(data: ParentPortalDataset, snapshot: OfflineSnapshot, alerts: ParentAlert[]) {
    switch (route) {
      case 'marks':
        return <MarksView lang={lang} portalData={data} snapshot={snapshot} />;
      case 'att':
      case 'att/record':
        return (
          <AttendanceView
            lang={lang}
            portalData={data}
            snapshot={snapshot}
            page={route === 'att' ? 'summary' : 'record'}
          />
        );
      case 'cgpa':
        return <CgpaSummaryCard lang={lang} semesters={snapshot.semesters} subjects={snapshot.subjects} />;
      case 'backlogs':
        return <ArrearsCard lang={lang} arrears={snapshot.arrears} />;
      case 'exams':
        return <ExamsView lang={lang} portalData={data} />;
      case 'events':
        return <EventsView lang={lang} portalData={data} />;
      case 'ptm':
        return <PtmView lang={lang} portalData={data} />;
      case 'calendar':
        return <CalendarView lang={lang} portalData={data} snapshot={snapshot} />;
      case 'alerts':
        return (
          <AlertsView
            lang={lang}
            alerts={alerts}
            onMarkAllRead={() => markAlertsRead()}
            onSelectAlert={(alert) => markAlertsRead(alert.id)}
            onNavigate={handleNavigate}
          />
        );
      case 'feedback':
      case 'feedback/write':
        return (
          <FeedbackView
            key={refresh}
            lang={lang}
            portalData={data}
            alerts={alerts}
            page={route === 'feedback' ? 'messages' : 'write'}
            onNotify={showToast}
          />
        );
      case 'contacts':
        return <MessagesView lang={lang} portalData={data} />;
      default:
        return (
          <HomeView
            lang={lang}
            portalData={data}
            snapshot={snapshot}
            alerts={alerts}
            onNavigate={handleNavigate}
          />
        );
    }
  }

  return (
    <div className="app">
      <DynamicIsland
        lang={lang}
        logged={false}
        expanded={islandExpanded}
        toastText={toastMsg}
        toastVisible={toastVisible}
        alerts={[]}
        onToggleExpand={() => setIslandExpanded((v) => !v)}
        onClose={() => setIslandExpanded(false)}
        onMarkAllRead={noop}
        onSelectAlert={noop}
        onNavigate={handleNavigate}
      />

      <Header
        lang={lang}
        collegeName={COLLEGE_DATA.college}
        onChangeLang={setLang}
        theme={theme}
        onCycleTheme={handleCycleTheme}
        hasDynamicIsland={toastVisible}
        onOpenMenu={session && !isVisitForm ? () => setMenuOpen(true) : undefined}
      />

      {session && menuOpen && (
        <SideDrawer
          lang={lang}
          user={session.user}
          canInstall={pwa.canInstall}
          isIosHint={pwa.isIosHint}
          onInstall={() => {
            pwa.promptInstall().catch(() => undefined);
            setMenuOpen(false);
          }}
          push={push}
          onTogglePush={togglePush}
          onChangeLang={setLang}
          onSignOut={handleSignOut}
          onChangePassword={() => {
            setMenuOpen(false);
            go('password');
          }}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {swUpdate && (
        <div className={`pwa-update-banner ${tamClass}`} role="status">
          <span>{APP_TEXT[lang].updateReady}</span>
          <button type="button" onClick={swUpdate}>
            <RefreshCw size={14} aria-hidden="true" />
            {APP_TEXT[lang].reload}
          </button>
        </div>
      )}

      <main className={tamClass}>
        {canNotify && push === 'off' && !askLater && onHome && (
          <div className="note-box info notify-ask">
            <span>{APP_TEXT[lang].notifyAsk}</span>
            <div>
              <button type="button" className="note-box-btn" onClick={togglePush}>
                {APP_TEXT[lang].turnOn}
              </button>
              <button type="button" className="note-box-btn" onClick={() => setAskLater(true)}>
                {APP_TEXT[lang].notNow}
              </button>
            </div>
          </div>
        )}
        {isVisitForm ? (
          <VisitFeedbackView lang={lang} />
        ) : !session ? (
          <LoginView
            lang={lang}
            canInstall={pwa.canInstall}
            isIosHint={pwa.isIosHint}
            onInstall={() => {
              pwa.promptInstall().catch(() => undefined);
            }}
            onSignedIn={handleSignedIn}
          />
        ) : session.user.mustChange || changing ? (
          <>
            {!session.user.mustChange && (
              <div className="subpage-bar">
                <button type="button" className="back-pill-btn" onClick={back}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  {APP_TEXT[lang].back}
                </button>
              </div>
            )}
            <ChangePassword lang={lang} forced={!!session.user.mustChange} onDone={handlePasswordChanged} />
          </>
        ) : session.user.role === 'teacher' || session.user.role === 'hod' ? (
          <TeacherHome lang={lang} name={session.user.name} isHod={session.user.role === 'hod'} route={route} onNotify={showToast} />
        ) : (
          renderStudent()
        )}
      </main>
    </div>
  );
}

export default App;
