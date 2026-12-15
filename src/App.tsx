import { WifiOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AlertsDrawer } from './components/AlertsDrawer';
import { AttendanceView } from './components/AttendanceView';
import { BottomNav } from './components/BottomNav';
import { EventsView } from './components/EventsView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { LoginView } from './components/LoginView';
import { MarksView } from './components/MarksView';
import { MessagesView } from './components/MessagesView';
import { Toast } from './components/Toast';
import { TRANSLATIONS } from './data/translations';
import type {
  Lang,
  OfflineSnapshot,
  ParentAlert,
  PtmChoice,
  SentMessage,
  TabId,
  ThemeMode,
} from './types';
import { buildSnapshot, storage } from './utils/storage';

export function App() {
  const [lang, setLang] = useState<Lang>(() => storage.getLang());
  const [theme, setTheme] = useState<ThemeMode>(() => storage.getTheme());
  const [logged, setLogged] = useState<boolean>(() => storage.getLogged());
  const [phone, setPhone] = useState<string>(() => storage.getPhone());
  const [photo, setPhoto] = useState<string | null>(() => storage.getPhoto());
  const [sentMessages, setSentMessages] = useState<SentMessage[]>(() =>
    storage.getSentMessages()
  );
  const [alerts, setAlerts] = useState<ParentAlert[]>(() => storage.getAlerts());
  const [showResultBanner, setShowResultBanner] = useState<boolean>(() =>
    storage.getResultBanner()
  );
  const [ptmChoice, setPtmChoice] = useState<PtmChoice | null>(() =>
    storage.getPtmChoice()
  );
  const [snapshot, setSnapshot] = useState<OfflineSnapshot>(() =>
    storage.getSnapshot()
  );

  const [isOffline, setIsOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && !navigator.onLine
  );

  const [alertsOpen, setAlertsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('home');

  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<number | null>(null);

  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';
  const unreadAlerts = alerts.filter((a) => !a.read).length;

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
    storage.setTheme(theme);
  }, [theme]);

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

  // Automatically cache latest marks & attendance and flush queued messages when online
  useEffect(() => {
    if (!isOffline) {
      const fresh = buildSnapshot();
      setSnapshot(fresh);
      storage.setSnapshot(fresh);

      setSentMessages((prev) => {
        if (!prev.some((m) => m.queuedOffline)) return prev;
        const flushed = prev.map((m) => ({ ...m, queuedOffline: false }));
        storage.setSentMessages(flushed);
        showToast(t.syncedOutboxToast);
        return flushed;
      });
    }
  }, [isOffline]);

  function showToast(msg: string) {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 2400);
  }

  function handleCycleTheme() {
    const order: ThemeMode[] = ['auto', 'light', 'dark'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
  }

  function handleLoginSuccess(verifiedPhone: string) {
    setPhone(verifiedPhone);
    storage.setPhone(verifiedPhone);
    setLogged(true);
    storage.setLogged(true);
    setActiveTab('home');
    const fresh = buildSnapshot();
    setSnapshot(fresh);
    storage.setSnapshot(fresh);
  }

  function handleLogout() {
    setLogged(false);
    storage.setLogged(false);
    setAlertsOpen(false);
    setActiveTab('home');
  }

  function handlePhotoChange(dataUrl: string) {
    setPhoto(dataUrl);
    storage.setPhoto(dataUrl);
    showToast(t.photoUpdated);
  }

  function handleSendMessage(subjectIndex: number, text: string) {
    const next: SentMessage[] = [
      ...sentMessages,
      {
        id: `parent-${Date.now()}`,
        s: subjectIndex,
        m: text,
        d: 'Today',
        queuedOffline: isOffline,
      },
    ];
    setSentMessages(next);
    storage.setSentMessages(next);
  }

  function handleSavePtmChoice(choice: PtmChoice) {
    setPtmChoice(choice);
    storage.setPtmChoice(choice);
  }

  function handleDismissResultBanner() {
    setShowResultBanner(false);
    storage.setResultBanner(false);
  }

  function handleMarkAllAlertsRead() {
    const next = alerts.map((a) => ({ ...a, read: true }));
    setAlerts(next);
    storage.setAlerts(next);
  }

  function handleSelectAlert(alert: ParentAlert) {
    const next = alerts.map((a) =>
      a.id === alert.id ? { ...a, read: true } : a
    );
    setAlerts(next);
    storage.setAlerts(next);
  }

  function handleNavigate(tab: TabId) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      <div className="app">
        <Header
          lang={lang}
          onChangeLang={setLang}
          theme={theme}
          onCycleTheme={handleCycleTheme}
          logged={logged}
          unreadAlerts={unreadAlerts}
          onToggleAlerts={() => setAlertsOpen((v) => !v)}
        />

        <AlertsDrawer
          lang={lang}
          open={alertsOpen}
          alerts={alerts}
          onClose={() => setAlertsOpen(false)}
          onMarkAllRead={handleMarkAllAlertsRead}
          onSelectAlert={handleSelectAlert}
          onNavigate={handleNavigate}
        />

        <main className={tamClass}>
          {!logged ? (
            <LoginView
              lang={lang}
              initialPhone={phone}
              onSuccess={handleLoginSuccess}
            />
          ) : (
            <>
              {isOffline && (
                <div className={`offline-banner ${tamClass}`} role="status">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <WifiOff size={16} aria-hidden="true" />
                    {t.offlineBanner(snapshot.savedAt)}
                  </span>
                </div>
              )}

              {activeTab === 'home' && (
                <HomeView
                  lang={lang}
                  photo={photo}
                  snapshot={snapshot}
                  showResultBanner={showResultBanner}
                  onDismissResultBanner={handleDismissResultBanner}
                  onPhotoChange={handlePhotoChange}
                  onNavigate={handleNavigate}
                />
              )}
              {activeTab === 'marks' && (
                <MarksView lang={lang} snapshot={snapshot} />
              )}
              {activeTab === 'att' && (
                <AttendanceView lang={lang} snapshot={snapshot} />
              )}
              {activeTab === 'events' && (
                <EventsView
                  lang={lang}
                  ptmChoice={ptmChoice}
                  onSavePtmChoice={handleSavePtmChoice}
                  onNotify={showToast}
                />
              )}
              {activeTab === 'msg' && (
                <MessagesView
                  lang={lang}
                  isOffline={isOffline}
                  alerts={alerts}
                  ptmChoice={ptmChoice}
                  sentMessages={sentMessages}
                  onSendMessage={handleSendMessage}
                  onNotify={showToast}
                />
              )}

              <div className="footer-meta">
                <button
                  type="button"
                  className={`btn soft ${tamClass}`}
                  onClick={handleLogout}
                >
                  {t.logout}
                </button>
                <div className={`muted ${tamClass}`} style={{ fontSize: 12 }}>
                  {t.sampleNotice}
                </div>
              </div>
            </>
          )}
        </main>

        {logged && (
          <BottomNav
            lang={lang}
            activeTab={activeTab}
            onSelectTab={handleNavigate}
            hasUnreadAlerts={unreadAlerts > 0}
          />
        )}
      </div>

      <Toast message={toastMsg} visible={toastVisible} />
    </>
  );
}

export default App;
