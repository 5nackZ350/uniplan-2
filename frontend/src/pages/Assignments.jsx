
import { useEffect, useState } from "react";
import {
  Plus,
  ClipboardList,
  X,
  Trash2,
  Pencil,
  Clock,
  CalendarDays,
  CheckCircle2,
} from "lucide-react";

import {
  getAssignments,
  addAssignment,
  updateAssignment,
  deleteAssignment,
  getSubjects,
} from "../services/api";

export default function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const emptyForm = {
    title: "",
    subject_id: "",
    deadline: "",
    estimated_hours: "2",
    weight: "3",
    status: "pending",
  };

  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    try {
      const [assignmentData, subjectData] = await Promise.all([
        getAssignments(),
        getSubjects(),
      ]);

      setAssignments(assignmentData);
      setSubjects(subjectData);
      setError("");
    } catch {
      setError("Unable to load assignments. Check your Flask server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // The async loader updates state when the API request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, []);

  function openCreateModal() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  }

  function openEditModal(assignment) {
    setEditingId(assignment.id);

    setForm({
      title: assignment.title,
      subject_id: assignment.subject_id
        ? String(assignment.subject_id)
        : "",
      deadline: assignment.deadline,
      estimated_hours: String(assignment.estimated_hours),
      weight: String(assignment.weight),
      status: assignment.status,
    });

    setError("");
    setShowModal(true);
  }

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      title: form.title.trim(),
      subject_id: form.subject_id
        ? Number(form.subject_id)
        : null,
      deadline: form.deadline,
      estimated_hours: Number(form.estimated_hours),
      weight: Number(form.weight),
      status: form.status,
    };

    try {
      if (editingId) {
        const updated = await updateAssignment(editingId, payload);

        setAssignments((current) =>
          current.map((item) =>
            item.id === editingId ? updated : item
          )
        );
      } else {
        const created = await addAssignment(payload);

        setAssignments((current) =>
          [...current, created].sort(
            (a, b) => a.deadline.localeCompare(b.deadline)
          )
        );
      }

      setShowModal(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (err) {
      setError(err.message || "Could not save assignment.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this assignment?")) return;

    try {
      await deleteAssignment(id);
      setAssignments((current) =>
        current.filter((item) => item.id !== id)
      );
    } catch {
      setError("Could not delete assignment.");
    }
  }

  const filteredAssignments = assignments.filter((assignment) => {
    const matchesSearch =
      assignment.title.toLowerCase().includes(search.toLowerCase()) ||
      (assignment.subject || "").toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" || assignment.status === filter;

    return matchesSearch && matchesFilter;
  }).sort((a, b) => a.deadline.localeCompare(b.deadline) || Number(b.weight) - Number(a.weight));
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const completed = assignments.filter(
    (item) => item.status === "completed"
  ).length;

  const pending = assignments.filter(
    (item) => item.status === "pending"
  ).length;

  return (
    <main className="main-content">
      <header className="topbar">
        <div className="breadcrumb">
          Workspace <span>›</span> Assignments
        </div>
      </header>

      <section className="assignments-page">
        <div className="assignments-heading">
          <div>
            <p className="eyebrow">ACADEMIC ORGANISATION</p>
            <h1>My Assignments</h1>
            <p className="assignments-subtitle">
              Track deadlines, manage priorities and stay on top of your work.
            </p>
          </div>

          <button
            className="add-subject-button"
            onClick={openCreateModal}
          >
            <Plus size={18} />
            Add Assignment
          </button>
        </div>

        <div className="assignment-summary">
          <div className="assignment-stat">
            <ClipboardList size={21} />
            <div>
              <h3>{assignments.length}</h3>
              <p>Total assignments</p>
            </div>
          </div>

          <div className="assignment-stat">
            <Clock size={21} />
            <div>
              <h3>{pending}</h3>
              <p>Pending</p>
            </div>
          </div>

          <div className="assignment-stat">
            <CheckCircle2 size={21} />
            <div>
              <h3>{completed}</h3>
              <p>Completed</p>
            </div>
          </div>
        </div>

        {error && <p className="subjects-error">{error}</p>}

        <div className="assignment-toolbar">
          <input
            className="assignment-search"
            placeholder="Search assignments or subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {loading ? (
          <p className="subjects-message">Loading assignments...</p>
        ) : filteredAssignments.length === 0 ? (
          <div className="subjects-empty">
            <ClipboardList size={36} />
            <h3>No assignments found</h3>
            <p>Add an assignment to start tracking your work.</p>
            <button
              className="add-subject-button"
              onClick={openCreateModal}
            >
              <Plus size={17} /> Add Assignment
            </button>
          </div>
        ) : (
          <div className="assignments-grid">
            {filteredAssignments.map((assignment) => (
              <article className="assignment-card" key={assignment.id}>
                <div className="assignment-card-top">
                  <span className={`status-badge ${assignment.status}`}>
                    {assignment.status.replace("_", " ")}
                  </span>

                  <div className="subject-card-actions">
                    <button
                      className="edit-subject-button"
                      onClick={() => openEditModal(assignment)}
                      title="Edit assignment"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      className="delete-subject-button"
                      onClick={() => handleDelete(assignment.id)}
                      title="Delete assignment"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <h3>{assignment.title}</h3>

                <p className="assignment-subject">
                  {assignment.subject || "No subject assigned"}
                </p>

                <div className="assignment-card-meta">
                  <span>
                    <CalendarDays size={15} />
                    {assignment.deadline}{assignment.status !== "completed" && assignment.deadline < today && <strong className="assignment-overdue">Overdue</strong>}
                  </span>

                  <span>
                    <Clock size={15} />
                    {assignment.estimated_hours} hours
                  </span>
                </div>

                <div className="assignment-priority">
                  Priority: {"★".repeat(assignment.weight)}
                  {"☆".repeat(5 - assignment.weight)}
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
            className="subject-modal assignment-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h2>
                  {editingId ? "Edit assignment" : "Create assignment"}
                </h2>
                <p>Enter your assignment details below.</p>
              </div>

              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Assignment title *</label>
              <input
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="e.g. Linear Algebra Homework"
                required
              />

              <label>Subject</label>
              <select
                value={form.subject_id}
                onChange={(e) => updateField("subject_id", e.target.value)}
              >
                <option value="">No subject</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>

              <label>Deadline *</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => updateField("deadline", e.target.value)}
                required
              />

              <label>Estimated hours *</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={form.estimated_hours}
                onChange={(e) =>
                  updateField("estimated_hours", e.target.value)
                }
                required
              />

              <label>Priority</label>
              <select
                value={form.weight}
                onChange={(e) => updateField("weight", e.target.value)}
              >
                <option value="1">1 - Low</option>
                <option value="2">2 - Normal</option>
                <option value="3">3 - Medium</option>
                <option value="4">4 - High</option>
                <option value="5">5 - Critical</option>
              </select>

              <label>Status</label>
              <select
                value={form.status}
                onChange={(e) => updateField("status", e.target.value)}
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>

              <button
                type="submit"
                className="add-subject-button modal-submit"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Assignment"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
