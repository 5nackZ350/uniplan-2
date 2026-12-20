from datetime import date

import pytest

from app.priority import priority_score, urgency_factor

TODAY = date(2026, 12, 20)


def test_urgency_is_higher_for_closer_deadlines():
    assert urgency_factor(date(2026, 12, 21), TODAY) > urgency_factor(date(2026, 12, 30), TODAY)


def test_overdue_is_treated_as_due_today():
    assert urgency_factor(date(2026, 12, 1), TODAY) == urgency_factor(TODAY, TODAY)


def test_higher_weight_gives_higher_score():
    low = priority_score(1, date(2026, 12, 25), 4, TODAY)
    high = priority_score(5, date(2026, 12, 25), 4, TODAY)
    assert high > low


def test_non_positive_hours_rejected():
    with pytest.raises(ValueError):
        priority_score(3, date(2026, 12, 25), 0, TODAY)
