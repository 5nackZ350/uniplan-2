import { useState } from "react";
import { Camera, GraduationCap, Pencil, Save, UserRound } from "lucide-react";
import { useSearchParams } from "react-router-dom";

export default function Profile({ profile, onSave }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const editing = searchParams.get("edit") === "1";

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handlePicture(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 2 * 1024 * 1024) {
      window.alert("Choose an image smaller than 2 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update("picture", String(reader.result));
    reader.readAsDataURL(file);
  }

  async function submit(event) {
    event.preventDefault();
    const next = { ...form, name: form.name.trim() || "Student" };
    setSaving(true);
    setError("");
    try {
      await onSave(next);
      setForm(next);
      setSearchParams({});
    } catch (err) {
      setError(err.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">Workspace <span aria-hidden="true">›</span> Student Profile</div></header>
      <section className="profile-page dashboard-content">
        <div className="page-heading">
          <div><p className="section-kicker">YOUR WORKSPACE</p><h1>Student Profile</h1><p className="page-subtitle">Your account details are saved to your student account.</p></div>
          {!editing && <button className="primary-button" onClick={() => setSearchParams({ edit: "1" })}><Pencil size={15} /> Edit Profile</button>}
        </div>

        {editing ? (
          <form className="profile-form settings-panel" onSubmit={submit}>
            {error && <p className="subjects-error" role="alert">{error}</p>}
            <div className="profile-picture-editor">
              {form.picture ? <img src={form.picture} alt="Profile preview" /> : <span>{form.name.trim().charAt(0).toUpperCase() || "S"}</span>}
              <label className="profile-picture-label"><Camera size={15} /> Choose profile picture<input type="file" accept="image/*" onChange={handlePicture} /></label>
              {form.picture && <button type="button" className="profile-remove-picture" onClick={() => update("picture", "")}>Remove picture</button>}
            </div>
            <label htmlFor="profile-name">Name</label><input id="profile-name" maxLength="80" value={form.name} onChange={(event) => update("name", event.target.value)} required />
            <label htmlFor="profile-university">University</label><input id="profile-university" maxLength="120" value={form.university} onChange={(event) => update("university", event.target.value)} placeholder="Your university" />
            <label htmlFor="profile-faculty">Faculty</label><input id="profile-faculty" maxLength="120" value={form.faculty} onChange={(event) => update("faculty", event.target.value)} placeholder="Your faculty" />
            <label htmlFor="profile-major">Major</label><input id="profile-major" maxLength="120" value={form.major} onChange={(event) => update("major", event.target.value)} placeholder="Your major" />
            <div className="profile-form-actions"><button type="submit" className="primary-button" disabled={saving}><Save size={15} /> {saving ? "Saving…" : "Save Profile"}</button><button type="button" className="profile-cancel-button" disabled={saving} onClick={() => { setForm(profile); setSearchParams({}); }}>Cancel</button></div>
          </form>
        ) : (
          <article className="profile-card">
            <div className="profile-card-avatar">{profile.picture ? <img src={profile.picture} alt="" /> : profile.name.trim().charAt(0).toUpperCase() || "S"}</div>
            <div className="profile-card-content"><h2>{profile.name || "Student"}</h2><p className="profile-major"><GraduationCap size={16} /> {profile.major || "Major not set"}</p><dl>
              <div><dt>University</dt><dd>{profile.university || "Not set"}</dd></div>
              <div><dt>Faculty</dt><dd>{profile.faculty || "Not set"}</dd></div>
              <div><dt>Major</dt><dd>{profile.major || "Not set"}</dd></div>
            </dl><p className="profile-local-note"><UserRound size={15} /> Name and academic details are saved to your account. Your profile picture stays on this device.</p></div>
          </article>
        )}
      </section>
    </main>
  );
}
