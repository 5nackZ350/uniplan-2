import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function Register() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await signUp({
        full_name: form.fullName,
        email: form.email,
        password: form.password,
        confirm_password: form.confirmPassword,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create your account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page auth-register-page">
      <div className="auth-intro-panel">
        <Link className="public-brand" to="/" aria-label="UniPlan home"><span className="public-brand-mark">U</span><span>uniplan<span className="public-brand-dot">.</span></span></Link>
        <div><p className="public-eyebrow">START WITH A CLEAR PAGE</p><h1>Build a week<br />that works<br /><em>for you.</em></h1><p>A personal place for the courses, assignments and plans that matter to you.</p></div>
        <Link className="auth-back-link" to="/"><ArrowLeft size={15} /> Back to UniPlan</Link>
      </div>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <p className="public-eyebrow">YOUR UNIPLAN WORKSPACE</p>
          <h2>Create your account</h2>
          <p className="auth-form-intro">Your next semester starts with a few details.</p>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <form className="auth-form" onSubmit={submit}>
            <label htmlFor="register-name">Full name</label>
            <input id="register-name" type="text" autoComplete="name" maxLength="80" value={form.fullName} onChange={(event) => update("fullName", event.target.value)} required />
            <label htmlFor="register-email">Email address</label>
            <input id="register-email" type="email" autoComplete="email" maxLength="320" value={form.email} onChange={(event) => update("email", event.target.value)} required />
            <label htmlFor="register-password">Password</label>
            <input id="register-password" type="password" autoComplete="new-password" minLength="8" maxLength="128" value={form.password} onChange={(event) => update("password", event.target.value)} required />
            <label htmlFor="register-confirm">Confirm password</label>
            <input id="register-confirm" type="password" autoComplete="new-password" minLength="8" maxLength="128" value={form.confirmPassword} onChange={(event) => update("confirmPassword", event.target.value)} required />
            <button className="public-primary-cta auth-submit" type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Create account"}<ArrowRight size={17} /></button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
        </div>
      </section>
    </main>
  );
}
