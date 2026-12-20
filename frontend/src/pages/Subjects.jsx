
import { useEffect, useState } from "react";
import { Plus, BookOpen, X, Trash2, GraduationCap, Pencil } from "lucide-react";
import {
  getSubjects,
  addSubject,
  deleteSubject,
  updateSubject,
} from "../services/api";

export default function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [semester, setSemester] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadSubjects() {
    try {
      const data = await getSubjects();
      setSubjects(data);
      setError("");
    } catch {
      setError("Unable to load subjects. Check your Flask server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // The async loader updates state when the API request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSubjects();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!name.trim()) return;

    setSaving(true);
    setError("");

    try {
      const created = await addSubject({
        name: name.trim(),
        code: code.trim() || null,
        semester: semester ? Number(semester) : null,
      });

      setSubjects((current) => [...current, created]);
      setName("");
      setCode("");
      setSemester("");
      setShowModal(false);
    } catch {
      setError("Could not create subject. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this subject?")) return;

    try {
      await deleteSubject(id);
      setSubjects((current) =>
        current.filter((subject) => subject.id !== id)
      );
    } catch (err) {
      setError(err.message || "Could not delete subject.");
    }
  }
  async function handleEdit(e) {
  e.preventDefault();
  setSaving(true);
  setError("");

  try {
    const updated = await updateSubject(editingId, {
      name: name.trim(),
      code: code.trim() || null,
      semester: semester ? Number(semester) : null,
    });

    setSubjects((current) =>
      current.map((subject) =>
        subject.id === editingId ? updated : subject
      )
    );

    setEditingId(null);
    setName("");
    setCode("");
    setSemester("");
    setShowModal(false);
    setError("");
  } catch (err) {
    setError(err.message || "Could not update subject.");
  } finally {
    setSaving(false);
  }
}

  return (
    <main className="main-content">
      <header className="topbar">
        <div className="breadcrumb">
          Workspace <span>›</span> Subjects
        </div>
      </header>

      <section className="subjects-page">
        <div className="subjects-heading">
          <div>
            <p className="eyebrow">ACADEMIC ORGANISATION</p>
            <h1>My Subjects</h1>
            <p className="subjects-subtitle">
              Keep all your courses organised in one place.
            </p>
          </div>

          <button
            className="add-subject-button"
            onClick={() => setShowModal(true)}
          >
            <Plus size={18} />
            Add Subject
          </button>
        </div>

        <div className="subject-summary">
          <div className="summary-icon">
            <GraduationCap size={23} />
          </div>
          <div>
            <h3>{subjects.length}</h3>
            <p>Registered Subjects</p>
          </div>
        </div>

        {error && <p className="subjects-error">{error}</p>}

        {loading ? (
          <p className="subjects-message">Loading subjects...</p>
        ) : subjects.length === 0 ? (
          <div className="subjects-empty">
            <BookOpen size={36} />
            <h3>No subjects yet</h3>
            <p>Start by adding your first academic subject.</p>
            <button
              className="add-subject-button"
              onClick={() => setShowModal(true)}
            >
              <Plus size={17} /> Add your first subject
            </button>
          </div>
        ) : (
          <div className="subjects-grid">
            {subjects.map((subject) => (
              <article className="subject-card" key={subject.id}>
  <div className="subject-card-top">
    <div className="subject-icon">
      <BookOpen size={21} />
    </div>

    <div className="subject-card-actions">
      <button
        className="edit-subject-button"
        onClick={() => {
          setEditingId(subject.id);
          setName(subject.name);
          setCode(subject.code || "");
          setSemester(subject.semester || "");
          setShowModal(true);
        }}
        title="Edit subject"
      >
        <Pencil size={17} />
      </button>

      <button
        className="delete-subject-button"
        onClick={() => handleDelete(subject.id)}
        title="Delete subject"
      >
        <Trash2 size={17} />
      </button>
    </div>
  </div>

  <h3>{subject.name}</h3>

  <p className="subject-code">
    {subject.code || "No course code"}
  </p>

  <div className="subject-card-footer">
    <div className="subject-card-meta">
      <span>
        {subject.semester
          ? `Semester ${subject.semester}`
          : "Semester not set"}
      </span>

      <span>
        {subject.assignment_count || 0} assignments
      </span>
    </div>
  </div>
</article>
            ))}
          </div>
        )}
      </section>

      {showModal && (
        <div
          className="subject-modal-overlay"
          onClick={() => setShowModal(false)}
        >
          <div
            className="subject-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h2>{editingId ? "Edit subject" : "Add a subject"}</h2>
                <p>Enter your course information below.</p>
              </div>

              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={editingId ? handleEdit : handleSubmit}>
              <label>Subject name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Linear Algebra"
                required
              />

              <label>Subject code</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. MAT101"
              />

              <label>Semester</label>
              <input
                type="number"
                min="1"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="e.g. 1"
              />

              <button
                type="submit"
                className="add-subject-button modal-submit"
                disabled={saving}
              >
                {saving ? "Saving..." : editingId ? "Save Changes" : "Create Subject"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
