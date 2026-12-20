
from datetime import date

from flask import Blueprint, jsonify, request
from sqlalchemy import text

from app import db
from app.models import Assignment, Subject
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

            subject = db.session.get(Subject, subject_id)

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
def list_subjects():
    subjects = Subject.query.order_by(Subject.name).all()

    return jsonify([
        _subject_to_dict(subject)
        for subject in subjects
    ])


@bp.get("/subjects/<int:subject_id>")
def get_subject(subject_id):
    subject = db.get_or_404(Subject, subject_id)

    return jsonify(_subject_to_dict(subject))


@bp.post("/subjects")
def create_subject():
    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify(error="JSON body must be an object"), 400

    fields, error = _parse_subject(data)

    if error:
        return jsonify(error=error), 400

    existing = Subject.query.filter_by(name=fields["name"]).first()

    if existing:
        return jsonify(error="subject already exists"), 409

    subject = Subject(**fields)

    db.session.add(subject)
    db.session.commit()

    return jsonify(_subject_to_dict(subject)), 201


@bp.patch("/subjects/<int:subject_id>")
def update_subject(subject_id):
    subject = db.get_or_404(Subject, subject_id)

    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify(error="JSON body must be an object"), 400

    fields, error = _parse_subject(data, partial=True)

    if error:
        return jsonify(error=error), 400

    if "name" in fields:
        existing = Subject.query.filter(
            Subject.name == fields["name"],
            Subject.id != subject_id
        ).first()

        if existing:
            return jsonify(error="subject name already exists"), 409

    for key, value in fields.items():
        setattr(subject, key, value)

    db.session.commit()

    return jsonify(_subject_to_dict(subject))


@bp.delete("/subjects/<int:subject_id>")
def delete_subject(subject_id):
    subject = db.get_or_404(Subject, subject_id)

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
def list_assignments():
    items = Assignment.query.order_by(Assignment.deadline).all()

    return jsonify([a.to_dict() for a in items])


@bp.get("/assignments/<int:assignment_id>")
def get_assignment(assignment_id):
    return jsonify(
        db.get_or_404(Assignment, assignment_id).to_dict()
    )


@bp.post("/assignments")
def create_assignment():
    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify(error="JSON body must be an object"), 400

    fields, error = _parse_assignment(data)

    if error:
        return jsonify(error=error), 400

    assignment = Assignment(**fields)

    db.session.add(assignment)
    db.session.commit()

    return jsonify(assignment.to_dict()), 201


@bp.patch("/assignments/<int:assignment_id>")
def update_assignment(assignment_id):
    assignment = db.get_or_404(Assignment, assignment_id)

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
def delete_assignment(assignment_id):
    assignment = db.get_or_404(Assignment, assignment_id)

    db.session.delete(assignment)
    db.session.commit()

    return "", 204


# -------------------------
# STUDY SCHEDULER
# -------------------------

@bp.post("/schedule")
def generate_schedule():
    data = request.get_json(silent=True) or {}

    try:
        today = date.fromisoformat(data["today"])

        availability = {
            date.fromisoformat(day): float(hours)
            for day, hours in data["availability"].items()
        }

    except (KeyError, AttributeError, TypeError, ValueError):
        return jsonify(
            error="today and availability (date -> hours) are required"
        ), 400

    pending = Assignment.query.filter_by(status="pending").all()

    sessions, unscheduled = build_schedule(
        pending,
        availability,
        today
    )

    return jsonify(
        sessions=[
            {**s, "date": s["date"].isoformat()}
            for s in sessions
        ],
        unscheduled=unscheduled,
    )
