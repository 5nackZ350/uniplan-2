import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signIn({ email, password });
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to log in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-intro-panel">
        <Link className="public-brand" to="/" aria-label="UniPlan home"><span className="public-brand-mark">U</span><span>uniplan<span className="public-brand-dot">.</span></span></Link>
        <div><p className="public-eyebrow">YOUR WEEK, WITH ROOM TO THINK</p><h1>Make space<br />for your next<br /><em>good idea.</em></h1><p>Bring deadlines, subjects and study time into one steady rhythm.</p></div>
        <Link className="auth-back-link" to="/"><ArrowLeft size={15} /> Back to UniPlan</Link>
      </div>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <p className="public-eyebrow">WELCOME BACK</p>
          <h2>Log in to your account</h2>
          <p className="auth-form-intro">Pick up where you left off.</p>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <form className="auth-form" onSubmit={submit}>
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <label htmlFor="login-password">Password</label>
            <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button className="public-primary-cta auth-submit" type="submit" disabled={submitting}>{submitting ? "Logging in…" : "Log in"}<ArrowRight size={17} /></button>
          </form>
          <p className="auth-switch">New to UniPlan? <Link to="/register">Create an account</Link></p>
          <p className="auth-security-note">Your password is hashed on the server before it is stored.</p>
        </div>
      </section>
    </main>
  );
}
