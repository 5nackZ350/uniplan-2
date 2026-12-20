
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
  GraduationCap,
  Sparkles,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import "./App.css";
import Subjects from "./pages/Subjects";
import Assignments from "./pages/Assignments";
import StudyPlanner from "./pages/StudyPlanner";
import { getAssignments, getSubjects } from "./services/api";
import ProfilePage from "./pages/Profile";
import { readProfile } from "./profileStorage";

function Sidebar({ profile }) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const navigation = [
    { name: "Overview", path: "/", icon: LayoutDashboard },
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
            end={path === "/"}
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

        <div className="profile-menu-anchor">
          {profileMenuOpen && <div className="profile-menu" role="menu" aria-label="Student profile menu">
            <NavLink role="menuitem" to="/profile" onClick={() => setProfileMenuOpen(false)}>View Profile</NavLink>
            <NavLink role="menuitem" to="/profile?edit=1" onClick={() => setProfileMenuOpen(false)}>Edit Profile</NavLink>
            <NavLink role="menuitem" to="/settings" onClick={() => setProfileMenuOpen(false)}>Account Settings</NavLink>
          </div>}
          <button className="profile profile-trigger" type="button" aria-haspopup="menu" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen((open) => !open)} onKeyDown={(event) => { if (event.key === "Escape") setProfileMenuOpen(false); }}>
            <span className="avatar">{profile.picture ? <img src={profile.picture} alt="" /> : (profile.name || "Student").trim().charAt(0).toUpperCase() || "S"}</span>
            <span className="profile-info"><strong>{profile.name || "Student"}</strong><span>{profile.major || "Student profile"}</span></span>
            <MoreHorizontal size={18} className="profile-more" />
          </button>
        </div>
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getAssignments(), getSubjects()])
      .then(([assignmentData, subjectData]) => {
        setAssignments(assignmentData);
        setSubjects(subjectData);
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
          <div className="top-avatar">S</div>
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

            <div className="dashboard-productivity"><span>Assignment completion</span><strong>{loading ? "—" : `${completion}%`}</strong><div className="dashboard-completion-track"><span style={{ width: `${completion}%` }} /></div><small>{completed.length} of {assignments.length} assignments completed</small></div>

            <button
              className="secondary-button full-button"
              onClick={() => window.location.href = "/planner"}
            >
              Open study planner <ArrowUpRight size={15} />
            </button>
          </div>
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
          <div className="top-avatar">S</div>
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

function App() {
  const [profile, setProfile] = useState(readProfile);

  function saveProfile(nextProfile) {
    localStorage.setItem("uniplan-profile", JSON.stringify(nextProfile));
    setProfile(nextProfile);
  }

  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar profile={profile} />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/assignments" element={<Assignments />} />
        <Route path="/subjects" element={<Subjects />} />
        <Route path="/planner" element={<StudyPlanner />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={<ProfilePage profile={profile} onSave={saveProfile} />} />
      </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
