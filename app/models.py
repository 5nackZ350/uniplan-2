from datetime import datetime, timezone

from app import db


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), nullable=False)
    email = db.Column(db.String(320), nullable=False, unique=True, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    university = db.Column(db.String(120), nullable=True)
    faculty = db.Column(db.String(120), nullable=True)
    major = db.Column(db.String(120), nullable=True)
    daily_availability = db.Column(db.JSON, nullable=False, default=dict)
    created_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    subjects = db.relationship("Subject", back_populates="user", lazy=True)
    assignments = db.relationship("Assignment", back_populates="user", lazy=True)
    study_plans = db.relationship("StudyPlan", back_populates="user", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "university": self.university,
            "faculty": self.faculty,
            "major": self.major,
        }


class Subject(db.Model):
    __tablename__ = "subjects"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    code = db.Column(db.String(20), nullable=True)
    semester = db.Column(db.Integer, nullable=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)

    __table_args__ = (
        db.UniqueConstraint("user_id", "name", name="uq_subjects_user_id_name"),
    )

    user = db.relationship("User", back_populates="subjects")

    assignments = db.relationship(
        "Assignment",
        back_populates="subject_record",
        lazy=True
    )


class Assignment(db.Model):
    __tablename__ = "assignments"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)

    # Keep temporarily for backward compatibility
    subject = db.Column(db.String(120), nullable=True)

    subject_id = db.Column(
        db.Integer,
        db.ForeignKey("subjects.id"),
        nullable=True
    )

    deadline = db.Column(db.Date, nullable=False)
    estimated_hours = db.Column(db.Float, nullable=False)
    weight = db.Column(db.Integer, nullable=False, default=1)
    status = db.Column(db.String(20), nullable=False, default="pending")
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)

    user = db.relationship("User", back_populates="assignments")

    subject_record = db.relationship(
        "Subject",
        back_populates="assignments"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "subject": (
                self.subject_record.name
                if self.subject_record
                else self.subject
            ),
            "subject_id": self.subject_id,
            "deadline": self.deadline.isoformat(),
            "estimated_hours": self.estimated_hours,
            "weight": self.weight,
            "status": self.status,
        }


class StudyPlan(db.Model):
    __tablename__ = "study_plans"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    today = db.Column(db.Date, nullable=False)
    availability = db.Column(db.JSON, nullable=False)
    sessions = db.Column(db.JSON, nullable=False)
    unscheduled = db.Column(db.JSON, nullable=False)
    created_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    user = db.relationship("User", back_populates="study_plans")

    def to_dict(self):
        return {
            "id": self.id,
            "today": self.today.isoformat(),
            "availability": self.availability,
            "sessions": self.sessions,
            "unscheduled": self.unscheduled,
            "created_at": self.created_at.isoformat(),
        }
