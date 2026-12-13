// Root: wires the App controller to the views.
import { useAppController } from "./controllers/useAppController";
import Sidebar from "./views/components/Sidebar";
import TopBar from "./views/components/TopBar";
import PostModal from "./views/components/PostModal";
import FeedbackDialog from "./views/components/FeedbackDialog";
import LoginPage from "./views/pages/LoginPage";
import HomePage from "./views/pages/HomePage";
import ExplorePage from "./views/pages/ExplorePage";
import CreatePage from "./views/pages/CreatePage";
import StreakPage from "./views/pages/StreakPage";
import AdminPage from "./views/pages/AdminPage";

export default function App() {
  const app = useAppController();
  const { me, stats, view, go } = app;

  if (me === undefined) return <div className="boot">Loading…</div>;
  if (!me) return <LoginPage onLogin={app.setMe} />;

  const common = { me, stats, go, openPost: app.setModal };

  return (
    <div className="app">
      <Sidebar view={view} go={go} admin={me.is_admin} onFeedback={() => app.setFeedbackOpen(true)} />
      <div className="main">
        <TopBar me={me} stats={stats} onStreak={() => go("streak")} q={app.q} onSearch={app.onSearch} searchRef={app.searchRef}
          onCreate={() => go("create", { kind: "solution" })} onLogout={app.logout} />
        <div className="content">
          {view === "home" && <HomePage {...common} title="home" />}
          {view === "discussions" && <HomePage {...common} title="discussions" />}
          {view === "bookmarks" && <HomePage {...common} title="bookmarks" />}
          {view === "explore" && <ExplorePage {...common} q={app.q} tag={app.tag} setTag={app.setTag} />}
          {view === "create" && <CreatePage {...common} kind={app.kind} onDone={app.onPostCreated} />}
          {view === "streak" && <StreakPage {...common} />}
          {view === "admin" && me.is_admin && <AdminPage />}
        </div>
      </div>
      {app.feedbackOpen && <FeedbackDialog me={me} view={view} onClose={() => app.setFeedbackOpen(false)} />}
      {app.modal && <PostModal post={app.modal} me={me} onClose={() => app.setModal(null)} onDeleted={app.onModalPostDeleted} />}
    </div>
  );
}
