
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  CalendarDays,
  Settings,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  Clock3,
  CheckCircle2,
  MoreHorizontal,
  LogOut,
  GraduationCap,
  Sparkles,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

import { BrowserRouter, Routes, Route, NavLink, useLocation, Navigate, useNavigate } from "react-router-dom";
import "./App.css";
import Subjects from "./pages/Subjects";
import Assignments from "./pages/Assignments";
import StudyPlanner from "./pages/StudyPlanner";
import { getAssignments, getStudyPlans, getSubjects } from "./services/api";
import ProfilePage from "./pages/Profile";
import { readProfile } from "./profileStorage";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { AuthProvider } from "./auth/AuthContext";
import { useAuth } from "./auth/useAuth";

function initials(name = "Student") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "S";
}

function AccountMenu({ variant = "top", picture = "" }) {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    try { await signOut(); } catch { /* Clear the local signed-in state even if the request fails. */ }
    setOpen(false);
    navigate("/", { replace: true });
  }

  const avatar = picture ? <img src={picture} alt="" /> : initials(user?.name);
  return (
    <div className={variant === "sidebar" ? "profile-menu-anchor" : "top-account-anchor"}>
      {open && <div className="profile-menu account-dropdown" role="menu" aria-label="Account menu">
        <div className="account-menu-identity"><strong>{user?.name}</strong><span>{user?.email}</span></div>
        <NavLink role="menuitem" to="/profile" onClick={() => setOpen(false)}>View profile</NavLink>
        <NavLink role="menuitem" to="/profile?edit=1" onClick={() => setOpen(false)}>Edit profile</NavLink>
        <NavLink role="menuitem" to="/settings" onClick={() => setOpen(false)}>Account settings</NavLink>
        <button role="menuitem" className="account-signout" type="button" onClick={handleSignOut}><LogOut size={14} /> Sign out</button>
      </div>}
      <button
        className={variant === "sidebar" ? "profile profile-trigger" : "top-account-trigger"}
        type="button"
        aria-label="Open account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
      >
        <span className="avatar">{avatar}</span>
        {variant === "sidebar" && <span className="profile-info"><strong>{user?.name || "Student"}</strong><span>{user?.major || "Student account"}</span></span>}
        {variant === "sidebar" && <span className="account-mobile-label">Account</span>}
        {variant === "sidebar" && <MoreHorizontal size={18} className="profile-more" />}
      </button>
    </div>
  );
}

function Sidebar({ picture }) {
  const navigation = [
    { name: "Overview", path: "/dashboard", icon: LayoutDashboard },
    { name: "Assignments", path: "/assignments", icon: ClipboardList },
    { name: "Subjects", path: "/subjects", icon: BookOpen },
    { name: "Study Planner", path: "/planner", icon: CalendarDays },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">U</div>
        <span>uniplan<span className="brand-dot">.</span></span>
      </div>

      <div className="workspace-label">WORKSPACE</div>

      <nav className="navigation">
        {navigation.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <Icon size={17} strokeWidth={1.8} />
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <NavLink to="/settings" className="nav-link">
          <Settings size={17} />
          <span>Settings</span>
        </NavLink>

        <AccountMenu variant="sidebar" picture={picture} />
      </div>
    </aside>
  );
}

function StatCard({ icon: Icon, label, value, description }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <Icon size={17} />
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-description">{description}</div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={21} />
      </div>
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  );
}

