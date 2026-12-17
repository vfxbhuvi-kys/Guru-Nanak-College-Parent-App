import { ArrowLeft, WifiOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AlertsView } from './components/AlertsView';
import { ArrearsCard } from './components/ArrearsCard';
import { AttendanceView } from './components/AttendanceView';
import { CalendarView } from './components/CalendarView';
import { CgpaSummaryCard } from './components/CgpaSummaryCard';
import { DynamicIsland } from './components/DynamicIsland';
import { EventsView } from './components/EventsView';
import { FeedbackView } from './components/FeedbackView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { LoginView } from './components/LoginView';
import { MarksView } from './components/MarksView';
import { PtmView } from './components/PtmView';
import { MessagesView } from './components/MessagesView';
import { TeacherAdminView } from './components/TeacherAdminView';
import { TRANSLATIONS } from './data/translations';
import { parentDataSource } from './services/dataSource';
import type {
  Lang,
  OfflineSnapshot,
  ParentAlert,
  ParentPortalDataset,
  SentMessage,
  TabId,
  ThemeMode,
  UserRole,
} from './types';
import { buildSnapshot, storage } from './utils/storage';

export function App() {
  const [lang, setLang] = useState<Lang>(() => storage.getLang());
  const [theme, setTheme] = useState<ThemeMode>(() => storage.getTheme());
  const [logged, setLogged] = useState<boolean>(() => storage.getLogged());
  const [role, setRole] = useState<UserRole>(() => storage.getRole());
  const [regNo, setRegNo] = useState<string>(() => storage.getRegNo());
  const [portalData, setPortalData] = useState<ParentPortalDataset>(() =>
    storage.getDataset()
  );
  const [sentMessages, setSentMessages] = useState<SentMessage[]>(() =>
    storage.getSentMessages()
  );
  const [alerts, setAlerts] = useState<ParentAlert[]>(() => storage.getAlerts());
  const [snapshot, setSnapshot] = useState<OfflineSnapshot>(() =>
    storage.getSnapshot()
  );

  const [isOffline, setIsOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && !navigator.onLine
  );

  const [islandExpanded, setIslandExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>(() =>
    storage.getRole() === 'teacher' ? 'admin' : 'home'
  );

  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<number | null>(null);

  const t = TRANSLATIONS[lang];
  const tamClass = lang === 'ta' ? 'tam' : '';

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

  useEffect(() => {
    if (isOffline || !logged || role !== 'parent') return;

    let cancelled = false;

    parentDataSource
      .fetchPortalData(regNo)
      .then((freshData) => {
        if (cancelled) return;
        setPortalData(freshData);
        storage.setDataset(freshData);
        const freshSnap = buildSnapshot(freshData);
        setSnapshot(freshSnap);
        storage.setSnapshot(freshSnap);
        setAlerts(freshData.initialAlerts);
        storage.setAlerts(freshData.initialAlerts);
      })
      .catch(() => {
        // Keep last cached dataset & snapshot intact if remote fetch fails
      });

    setSentMessages((prev) => {
      const queued = prev.filter((m) => m.queuedOffline);
      if (queued.length === 0) return prev;
      queued.forEach((m) => {
        parentDataSource.sendMessage(regNo, m.s, m.m).catch(() => undefined);
      });
      const flushed = prev.map((m) => ({ ...m, queuedOffline: false }));
      storage.setSentMessages(flushed);
      showToast(t.syncedOutboxToast);
      return flushed;
    });

    return () => {
      cancelled = true;
    };
  }, [isOffline, logged, role, regNo]);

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
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
  }

  async function loadParentStudent(verifiedReg: string) {
    setRole('parent');
    storage.setRole('parent');
    setRegNo(verifiedReg);
    storage.setRegNo(verifiedReg);
    setLogged(true);
    storage.setLogged(true);
    setActiveTab('home');

    try {
      const freshData = await parentDataSource.fetchPortalData(verifiedReg);
      setPortalData(freshData);
      storage.setDataset(freshData);
      const freshSnap = buildSnapshot(freshData);
      setSnapshot(freshSnap);
      storage.setSnapshot(freshSnap);
      setAlerts(freshData.initialAlerts);
      storage.setAlerts(freshData.initialAlerts);
    } catch {
      // Keep cached data if fetch fails
    }
  }

  function handleTeacherSuccess() {
    setRole('teacher');
    storage.setRole('teacher');
    setLogged(true);
    storage.setLogged(true);
    setActiveTab('admin');
  }

  function handleLogout() {
    setLogged(false);
    storage.setLogged(false);
    setIslandExpanded(false);
    setActiveTab('home');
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

    if (!isOffline) {
      parentDataSource.sendMessage(regNo, subjectIndex, text).catch(() => undefined);
    }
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

  const showDynamicIsland = toastVisible;

  return (
    <div className="app">
      <DynamicIsland
        lang={lang}
        logged={false}
        expanded={islandExpanded}
        toastText={toastMsg}
        toastVisible={toastVisible}
        alerts={alerts}
        onToggleExpand={() => setIslandExpanded((v) => !v)}
        onClose={() => setIslandExpanded(false)}
        onMarkAllRead={handleMarkAllAlertsRead}
        onSelectAlert={handleSelectAlert}
        onNavigate={handleNavigate}
      />

      <Header
        lang={lang}
        collegeName={portalData.college}
        onChangeLang={setLang}
        theme={theme}
        onCycleTheme={handleCycleTheme}
        hasDynamicIsland={showDynamicIsland}
      />

      <main className={tamClass}>
        {!logged ? (
          <LoginView
            lang={lang}
            initialUsername={regNo}
            onAuthenticateParent={(u, p) =>
              parentDataSource.authenticateParent(u, p)
            }
            onAuthenticateTeacher={(u, p) =>
              parentDataSource.authenticateTeacher(u, p)
            }
            onParentSuccess={loadParentStudent}
            onTeacherSuccess={handleTeacherSuccess}
          />
        ) : role === 'teacher' && activeTab === 'admin' ? (
          <>
            <TeacherAdminView
              lang={lang}
              onPreviewAsParent={loadParentStudent}
              onNotify={showToast}
            />
            <div className="footer-meta">
              <button
                type="button"
                className={`btn soft ${tamClass}`}
                onClick={handleLogout}
              >
                {t.logout}
              </button>
            </div>
          </>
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

            {activeTab !== 'home' && (
              <div className="subpage-bar">
                <button
                  type="button"
                  className={`back-pill-btn ${tamClass}`}
                  onClick={() => handleNavigate('home')}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  {t.backToHome}
                </button>
              </div>
            )}

            {activeTab === 'home' && (
              <HomeView
                lang={lang}
                portalData={portalData}
                snapshot={snapshot}
                alerts={alerts}
                onNavigate={handleNavigate}
              />
            )}
            {activeTab === 'marks' && (
              <MarksView
                lang={lang}
                portalData={portalData}
                snapshot={snapshot}
              />
            )}
            {activeTab === 'att' && (
              <AttendanceView
                lang={lang}
                portalData={portalData}
                snapshot={snapshot}
              />
            )}
            {activeTab === 'cgpa' && (
              <CgpaSummaryCard lang={lang} semesters={snapshot.semesters} subjects={snapshot.subjects} />
            )}
            {activeTab === 'backlogs' && (
              <ArrearsCard lang={lang} arrears={snapshot.arrears} />
            )}
            {activeTab === 'exams' && (
              <EventsView lang={lang} portalData={portalData} />
            )}
            {activeTab === 'ptm' && <PtmView lang={lang} portalData={portalData} />}
            {activeTab === 'calendar' && (
              <CalendarView
                lang={lang}
                portalData={portalData}
                snapshot={snapshot}
              />
            )}
            {activeTab === 'alerts' && (
              <AlertsView
                lang={lang}
                alerts={alerts}
                onMarkAllRead={handleMarkAllAlertsRead}
                onSelectAlert={handleSelectAlert}
                onNavigate={handleNavigate}
              />
            )}
            {activeTab === 'feedback' && (
              <FeedbackView
                lang={lang}
                isOffline={isOffline}
                portalData={portalData}
                alerts={alerts}
                sentMessages={sentMessages}
                onSendMessage={handleSendMessage}
                onNotify={showToast}
              />
            )}
            {activeTab === 'contacts' && (
              <MessagesView lang={lang} portalData={portalData} />
            )}

            <div className="footer-meta">
              <button
                type="button"
                className={`btn soft ${tamClass}`}
                onClick={handleLogout}
              >
                {t.logout}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
