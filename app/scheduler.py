"""Greedy study scheduler.

Steps (from the plan):
  1. Collect pending assignments and available hours per day.
  2. Rank assignments by priority.
  3. For each assignment, fill free hours on the earliest days before its deadline.
  4. Report anything that could not fit.

A deadline day is treated as exclusive: study must happen before the deadline.
"""

from app.priority import priority_score

EPSILON = 1e-9


def build_schedule(assignments, availability, today):
    """
    assignments: iterable of objects with id, title, deadline (date),
                 estimated_hours (float), weight (int)
    availability: dict mapping date -> hours free that day
    today: date the schedule starts from

    Returns (sessions, unscheduled):
      sessions: list of {"assignment_id", "title", "date", "hours"}, sorted by date
      unscheduled: list of {"assignment_id", "title", "remaining_hours"}
    """
    free = {day: float(hours) for day, hours in availability.items() if hours > 0}

    ordered = sorted(
        assignments,
        key=lambda a: priority_score(a.weight, a.deadline, a.estimated_hours, today),
        reverse=True,
    )

    sessions = []
    unscheduled = []

    for a in ordered:
        need = float(a.estimated_hours)
        usable_days = sorted(d for d in free if today <= d < a.deadline)

        for day in usable_days:
            if need <= EPSILON:
                break
            chunk = min(free[day], need)
            if chunk <= EPSILON:
                continue
            sessions.append(
                {
                    "assignment_id": a.id,
                    "title": a.title,
                    "date": day,
                    "hours": round(chunk, 2),
                }
            )
            free[day] -= chunk
            need -= chunk

        if need > EPSILON:
            unscheduled.append(
                {
                    "assignment_id": a.id,
                    "title": a.title,
                    "remaining_hours": round(need, 2),
                }
            )

    sessions.sort(key=lambda s: (s["date"], s["assignment_id"]))
    return sessions, unscheduled
