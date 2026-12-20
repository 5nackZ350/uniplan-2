"""Assignment priority scoring.

Implements the simplified model from the UniPlan plan: P = W * D / T
    W = importance weight (1 to 5)
    D = deadline urgency factor
    T = estimated completion time in hours

Note: dividing by T gives short tasks a higher score than long ones with the
same weight and deadline. That may not be what you want for long projects,
so treat this formula as a starting point and tune it once you see real data.
"""

from datetime import date


def urgency_factor(deadline: date, today: date) -> float:
    """Closer deadlines produce larger values. Overdue work is treated as due today."""
    days_left = max((deadline - today).days, 0)
    return 1.0 / (days_left + 1)


def priority_score(weight: int, deadline: date, estimated_hours: float, today: date) -> float:
    if estimated_hours <= 0:
        raise ValueError("estimated_hours must be positive")
    d = urgency_factor(deadline, today)
    return (weight * d) / estimated_hours
