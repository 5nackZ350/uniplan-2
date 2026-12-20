
from datetime import date
from math import isfinite

from flask import Blueprint, g, jsonify, request
from sqlalchemy import text

from app import db
from app.auth import csrf_protected, login_required
from app.models import Assignment, StudyPlan, Subject
from app.scheduler import build_schedule

bp = Blueprint("api", __name__)

VALID_STATUSES = {"pending", "in_progress", "completed"}


@bp.get("/health")
def health_check():
    db.session.execute(text("SELECT 1"))
    return jsonify(status="ok")


# -------------------------
# SUBJECT HELPERS
# -------------------------

def _subject_to_dict(subject):
    return {
        "id": subject.id,
        "name": subject.name,
        "code": subject.code,
        "semester": subject.semester,
        "assignment_count": len(subject.assignments),
    }


def _parse_subject(data, partial=False):
    fields = {}

    if not partial or "name" in data:
        name = data.get("name")

        if not isinstance(name, str) or not name.strip():
            return None, "name is required"

        fields["name"] = name.strip()

    if "code" in data:
        code = data["code"]

        if code is not None and not isinstance(code, str):
            return None, "code must be a string"

        fields["code"] = code.strip() or None if code else None

    if "semester" in data:
        semester = data["semester"]

        if semester is not None:
            if isinstance(semester, bool) or not isinstance(semester, int):
                return None, "semester must be an integer"

            if semester <= 0:
                return None, "semester must be positive"

        fields["semester"] = semester

    return fields, None


# -------------------------
# ASSIGNMENT VALIDATION
# -------------------------

def _parse_assignment(data, partial=False):
    fields = {}

    if not partial or "title" in data:
        title = data.get("title")

        if not isinstance(title, str) or not title.strip():
            return None, "title is required"

        fields["title"] = title.strip()

    if not partial or "deadline" in data:
        try:
            fields["deadline"] = date.fromisoformat(data["deadline"])
        except (KeyError, TypeError, ValueError):
            return None, "deadline is required in YYYY-MM-DD format"

    if not partial or "estimated_hours" in data:
        try:
            hours = float(data["estimated_hours"])
        except (KeyError, TypeError, ValueError):
            return None, "estimated_hours must be a number"

        if hours <= 0:
            return None, "estimated_hours must be positive"

        fields["estimated_hours"] = hours

    if "weight" in data or not partial:
        try:
            weight = int(data.get("weight", 1))
        except (TypeError, ValueError):
            return None, "weight must be an integer from 1 to 5"

        if not 1 <= weight <= 5:
            return None, "weight must be between 1 and 5"

        fields["weight"] = weight

    if "subject_id" in data:
        subject_id = data["subject_id"]

        if subject_id is None:
            fields["subject_id"] = None
            fields["subject"] = None
        else:
            if isinstance(subject_id, bool) or not isinstance(subject_id, int):
                return None, "subject_id must be an integer"

            subject = Subject.query.filter_by(
                id=subject_id, user_id=g.current_user.id
            ).first()

            if subject is None:
                return None, "subject not found"

            fields["subject_id"] = subject.id
            fields["subject"] = subject.name

    elif "subject" in data:
        subject = data["subject"]

        if subject is not None and not isinstance(subject, str):
            return None, "subject must be a string"

        fields["subject"] = subject.strip() or None if subject else None
        fields["subject_id"] = None

    if "status" in data:
        status = data["status"]

        if not isinstance(status, str) or status not in VALID_STATUSES:
            return None, f"status must be one of {sorted(VALID_STATUSES)}"

        fields["status"] = status

    return fields, None


# -------------------------
# SUBJECT CRUD ENDPOINTS
# -------------------------

@bp.get("/subjects")
@login_required
def list_subjects():
    subjects = Subject.query.filter_by(user_id=g.current_user.id).order_by(Subject.name).all()

    return jsonify([
        _subject_to_dict(subject)
        for subject in subjects
    ])


@bp.get("/subjects/<int:subject_id>")
@login_required
def get_subject(subject_id):
    subject = Subject.query.filter_by(
        id=subject_id, user_id=g.current_user.id
    ).first_or_404()

    return jsonify(_subject_to_dict(subject))


@bp.post("/subjects")
@login_required
@csrf_protected
def create_subject():
    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify(error="JSON body must be an object"), 400

    fields, error = _parse_subject(data)

    if error:
        return jsonify(error=error), 400

    existing = Subject.query.filter_by(
        name=fields["name"], user_id=g.current_user.id
    ).first()

    if existing:
        return jsonify(error="subject already exists"), 409

    subject = Subject(**fields, user_id=g.current_user.id)

    db.session.add(subject)
    db.session.commit()

    return jsonify(_subject_to_dict(subject)), 201


@bp.patch("/subjects/<int:subject_id>")
@login_required
@csrf_protected
def update_subject(subject_id):
    subject = Subject.query.filter_by(
        id=subject_id, user_id=g.current_user.id
    ).first_or_404()

    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify(error="JSON body must be an object"), 400

    fields, error = _parse_subject(data, partial=True)

    if error:
        return jsonify(error=error), 400

    if "name" in fields:
        existing = Subject.query.filter(
            Subject.name == fields["name"],
            Subject.id != subject_id,
            Subject.user_id == g.current_user.id,
        ).first()

        if existing:
            return jsonify(error="subject name already exists"), 409

    for key, value in fields.items():
        setattr(subject, key, value)

    db.session.commit()

    return jsonify(_subject_to_dict(subject))


