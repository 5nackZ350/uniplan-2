import pytest

from app import create_app, db
from app.models import User
from werkzeug.security import check_password_hash


@pytest.fixture
def client():
    app = create_app("config.TestConfig")
    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def csrf_headers(client):
    token_response = client.get("/api/auth/csrf")
    assert token_response.status_code == 200
    return {"X-CSRF-Token": token_response.get_json()["csrf_token"]}


def register(client, **overrides):
    payload = {
        "full_name": "Ada Lovelace",
        "email": "ada@example.edu",
        "password": "correct horse battery staple",
        "confirm_password": "correct horse battery staple",
    }
    payload.update(overrides)
    return client.post("/api/auth/register", json=payload, headers=csrf_headers(client))


def test_register_hashes_password_and_logs_user_in(client):
    response = register(client)

    assert response.status_code == 201
    body = response.get_json()
    assert body["user"]["name"] == "Ada Lovelace"
    assert body["user"]["email"] == "ada@example.edu"
    assert "password" not in body["user"]
    assert client.get("/api/auth/me").get_json()["user"]["id"] == body["user"]["id"]

    user = db.session.get(User, body["user"]["id"])
    assert user.password_hash != "correct horse battery staple"
    assert check_password_hash(user.password_hash, "correct horse battery staple")


def test_registration_rejects_duplicate_email_case_insensitively(client):
    assert register(client).status_code == 201
    duplicate = register(client, email="ADA@EXAMPLE.EDU")
    assert duplicate.status_code == 409


@pytest.mark.parametrize(
    "payload, expected_status",
    [
        ({"full_name": "", "email": "a@example.edu", "password": "12345678", "confirm_password": "12345678"}, 400),
        ({"full_name": "Ada", "email": "not-an-email", "password": "12345678", "confirm_password": "12345678"}, 400),
        ({"full_name": "Ada", "email": "a@example.edu", "password": "short", "confirm_password": "short"}, 400),
        ({"full_name": "Ada", "email": "a@example.edu", "password": "long enough password", "confirm_password": "different password"}, 400),
    ],
)
def test_registration_validates_fields(client, payload, expected_status):
    assert client.post("/api/auth/register", json=payload, headers=csrf_headers(client)).status_code == expected_status


def test_login_rejects_invalid_credentials_and_accepts_valid_credentials(client):
    register(client)
    client.post("/api/auth/logout", headers=csrf_headers(client))

    invalid = client.post(
        "/api/auth/login",
        json={"email": "ada@example.edu", "password": "incorrect"},
        headers=csrf_headers(client),
    )
    assert invalid.status_code == 401

    valid = client.post(
        "/api/auth/login",
        json={"email": "ADA@EXAMPLE.EDU", "password": "correct horse battery staple"},
        headers=csrf_headers(client),
    )
    assert valid.status_code == 200
    assert valid.get_json()["user"]["email"] == "ada@example.edu"
    assert client.get("/api/auth/me").status_code == 200


def test_logout_clears_session_and_requires_csrf(client):
    register(client)
    missing_csrf = client.post("/api/auth/logout")
    assert missing_csrf.status_code == 403
    assert client.get("/api/auth/me").status_code == 200

    logged_out = client.post("/api/auth/logout", headers=csrf_headers(client))
    assert logged_out.status_code == 200
    assert client.get("/api/auth/me").status_code == 401


def test_profile_update_requires_login_and_validates_fields(client):
    headers = csrf_headers(client)
    response = client.patch("/api/auth/profile", json={"major": "Engineering"}, headers=headers)
    assert response.status_code == 401

    register(client)
    response = client.patch(
        "/api/auth/profile",
        json={"university": "Example University", "major": "Computer Engineering"},
        headers=csrf_headers(client),
    )
    assert response.status_code == 200
    assert response.get_json()["user"]["major"] == "Computer Engineering"


def test_auth_cors_allows_credentials_only_from_configured_frontend(client):
    allowed = client.options(
        "/api/auth/login",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,x-csrf-token",
        },
    )
    assert allowed.headers["Access-Control-Allow-Origin"] == "http://localhost:5173"
    assert allowed.headers["Access-Control-Allow-Credentials"] == "true"

    denied = client.options(
        "/api/auth/login",
        headers={
            "Origin": "https://untrusted.example",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert "Access-Control-Allow-Origin" not in denied.headers
