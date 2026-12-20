from dataclasses import dataclass
from datetime import date

from app.scheduler import build_schedule

TODAY = date(2026, 12, 20)


@dataclass
class Task:
    id: int
    title: str
    deadline: date
    estimated_hours: float
    weight: int = 1


def total_hours_for(sessions, assignment_id):
    return round(sum(s["hours"] for s in sessions if s["assignment_id"] == assignment_id), 2)


def test_allocates_full_hours_when_capacity_allows():
    tasks = [Task(1, "Programming", date(2026, 12, 23), 4, weight=3)]
    availability = {date(2026, 12, 20): 2, date(2026, 12, 21): 3}

    sessions, unscheduled = build_schedule(tasks, availability, TODAY)

    assert unscheduled == []
    assert total_hours_for(sessions, 1) == 4


def test_never_schedules_on_or_after_the_deadline():
    tasks = [Task(1, "Physics", date(2026, 12, 21), 2)]
    availability = {date(2026, 12, 20): 1, date(2026, 12, 21): 5}

    sessions, unscheduled = build_schedule(tasks, availability, TODAY)

    assert all(s["date"] < date(2026, 12, 21) for s in sessions)
    assert unscheduled[0]["remaining_hours"] == 1


def test_reports_unscheduled_when_overloaded():
    tasks = [Task(1, "Thesis", date(2026, 12, 22), 10, weight=5)]
    availability = {date(2026, 12, 20): 2, date(2026, 12, 21): 2}

    sessions, unscheduled = build_schedule(tasks, availability, TODAY)

    assert total_hours_for(sessions, 1) == 4
    assert unscheduled == [{"assignment_id": 1, "title": "Thesis", "remaining_hours": 6.0}]


def test_sessions_are_sorted_by_date():
    tasks = [
        Task(1, "A", date(2026, 12, 25), 3, weight=1),
        Task(2, "B", date(2026, 12, 22), 3, weight=5),
    ]
    availability = {date(2026, 12, 20): 2, date(2026, 12, 21): 2, date(2026, 12, 22): 2}

    sessions, _ = build_schedule(tasks, availability, TODAY)

    dates = [s["date"] for s in sessions]
    assert dates == sorted(dates)


def test_days_before_today_are_ignored():
    tasks = [Task(1, "Quiz", date(2026, 12, 25), 2)]
    availability = {date(2026, 12, 18): 5, date(2026, 12, 20): 2}

    sessions, unscheduled = build_schedule(tasks, availability, TODAY)

    assert unscheduled == []
    assert all(s["date"] >= TODAY for s in sessions)