function Dashboard() {
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [studyPlans, setStudyPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getAssignments(), getSubjects(), getStudyPlans()])
      .then(([assignmentData, subjectData, studyPlanData]) => {
        setAssignments(assignmentData);
        setSubjects(subjectData);
        setStudyPlans(studyPlanData);
      })
      .catch((err) => setError(err.message || "Unable to load dashboard data."))
      .finally(() => setLoading(false));
  }, []);
  const pending = assignments.filter((item) => item.status === "pending");
  const completed = assignments.filter((item) => item.status === "completed");
  const currentDate = new Date();
  const today = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(currentDate.getDate()).padStart(2, "0")}`;
  const overdue = assignments.filter((item) => item.status !== "completed" && item.deadline < today);
  const upcoming = assignments.filter((item) => item.status !== "completed" && item.deadline >= today).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 5);
  const completion = assignments.length ? Math.round(completed.length / assignments.length * 100) : 0;
  const latestPlan = studyPlans[0] || null;
  const plannedHours = latestPlan ? latestPlan.sessions.reduce((sum, session) => sum + Number(session.hours), 0) : 0;
  const availablePlanHours = latestPlan ? Object.values(latestPlan.availability).reduce((sum, hours) => sum + Number(hours), 0) : 0;
  const studyProgress = availablePlanHours > 0 ? Math.min(Math.round(plannedHours / availablePlanHours * 100), 100) : 0;

  function activityDate(value) {
    if (!value) return "";
    return new Date(value).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return (
    <main className="main-content">
      <header className="topbar">
        <div className="breadcrumb">
          Workspace <ChevronRight size={13} /> Overview
        </div>

        <div className="topbar-actions">
          <button className="icon-button" aria-label="Search">
            <Search size={18} />
          </button>
          <button className="icon-button" aria-label="Notifications">
            <Bell size={18} />
          </button>
          <AccountMenu variant="top" />
        </div>
      </header>

      <div className="dashboard-content">
        <section className="page-heading">
          <div>
            <p className="section-kicker">YOUR ACADEMIC SPACE</p>
            <h1>Overview</h1>
            <p className="page-subtitle">
              Everything you need to stay on top of your semester.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={() => window.location.href = "/assignments"}
          >
            <Plus size={16} />
            New assignment
          </button>
        </section>

        <section className="welcome-banner">
          <div className="welcome-content">
            <div className="welcome-tag">
              <Sparkles size={13} /> YOUR WORKSPACE
            </div>
            <h2>Make this semester count.</h2>
            <p>
              Organize your workload, manage your deadlines,
              and study with purpose.
            </p>
          </div>
          <div className="welcome-decoration">
            <GraduationCap size={72} strokeWidth={1} />
          </div>
        </section>

        <section className="stats-grid">
          <StatCard
            icon={ClipboardList}
            label="Total assignments"
            value={loading ? "—" : assignments.length}
            description="Across all subjects"
          />
          <StatCard
            icon={Clock3}
            label="Pending tasks"
            value={loading ? "—" : pending.length}
            description="Waiting for completion"
          />
          <StatCard
            icon={BookOpen}
            label="Subjects"
            value={loading ? "—" : subjects.length}
            description="Your current courses"
          />
          <StatCard
            icon={CheckCircle2}
            label="Completed"
            value={loading ? "—" : completed.length}
            description="Tasks finished"
          />
          <StatCard icon={AlertCircle} label="Overdue" value={loading ? "—" : overdue.length} description="Pending past deadline" />
        </section>

        <section className="dashboard-grid">
          <div className="content-panel assignments-panel">
            <div className="panel-header">
              <div>
                <h3>Upcoming assignments</h3>
                <p>Your next academic deadlines</p>
              </div>
              <button
                className="text-button"
                onClick={() => window.location.href = "/assignments"}
              >
                View all <ArrowUpRight size={14} />
              </button>
            </div>

            {error ? <p className="dashboard-error" role="alert">{error}</p> : loading ? <p className="dashboard-loading">Loading assignments…</p> : upcoming.length === 0 ? (
              <EmptyState icon={ClipboardList} title={assignments.length ? "No upcoming deadlines" : "No assignments yet"} description={assignments.length ? "You have no open assignments with upcoming deadlines." : "Add an assignment to see your deadlines here."} />
            ) : (
              <div className="dashboard-upcoming-list">{upcoming.map((item) => (
                <article className="dashboard-upcoming-item" key={item.id}>
                  <div className="dashboard-upcoming-copy"><strong>{item.title}</strong><span>{item.subject || "No subject"} · Due {item.deadline}</span></div>
                  <div className="dashboard-upcoming-meta">{item.deadline < today && <span className="dashboard-overdue">Overdue</span>}<span className={`status-badge ${item.status}`}>{item.status.replace("_", " ")}</span></div>
                </article>
              ))}</div>
            )}
            {!loading && overdue.length > 0 && <p className="dashboard-overdue-note">{overdue.length} pending {overdue.length === 1 ? "assignment is" : "assignments are"} past the deadline.</p>}
          </div>

          <div className="content-panel">
            <div className="panel-header">
              <div>
                <h3>Study planner</h3>
                <p>Your weekly study schedule</p>
              </div>
              <CalendarDays size={17} className="panel-icon" />
            </div>

            <div className="dashboard-productivity">
              <span>Assignment completion</span>
              <strong>{loading ? "—" : `${completion}%`}</strong>
              <div className="dashboard-completion-track" role="progressbar" aria-label="Assignment completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow={completion}><span style={{ width: `${completion}%` }} /></div>
              <small>{completed.length} of {assignments.length} assignments completed</small>
            </div>

            <div className="dashboard-productivity dashboard-study-progress">
              <span>Latest study plan</span>
              {loading ? <strong>—</strong> : latestPlan ? <>
                <strong>{studyProgress}%</strong>
                <div className="dashboard-completion-track" role="progressbar" aria-label="Available study hours scheduled" aria-valuemin="0" aria-valuemax="100" aria-valuenow={studyProgress}><span style={{ width: `${studyProgress}%` }} /></div>
                <small>{plannedHours.toFixed(1)} of {availablePlanHours.toFixed(1)} available hours planned</small>
              </> : <p className="dashboard-no-plan">Generate a study plan to see how your schedule uses your available time.</p>}
            </div>

            <button
              className="secondary-button full-button"
              onClick={() => window.location.href = "/planner"}
            >
              Open study planner <ArrowUpRight size={15} />
            </button>
          </div>
        </section>

        <section className="content-panel dashboard-activity-panel" aria-labelledby="recent-activity-heading">
          <div className="panel-header">
            <div><h3 id="recent-activity-heading">Recent study plans</h3><p>Your latest plans saved to this account</p></div>
            <button className="text-button" onClick={() => window.location.href = "/planner"}>Open planner <ArrowUpRight size={14} /></button>
          </div>
          {loading ? <p className="dashboard-loading">Loading recent activity…</p> : studyPlans.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No study plans yet" description="Generate a plan and it will appear here for your account." />
          ) : (
            <div className="dashboard-activity-list">
              {studyPlans.slice(0, 4).map((plan) => {
                const hours = plan.sessions.reduce((sum, session) => sum + Number(session.hours), 0);
                return <article className="dashboard-activity-item" key={plan.id}>
                  <span className="dashboard-activity-icon"><CalendarDays size={17} /></span>
                  <div className="dashboard-activity-copy"><strong>Study plan generated</strong><span>{activityDate(plan.created_at)} · {plan.sessions.length} {plan.sessions.length === 1 ? "session" : "sessions"} · {hours.toFixed(1)} hours scheduled</span></div>
                  <ArrowUpRight size={15} className="dashboard-activity-arrow" />
                </article>;
              })}
            </div>
          )}
        </section>

        <section className="dashboard-quick-actions" aria-label="Quick actions">
          <button className="secondary-button" onClick={() => window.location.href = "/assignments"}><Plus size={15} /> Add an assignment</button>
          <button className="secondary-button" onClick={() => window.location.href = "/subjects"}><Plus size={15} /> Add a subject</button>
          <button className="secondary-button" onClick={() => window.location.href = "/planner"}><CalendarDays size={15} /> Open study planner</button>
        </section>

        <footer className="dashboard-footer">
          <span>UniPlan 2.0</span>
          <span>Built for better academic planning.</span>
        </footer>
      </div>
    </main>
  );
}

function SettingsPage() {
  const [dailyHours, setDailyHours] = useState(() => {
    try { return Number(JSON.parse(localStorage.getItem("uniplan-settings") || "{}").dailyHours ?? 3); }
    catch { return 3; }
  });
  const [preferredTime, setPreferredTime] = useState(() => {
    try { return JSON.parse(localStorage.getItem("uniplan-settings") || "{}").preferredTime || "Flexible"; }
    catch { return "Flexible"; }
  });
  const [saved, setSaved] = useState(false);

  function saveSettings(event) {
    event.preventDefault();
    localStorage.setItem("uniplan-settings", JSON.stringify({ dailyHours: Number(dailyHours), preferredTime }));
    setSaved(true);
  }

  return (
    <main className="main-content">
      <header className="topbar">
        <div className="breadcrumb">
          Workspace <ChevronRight size={13} /> Settings
        </div>
        <div className="topbar-actions">
          <button className="icon-button"><Search size={18} /></button>
          <button className="icon-button"><Bell size={18} /></button>
          <AccountMenu variant="top" />
        </div>
      </header>

      <div className="dashboard-content">
        <section className="page-heading">
          <div>
            <p className="section-kicker">YOUR WORKSPACE</p>
            <h1>Settings</h1>
            <p className="page-subtitle">Set the defaults used by your study planner.</p>
          </div>
        </section>

        <form className="settings-panel" onSubmit={saveSettings}>
          <label htmlFor="default-daily-hours">Default daily study availability</label>
          <p>Used when you first open the Study Planner. You can still change each day there.</p>
          <div className="settings-controls">
            <input id="default-daily-hours" type="number" min="0" max="24" step="0.5" value={dailyHours} onChange={(event) => { setDailyHours(event.target.value); setSaved(false); }} />
            <span>hours per day</span>
          </div>
          <label htmlFor="preferred-study-time">Preferred study time</label>
          <select id="preferred-study-time" value={preferredTime} onChange={(event) => { setPreferredTime(event.target.value); setSaved(false); }}>
            <option>Flexible</option><option>Morning</option><option>Afternoon</option><option>Evening</option>
          </select>
          <button className="primary-button" type="submit">Save settings</button>
          {saved && <p className="settings-saved" role="status">Settings saved on this device.</p>}
          <p className="settings-about">UniPlan 2.0 · Academic planning workspace</p>
        </form>
      </div>
    </main>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="auth-loading" role="status">Loading your workspace…</div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function AppRoutes({ picture, onSaveProfile }) {
  const location = useLocation();
  const { user, loading } = useAuth();
  const isPublicRoute = ["/", "/login", "/register"].includes(location.pathname);

  return (
    <div className={`app-layout ${isPublicRoute ? "public-layout" : ""}`}>
      {!isPublicRoute && !loading && user && <Sidebar picture={picture} />}
      <Routes>
        <Route path="/" element={loading ? <div className="auth-loading" role="status">Loading UniPlan…</div> : user ? <Navigate to="/dashboard" replace /> : <Landing />} />
        <Route path="/login" element={loading ? <div className="auth-loading" role="status">Loading UniPlan…</div> : user ? <Navigate to="/dashboard" replace /> : <Login />} />
        <Route path="/register" element={loading ? <div className="auth-loading" role="status">Loading UniPlan…</div> : user ? <Navigate to="/dashboard" replace /> : <Register />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/assignments" element={<ProtectedRoute><Assignments /></ProtectedRoute>} />
        <Route path="/subjects" element={<ProtectedRoute><Subjects /></ProtectedRoute>} />
        <Route path="/planner" element={<ProtectedRoute><StudyPlanner /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage profile={{ ...user, picture }} onSave={onSaveProfile} /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to={user ? "/dashboard" : "/"} replace />} />
      </Routes>
    </div>
  );
}

function AuthenticatedApp() {
  const { updateProfile } = useAuth();
  const [picture, setPicture] = useState(() => readProfile().picture);

  async function saveProfile(nextProfile) {
    const updatedUser = await updateProfile({
      name: nextProfile.name,
      university: nextProfile.university,
      faculty: nextProfile.faculty,
      major: nextProfile.major,
    });
    const nextPicture = nextProfile.picture || "";
    localStorage.setItem("uniplan-profile", JSON.stringify({ picture: nextPicture }));
    setPicture(nextPicture);
    return updatedUser;
  }

  return <AppRoutes picture={picture} onSaveProfile={saveProfile} />;
}

function App() {

  return (
    <BrowserRouter>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
