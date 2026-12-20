from app import db


class Subject(db.Model):
    __tablename__ = "subjects"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False, unique=True)
    code = db.Column(db.String(20), nullable=True)
    semester = db.Column(db.Integer, nullable=True)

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