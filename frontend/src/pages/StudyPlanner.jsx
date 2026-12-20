
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  Sparkles,
  BookOpen,
  AlertCircle,
  RefreshCw,
  ChevronDown,
} from "lucide-react";

import {
  generateSchedule,
  getAssignments,
  getAvailability,
  saveAvailability,
} from "../services/api";

function getLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
    }
  );
}

export default function StudyPlanner() {
  const [availability, setAvailability] = useState({});
  const [assignments, setAssignments] = useState([]);
  const [schedule, setSchedule] = useState(null);
  const [expandedDay, setExpandedDay] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const today = getLocalDate(new Date());

  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T00:00:00`);
    date.setDate(date.getDate() + index);
    return getLocalDate(date);
  }), [today]);

  useEffect(() => {
    async function loadData() {
      try {
        const [data, savedAvailability] = await Promise.all([
          getAssignments(),
          getAvailability(),
        ]);
        setAssignments(data);

        let savedDailyHours = 3;
        try {
          savedDailyHours = Number(JSON.parse(localStorage.getItem("uniplan-settings") || "{}").dailyHours ?? 3);
        } catch {
          savedDailyHours = 3;
        }
        const defaultDailyHours = Number.isFinite(savedDailyHours) && savedDailyHours >= 0 && savedDailyHours <= 24 ? savedDailyHours : 3;
        const initialAvailability = {};
        days.forEach((day) => {
          initialAvailability[day] = savedAvailability[day] ?? defaultDailyHours;
        });

        setAvailability(initialAvailability);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [days]);

  function handleHoursChange(day, value) {
    setAvailability((previous) => ({
      ...previous,
      [day]: value,
    }));
    setSchedule(null);
    setExpandedDay(null);
  }

  const invalidAvailability = days.some((day) => {
    const value = availability[day] ?? 3;
    const hours = Number(value);
    if (typeof value === "string" && value.trim() === "") return true;
    return !Number.isFinite(hours) || hours < 0 || hours > 24 || hours * 2 % 1 !== 0;
  });

  async function handleGenerate() {
    if (generating) return;
    if (invalidAvailability) {
      setError("Enter a number from 0 to 24 for each day.");
      return;
    }

    setGenerating(true);
    setError("");
    setSchedule(null);

    try {
      const result = await generateSchedule({
        today,
        availability: Object.fromEntries(
          Object.entries(availability).map(([day, hours]) => [
            day,
            Number(hours),
          ])
        ),
      });

      setSchedule(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  const pendingCount = assignments.filter(
    (assignment) => assignment.status === "pending"
  ).length;

  const totalHours = days.reduce(
    (sum, day) => {
      const hours = Number(availability[day] ?? 3);
      return sum + (Number.isFinite(hours) ? hours : 0);
    },
    0
  );
  const scheduledHours = schedule
    ? schedule.sessions.reduce(
        (sum, session) => sum + Number(session.hours),
        0
      )
    : 0;

  const unscheduledHours = schedule
    ? schedule.unscheduled.reduce(
        (sum, item) => sum + Number(item.remaining_hours),
        0
      )
    : 0;

  const scheduledDays = schedule
    ? new Set(schedule.sessions.map((session) => session.date)).size
    : 0;

  if (loading) {
    return <div className="study-planner-page">Loading study planner...</div>;
  }

  return (
    <div className="study-planner-page">
      <div className="study-planner-heading">
        <div>
          <p className="section-eyebrow">SMART STUDY ASSISTANT</p>
          <h1>Study Planner</h1>
          <p className="study-planner-subtitle">
            Turn your deadlines into a realistic study plan.
          </p>
        </div>

        <div className="planner-heading-icon">
          <Sparkles size={25} />
        </div>
      </div>

      <div className="planner-overview">
        <div className="planner-stat">
          <BookOpen size={22} />
          <div>
            <h3>{pendingCount}</h3>
            <p>Pending assignments</p>
          </div>
        </div>

        <div className="planner-stat">
          <Clock size={22} />
          <div>
            <h3>{totalHours.toFixed(1)}h</h3>
            <p>Available this week</p>
          </div>
        </div>

        <div className="planner-stat">
          <CalendarDays size={22} />
          <div>
            <h3>7 days</h3>
            <p>Planning period</p>
          </div>
        </div>
      </div>

      <section className="planner-section">
        <div className="planner-section-heading">
          <div>
            <h2>Your availability</h2>
            <p>Set how many hours you can study each day.</p>
          </div>
        </div>

        <div className="availability-grid">
          {days.map((day) => (
            <div className="availability-card" key={day}>
              <span>{formatDate(day)}</span>

              <div className="availability-input">
                <input
                  type="number"
                  min="0"
                  max="24"
                  step="0.5"
                  aria-label={`Available study hours for ${formatDate(day)}`}
                  value={availability[day] ?? 3}
                  aria-invalid={
                    !Number.isFinite(Number(availability[day] ?? 3)) ||
                    Number(availability[day] ?? 3) < 0 ||
                    Number(availability[day] ?? 3) > 24 ||
                    Number(availability[day] ?? 3) * 2 % 1 !== 0
                  }
                  onChange={(event) =>
                    handleHoursChange(day, event.target.value)
                  }
                  onBlur={() => {
                    if (invalidAvailability) return;
                    const nextAvailability = Object.fromEntries(
                      Object.entries(availability).map(([date, hours]) => [date, Number(hours)])
                    );
                    saveAvailability(nextAvailability).catch((err) => setError(err.message));
                  }}
                />
                <span>hours</span>
              </div>
            </div>
          ))}
        </div>

        {invalidAvailability && (
          <p className="planner-error" role="alert">
            <AlertCircle size={16} />
            Enter a number from 0 to 24 in half-hour increments for each day.
          </p>
        )}

        <button
          className="generate-plan-button"
          onClick={handleGenerate}
          disabled={generating || invalidAvailability}
        >
          {generating ? (
            <>
              <RefreshCw size={18} className="spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles size={18} />
              Generate my study plan
            </>
          )}
        </button>

        {error && (
          <p className="planner-error">
            <AlertCircle size={16} />
            {error}
          </p>
        )}
      </section>

      {schedule && (
        <section className="planner-section results-section">
          <div className="planner-section-heading">
            <div>
              <h2>Your study schedule</h2>
              <p>Your assignments, distributed across your available days.</p>
            </div>
          </div>

          <div className="schedule-summary">
            <div className="schedule-summary-card">
              <span>Scheduled hours</span>
              <strong>{scheduledHours.toFixed(1)}h</strong>
            </div>

            <div className="schedule-summary-card">
              <span>Unscheduled hours</span>
              <strong>{unscheduledHours.toFixed(1)}h</strong>
            </div>

            <div className="schedule-summary-card">
              <span>Active study days</span>
              <strong>{scheduledDays}/7</strong>
            </div>
          </div>

          {schedule.sessions.length === 0 ? (
            <div className="planner-empty-state">
              <CalendarDays size={22} />
              <strong>{assignments.length === 0 ? "No assignments yet" : pendingCount === 0 ? "Nothing pending to schedule" : "No sessions fit this plan"}</strong>
              <p>{assignments.length === 0 ? "Add an assignment to build a study plan." : pendingCount === 0 ? "Your assignments are already in progress or completed." : "Your current availability could not fit any sessions before their deadlines. Try adjusting availability or deadlines."}</p>
            </div>
          ) : (
            <div className="schedule-list">
              {days.map((day) => {
                const sessions = schedule.sessions.filter(
                  (session) => session.date === day
                );
                const dayTotal = sessions.reduce(
                  (sum, session) => sum + Number(session.hours),
                  0
                );
                const availableHours = Number(availability[day] || 0);

                const progress = availableHours > 0
                  ? Math.min((dayTotal / availableHours) * 100, 100)
                  : 0;

                return (
                  <div className="schedule-day" key={day}>
                    <button
                      className="schedule-day-toggle"
                      aria-expanded={expandedDay === day}
                      aria-controls={`schedule-sessions-${day}`}
                      onClick={() =>
                        setExpandedDay(expandedDay === day ? null : day)
                      }
                    >
                      <div>
                        <h3>{formatDate(day)}</h3>
                        <span className="schedule-hours-label">{sessions.length} {sessions.length === 1 ? "session" : "sessions"} Â· {dayTotal.toFixed(1)} / {availableHours.toFixed(1)} hours</span>
                        <div className="schedule-progress-track" role="progressbar" aria-label={`Study time scheduled for ${formatDate(day)}`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress)}>
                          <span className="schedule-progress-fill" style={{ width: `${progress}%` }} />
                        </div>
                        <span>
                          {sessions.length} sessions Â· {dayTotal.toFixed(1)} hours
                        </span>
                      </div>

                      <ChevronDown className={`schedule-chevron ${expandedDay === day ? "is-expanded" : ""}`} size={19} />
                    </button>

                    {expandedDay === day && <div id={`schedule-sessions-${day}`} className="schedule-sessions">{sessions.length === 0 ? <p className="planner-empty">No sessions scheduled for this day.</p> : sessions.map((session, index) => {
                      const assignment = assignments.find((item) => item.id === session.assignment_id);
                      return (
                      <div
                        className="schedule-session"
                        key={`${session.assignment_id}-${index}`}
                      >
                        <div className="session-icon">
                          <BookOpen size={18} />
                        </div>

                        <div className="session-details">
                          <h4>{session.title}</h4>
                          <p>Assignment #{session.assignment_id}{assignment?.subject ? ` Â· ${assignment.subject}` : ""}</p>
                        </div>

                        <span className="session-hours">
                          {session.hours}h
                        </span>
                      </div>
                    ); })}</div>}
                  </div>
                );
              })}
            </div>
          )}

          <div className="unscheduled-section">
            <h3>
              <AlertCircle size={18} />
              Unscheduled assignments
            </h3>

            {schedule.unscheduled.length === 0 ? (
              <p className="success-message">
                All pending assignments fit into your study plan.
              </p>
            ) : (
              <>
              <p className="unscheduled-explanation">These assignments could not fit into the study hours available before their deadlines. Adjust your availability or plan earlier sessions to make room.</p>
              {schedule.unscheduled.map((item) => {
                const assignment = assignments.find((entry) => entry.id === item.assignment_id);
                return (
                <div
                  className="unscheduled-item"
                  key={item.assignment_id}
                >
                  <div><span>{item.title}</span>{assignment?.deadline && <small>Due {formatDate(assignment.deadline)}</small>}</div>
                  <strong>{item.remaining_hours}h remaining</strong>
                </div>
              ); })}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