@bp.delete("/subjects/<int:subject_id>")
@login_required
@csrf_protected
def delete_subject(subject_id):
    subject = Subject.query.filter_by(
        id=subject_id, user_id=g.current_user.id
    ).first_or_404()

    if subject.assignments:
        return jsonify(
            error="Cannot delete subject while assignments are connected to it"
        ), 409

    db.session.delete(subject)
    db.session.commit()

    return "", 204


# -------------------------
# ASSIGNMENT CRUD ENDPOINTS
# -------------------------

@bp.get("/assignments")
@login_required
def list_assignments():
    items = Assignment.query.filter_by(
        user_id=g.current_user.id
    ).order_by(Assignment.deadline).all()

    return jsonify([a.to_dict() for a in items])


@bp.get("/assignments/<int:assignment_id>")
@login_required
def get_assignment(assignment_id):
    return jsonify(
        Assignment.query.filter_by(
            id=assignment_id, user_id=g.current_user.id
        ).first_or_404().to_dict()
    )


@bp.post("/assignments")
@login_required
@csrf_protected
def create_assignment():
    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify(error="JSON body must be an object"), 400

    fields, error = _parse_assignment(data)

    if error:
        return jsonify(error=error), 400

    assignment = Assignment(**fields, user_id=g.current_user.id)

    db.session.add(assignment)
    db.session.commit()

    return jsonify(assignment.to_dict()), 201


@bp.patch("/assignments/<int:assignment_id>")
@login_required
@csrf_protected
def update_assignment(assignment_id):
    assignment = Assignment.query.filter_by(
        id=assignment_id, user_id=g.current_user.id
    ).first_or_404()

    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify(error="JSON body must be an object"), 400

    fields, error = _parse_assignment(data, partial=True)

    if error:
        return jsonify(error=error), 400

    for key, value in fields.items():
        setattr(assignment, key, value)

    db.session.commit()

    return jsonify(assignment.to_dict())


@bp.delete("/assignments/<int:assignment_id>")
@login_required
@csrf_protected
def delete_assignment(assignment_id):
    assignment = Assignment.query.filter_by(
        id=assignment_id, user_id=g.current_user.id
    ).first_or_404()

    db.session.delete(assignment)
    db.session.commit()

    return "", 204


# -------------------------
# STUDY SCHEDULER
# -------------------------

def _parse_availability(value):
    if not isinstance(value, dict):
        return None, "availability must be an object of dates and hours"

    parsed = {}
    for day, raw_hours in value.items():
        try:
            parsed_day = date.fromisoformat(day)
            if isinstance(raw_hours, bool):
                raise ValueError
            hours = float(raw_hours)
        except (TypeError, ValueError):
            return None, "availability must use YYYY-MM-DD dates and numeric hours"

        if not isfinite(hours) or hours < 0 or hours > 24 or hours * 2 % 1 != 0:
            return None, "available hours must be from 0 to 24 in half-hour increments"
        parsed[parsed_day.isoformat()] = hours

    return parsed, None


@bp.get("/availability")
@login_required
def get_availability():
    return jsonify(availability=g.current_user.daily_availability or {})


@bp.put("/availability")
@login_required
@csrf_protected
def save_availability():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="JSON body must be an object"), 400

    availability, error = _parse_availability(data.get("availability"))
    if error:
        return jsonify(error=error), 400

    g.current_user.daily_availability = availability
    db.session.commit()
    return jsonify(availability=availability)


@bp.get("/schedule")
@login_required
def list_study_plans():
    plans = StudyPlan.query.filter_by(user_id=g.current_user.id).order_by(
        StudyPlan.created_at.desc(), StudyPlan.id.desc()
    ).limit(20).all()
    return jsonify([plan.to_dict() for plan in plans])


@bp.get("/schedule/<int:plan_id>")
@login_required
def get_study_plan(plan_id):
    plan = StudyPlan.query.filter_by(
        id=plan_id, user_id=g.current_user.id
    ).first_or_404()
    return jsonify(plan.to_dict())

@bp.post("/schedule")
@login_required
@csrf_protected
def generate_schedule():
    data = request.get_json(silent=True) or {}

    try:
        today = date.fromisoformat(data["today"])

        availability_data, error = _parse_availability(data["availability"])
        if error:
            return jsonify(error=error), 400
        availability = {
            date.fromisoformat(day): hours
            for day, hours in availability_data.items()
        }

    except (KeyError, AttributeError, TypeError, ValueError):
        return jsonify(
            error="today and availability (date -> hours) are required"
        ), 400

    pending = Assignment.query.filter_by(
        status="pending", user_id=g.current_user.id
    ).all()

    sessions, unscheduled = build_schedule(
        pending,
        availability,
        today
    )

    serialized_sessions = [
        {**item, "date": item["date"].isoformat()}
        for item in sessions
    ]
    plan = StudyPlan(
        user_id=g.current_user.id,
        today=today,
        availability=availability_data,
        sessions=serialized_sessions,
        unscheduled=unscheduled,
    )
    g.current_user.daily_availability = availability_data
    db.session.add(plan)
    db.session.commit()

    return jsonify(
        plan_id=plan.id,
        sessions=serialized_sessions,
        unscheduled=unscheduled,
    )
