import pytest

from app import create_app, db


@pytest.fixture
def client():
    app = create_app("config.TestConfig")
    with app.app_context():
        db.create_all()
        yield app.test_client()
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
