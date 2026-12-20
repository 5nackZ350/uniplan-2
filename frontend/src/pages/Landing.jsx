import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ClipboardList,
  Clock3,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";

const features = [
  {
    icon: ClipboardList,
    title: "Assignments, in order",
    text: "Keep deadlines, priorities and progress together, so the next step is clear.",
  },
  {
    icon: BookOpen,
    title: "A home for every subject",
    text: "Organize your courses and connect each piece of work to the right class.",
  },
  {
    icon: CalendarDays,
    title: "A plan that fits your week",
    text: "Turn upcoming deadlines and your available hours into a practical study plan.",
  },
  {
    icon: TrendingUp,
    title: "Progress you can see",
    text: "Get a quick read on what is finished, what is next and where your time goes.",
  },
];

export default function Landing() {
  return (
    <main className="public-page">
      <header className="public-nav">
        <Link className="public-brand" to="/" aria-label="UniPlan home">
          <span className="public-brand-mark">U</span>
          <span>uniplan<span className="public-brand-dot">.</span></span>
        </Link>
        <nav className="public-nav-links" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About</a>
        </nav>
        <div className="public-nav-actions">
          <Link className="public-login-link" to="/login">Log in</Link>
          <Link className="public-signup-link" to="/register">Create account</Link>
        </div>
      </header>

      <section className="public-hero" id="about">
        <div className="public-hero-copy">
          <p className="public-eyebrow"><span /> A calmer way to plan your semester</p>
          <h1>Your semester.<br /><em>Under control.</em></h1>
          <p className="public-hero-lede">
            Plan your assignments, organize your subjects and build a smarter
            study routine — all in one place.
          </p>
          <div className="public-hero-actions">
            <Link className="public-primary-cta" to="/register">Get started <ArrowRight size={17} /></Link>
            <a className="public-secondary-cta" href="#features">Explore features</a>
          </div>
          <p className="public-hero-note"><Check size={15} /> Your courses, deadlines and study time in one clear view.</p>
        </div>

        <div className="product-preview" aria-label="Preview of the UniPlan overview dashboard">
          <div className="preview-window-bar">
            <div className="preview-brand"><span>U</span> uniplan.</div>
            <span className="preview-avatar">A</span>
          </div>
          <div className="preview-body">
            <div className="preview-sidebar" aria-hidden="true">
              <span className="is-active"><CalendarDays size={14} /></span>
              <span><ClipboardList size={14} /></span>
              <span><BookOpen size={14} /></span>
            </div>
            <div className="preview-main">
              <p className="preview-kicker">MONDAY, 20 DECEMBER</p>
              <h2>Your week, at a glance.</h2>
              <div className="preview-stats">
                <div><small>Assignments</small><strong>08</strong></div>
                <div><small>Due this week</small><strong>03</strong></div>
                <div><small>Study hours</small><strong>12.5</strong></div>
              </div>
              <div className="preview-agenda-head"><strong>Coming up</strong><span>This week</span></div>
              <div className="preview-agenda-item"><i className="preview-dot orange" /><div><strong>Research paper draft</strong><small>Writing seminar · Tomorrow</small></div><span className="preview-priority">HIGH</span></div>
              <div className="preview-agenda-item"><i className="preview-dot green" /><div><strong>Problem set 04</strong><small>Linear algebra · Thu, 22 Dec</small></div><span className="preview-priority muted">MED</span></div>
              <div className="preview-plan">
                <div className="preview-plan-top"><span><Clock3 size={14} /> TODAY'S STUDY PLAN</span><strong>3.5 / 5 hrs</strong></div>
                <div className="preview-plan-track"><span /></div>
                <small>2 sessions planned · 70% of your daily goal</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="public-proof-row" aria-label="UniPlan benefits">
        <span>Made for the moving parts of student life</span>
        <div><Check size={15} /> Clear deadlines</div>
        <div><Check size={15} /> Flexible study time</div>
        <div><Check size={15} /> One semester at a time</div>
      </section>

      <section className="public-section public-features" id="features">
        <div className="public-section-heading">
          <p className="public-eyebrow">THE WORK, MADE CLEAR</p>
          <h2>One thoughtful system<br />for the whole semester.</h2>
          <p>Keep the details close, without letting them take over your day.</p>
        </div>
        <div className="public-feature-grid">
          {features.map(({ icon: Icon, title, text }, index) => (
            <article className="public-feature" key={title}>
              <span className="public-feature-number">0{index + 1}</span>
              <div className="public-feature-icon"><Icon size={20} strokeWidth={1.7} /></div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-how" id="how-it-works">
        <div className="public-section-heading">
          <p className="public-eyebrow">A SIMPLE START</p>
          <h2>From scattered to<br />steady in three steps.</h2>
        </div>
        <ol className="public-steps">
          <li><span>01</span><div><h3>Create your account</h3><p>Set up a private workspace for your academic life.</p></div></li>
          <li><span>02</span><div><h3>Add subjects and assignments</h3><p>Bring in your courses, deadlines and estimated effort.</p></div></li>
          <li><span>03</span><div><h3>Make a plan and keep moving</h3><p>Use your available time to make a realistic weekly schedule.</p></div></li>
        </ol>
      </section>

      <section className="public-final-cta">
        <div><p className="public-eyebrow">MAKE ROOM FOR THE WORK THAT MATTERS</p><h2>A little structure.<br />A lot more headspace.</h2></div>
        <Link className="public-primary-cta" to="/register">Start planning <ArrowRight size={17} /></Link>
      </section>

      <footer className="public-footer">
        <Link className="public-brand" to="/" aria-label="UniPlan home"><span className="public-brand-mark">U</span><span>uniplan<span className="public-brand-dot">.</span></span></Link>
        <p>A clearer way to plan your academic week.</p>
        <nav aria-label="Footer navigation"><a href="#features">Features</a><a href="#how-it-works">How it works</a><Link to="/login">Log in</Link></nav>
        <small>© {new Date().getFullYear()} UniPlan</small>
      </footer>
    </main>
  );
}
