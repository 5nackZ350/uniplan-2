import pytest
from flask.testing import FlaskClient
from werkzeug.datastructures import Headers

from app import create_app, db


class CsrfClient(FlaskClient):
    csrf_token = None

    def open(self, *args, **kwargs):
        method = kwargs.get("method", "GET").upper()
        if method in {"POST", "PATCH", "DELETE", "PUT"} and self.csrf_token:
            headers = Headers(kwargs.get("headers"))
            headers.setdefault("X-CSRF-Token", self.csrf_token)
            kwargs["headers"] = headers
        return super().open(*args, **kwargs)


@pytest.fixture
def client():
    app = create_app("config.TestConfig")
    app.test_client_class = CsrfClient
    with app.app_context():
        db.create_all()
        test_client = app.test_client()
        csrf_token = test_client.get("/api/auth/csrf").get_json()["csrf_token"]
        registered = test_client.post(
            "/api/auth/register",
            json={
                "full_name": "Test Student",
                "email": "student@example.edu",
                "password": "correct horse battery staple",
                "confirm_password": "correct horse battery staple",
            },
            headers={"X-CSRF-Token": csrf_token},
        )
        assert registered.status_code == 201
        test_client.csrf_token = registered.get_json()["csrf_token"]
        yield test_client
        db.session.remove()
        db.drop_all()


def test_create_and_list_assignment(client):
    payload = {
        "title": "Binary Tree Implementation",
        "subject": "Data Structures",
        "deadline": "2026-12-24",
        "estimated_hours": 4,
        "weight": 4,
    }
    res = client.post("/api/assignments", json=payload)
    assert res.status_code == 201
    assert res.get_json()["status"] == "pending"

    listed = client.get("/api/assignments").get_json()
    assert len(listed) == 1
    assert listed[0]["title"] == "Binary Tree Implementation"


def test_rejects_invalid_weight(client):
    res = client.post(
        "/api/assignments",
        json={"title": "X", "deadline": "2026-12-24", "estimated_hours": 2, "weight": 9},
    )
    assert res.status_code == 400


def test_update_and_delete(client):
    created = client.post(
        "/api/assignments",
        json={"title": "Essay", "deadline": "2026-12-30", "estimated_hours": 3},
    ).get_json()
    aid = created["id"]

    updated = client.patch(f"/api/assignments/{aid}", json={"status": "completed"})
    assert updated.get_json()["status"] == "completed"

    assert client.delete(f"/api/assignments/{aid}").status_code == 204
    assert client.get(f"/api/assignments/{aid}").status_code == 404


def test_schedule_endpoint_uses_pending_assignments(client):
    client.post(
        "/api/assignments",
        json={"title": "Physics", "deadline": "2026-12-23", "estimated_hours": 3, "weight": 3},
    )
    res = client.post(
        "/api/schedule",
        json={
            "today": "2026-12-20",
            "availability": {"2026-12-20": 2, "2026-12-21": 2},
        },
    )
    body = res.get_json()
    assert res.status_code == 200
    assert sum(s["hours"] for s in body["sessions"]) == 3
    assert body["unscheduled"] == []

# -------------------------
# SUBJECT API TESTS
# -------------------------

def test_create_and_list_subjects(client):
    res = client.post(
        "/api/subjects",
        json={
            "name": "Basic Programming",
            "code": "CS101",
            "semester": 1,
        },
    )

    assert res.status_code == 201

    subject = res.get_json()
    assert subject["name"] == "Basic Programming"
    assert subject["code"] == "CS101"
    assert subject["semester"] == 1
    assert subject["assignment_count"] == 0

    listed = client.get("/api/subjects")

    assert listed.status_code == 200
    assert len(listed.get_json()) == 1


def test_get_single_subject(client):
    created = client.post(
        "/api/subjects",
        json={"name": "Physics", "code": "PHY101"},
    ).get_json()

    res = client.get(f"/api/subjects/{created['id']}")

    assert res.status_code == 200
    assert res.get_json()["name"] == "Physics"


def test_update_subject(client):
    created = client.post(
        "/api/subjects",
        json={"name": "Mathematics"},
    ).get_json()

    sid = created["id"]

    res = client.patch(
        f"/api/subjects/{sid}",
        json={
            "name": "Discrete Mathematics",
            "semester": 1,
        },
    )

    assert res.status_code == 200
    assert res.get_json()["name"] == "Discrete Mathematics"
    assert res.get_json()["semester"] == 1


def test_delete_subject_without_assignments(client):
    created = client.post(
        "/api/subjects",
        json={"name": "Chemistry"},
    ).get_json()

    sid = created["id"]

    res = client.delete(f"/api/subjects/{sid}")

    assert res.status_code == 204
    assert client.get(f"/api/subjects/{sid}").status_code == 404


def test_reject_duplicate_subject(client):
    payload = {"name": "Physics"}

    first = client.post("/api/subjects", json=payload)
    second = client.post("/api/subjects", json=payload)

    assert first.status_code == 201
    assert second.status_code == 409


def test_reject_invalid_subject_data(client):
    missing_name = client.post(
        "/api/subjects",
        json={"code": "CS101"},
    )

    invalid_semester = client.post(
        "/api/subjects",
        json={
            "name": "Programming",
            "semester": -1,
        },
    )

    assert missing_name.status_code == 400
    assert invalid_semester.status_code == 400


def test_assignment_can_be_linked_to_subject(client):
    subject = client.post(
        "/api/subjects",
        json={"name": "Data Structures"},
    ).get_json()

    res = client.post(
        "/api/assignments",
        json={
            "title": "Binary Tree Implementation",
            "subject_id": subject["id"],
            "deadline": "2026-12-24",
            "estimated_hours": 4,
            "weight": 4,
        },
    )

    assert res.status_code == 201

    assignment = res.get_json()

    assert assignment["subject_id"] == subject["id"]
    assert assignment["subject"] == "Data Structures"

    updated_subject = client.get(
        f"/api/subjects/{subject['id']}"
    ).get_json()

    assert updated_subject["assignment_count"] == 1


def test_cannot_delete_subject_with_assignments(client):
    subject = client.post(
        "/api/subjects",
        json={"name": "Digital Systems"},
    ).get_json()

    client.post(
        "/api/assignments",
        json={
            "title": "Logic Circuit Project",
            "subject_id": subject["id"],
            "deadline": "2026-12-25",
            "estimated_hours": 5,
            "weight": 4,
        },
    )

    res = client.delete(f"/api/subjects/{subject['id']}")

    assert res.status_code == 409

    # Subject should still exist.
    assert client.get(
        f"/api/subjects/{subject['id']}"
    ).status_code == 200


def register_second_student(client):
    other = client.application.test_client()
    csrf = other.get("/api/auth/csrf").get_json()["csrf_token"]
    response = other.post(
        "/api/auth/register",
        json={
            "full_name": "Other Student",
            "email": "other@example.edu",
            "password": "another correct password",
            "confirm_password": "another correct password",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert response.status_code == 201
    other.csrf_token = response.get_json()["csrf_token"]
    return other


def test_subjects_and_assignments_are_isolated_between_students(client):
    subject = client.post(
        "/api/subjects", json={"name": "Shared Course Name"}
    ).get_json()
    assignment = client.post(
        "/api/assignments",
        json={
            "title": "Private essay",
            "subject_id": subject["id"],
            "deadline": "2026-12-24",
            "estimated_hours": 3,
        },
    ).get_json()

    other = register_second_student(client)
    assert other.get("/api/subjects").get_json() == []
    assert other.get("/api/assignments").get_json() == []
    assert other.get(f"/api/subjects/{subject['id']}").status_code == 404
    assert other.patch(
        f"/api/subjects/{subject['id']}", json={"name": "Changed"}
    ).status_code == 404
    assert other.delete(f"/api/subjects/{subject['id']}").status_code == 404
    assert other.get(f"/api/assignments/{assignment['id']}").status_code == 404
    assert other.patch(
        f"/api/assignments/{assignment['id']}", json={"status": "completed"}
    ).status_code == 404
    assert other.delete(f"/api/assignments/{assignment['id']}").status_code == 404

    # Students can independently create a subject with the same display name.
    other_subject = other.post(
        "/api/subjects", json={"name": "Shared Course Name"}
    )
    assert other_subject.status_code == 201
    assert other_subject.get_json()["id"] != subject["id"]


def test_assignment_cannot_reference_another_students_subject(client):
    subject = client.post(
        "/api/subjects", json={"name": "Private Subject"}
    ).get_json()
    other = register_second_student(client)

    response = other.post(
        "/api/assignments",
        json={
            "title": "Cross-account link attempt",
            "subject_id": subject["id"],
            "deadline": "2026-12-24",
            "estimated_hours": 2,
        },
    )
    assert response.status_code == 400
    assert response.get_json()["error"] == "subject not found"


def test_schedule_contains_only_current_students_assignments(client):
    other = register_second_student(client)
    client.post(
        "/api/assignments",
        json={"title": "First student's task", "deadline": "2026-12-22", "estimated_hours": 1},
    )
    other.post(
        "/api/assignments",
        json={"title": "Second student's task", "deadline": "2026-12-22", "estimated_hours": 1},
    )
    schedule_response = client.post(
        "/api/schedule",
        json={"today": "2026-12-20", "availability": {"2026-12-20": 2}},
    )
    schedule = schedule_response.get_json()
    assert {session["title"] for session in schedule["sessions"]} == {"First student's task"}
    plan_id = schedule["plan_id"]
    assert client.get(f"/api/schedule/{plan_id}").status_code == 200
    assert len(client.get("/api/schedule").get_json()) == 1
    assert other.get("/api/schedule").get_json() == []

    other_plan = other.post(
        "/api/schedule",
        json={"today": "2026-12-20", "availability": {"2026-12-20": 2}},
    ).get_json()
    assert other.get(f"/api/schedule/{plan_id}").status_code == 404
    assert client.get(f"/api/schedule/{other_plan['plan_id']}").status_code == 404


def test_availability_is_validated_and_saved_per_student(client):
    response = client.put(
        "/api/availability",
        json={"availability": {"2026-12-20": 2.5, "2026-12-21": 0}},
    )
    assert response.status_code == 200
    assert response.get_json()["availability"] == {"2026-12-20": 2.5, "2026-12-21": 0.0}
    assert client.get("/api/availability").get_json()["availability"] == response.get_json()["availability"]

    other = register_second_student(client)
    assert other.get("/api/availability").get_json()["availability"] == {}
    invalid = other.put(
        "/api/availability", json={"availability": {"2026-12-20": 1.25}}
    )
    assert invalid.status_code == 400


def test_subjects_endpoint_requires_authentication_and_write_csrf(client):
    anonymous = client.application.test_client()
    assert anonymous.get("/api/subjects").status_code == 401
    assert anonymous.post("/api/subjects", json={"name": "No auth"}).status_code == 401

    client.csrf_token = None
    assert client.post("/api/subjects", json={"name": "No CSRF"}).status_code == 403
