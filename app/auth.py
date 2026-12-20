import hmac
import re
import secrets
from functools import wraps

from flask import Blueprint, g, jsonify, request, session
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from app import db
from app.models import User


bp = Blueprint("auth", __name__)
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$")
CSRF_HEADER = "X-CSRF-Token"


def _json_body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, (jsonify(error="JSON body must be an object"), 400)
    return data, None


def _require_csrf():
    expected = session.get("csrf_token")
    supplied = request.headers.get(CSRF_HEADER, "")
    if not expected or not supplied or not hmac.compare_digest(expected, supplied):
        return jsonify(error="Your session expired. Refresh and try again."), 403
    return None


def _authenticated_user():
    user_id = session.get("user_id")
    if user_id is None:
        return None
    user = db.session.get(User, user_id)
    if user is None:
        session.clear()
    return user


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        user = _authenticated_user()
        if user is None:
            return jsonify(error="Authentication required."), 401
        g.current_user = user
        return view(*args, **kwargs)

    return wrapped


def csrf_protected(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        csrf_error = _require_csrf()
        if csrf_error:
            return csrf_error
        return view(*args, **kwargs)

    return wrapped


@bp.get("/csrf")
def csrf_token():
    token = session.get("csrf_token")
    if token is None:
        token = secrets.token_urlsafe(32)
        session["csrf_token"] = token
    response = jsonify(csrf_token=token)
    response.headers["Cache-Control"] = "no-store"
    return response


@bp.post("/register")
def register():
    csrf_error = _require_csrf()
    if csrf_error:
        return csrf_error

    data, body_error = _json_body()
    if body_error:
        return body_error

    name = data.get("full_name")
    email = data.get("email")
    password = data.get("password")
    confirmation = data.get("confirm_password")

    if not isinstance(name, str) or not name.strip() or len(name.strip()) > 80:
        return jsonify(error="Enter your full name (up to 80 characters)."), 400
    if not isinstance(email, str) or len(email.strip()) > 320 or not EMAIL_PATTERN.fullmatch(email.strip()):
        return jsonify(error="Enter a valid email address."), 400
    email = email.strip().casefold()
    if not isinstance(password, str) or len(password) < 8 or len(password) > 128:
        return jsonify(error="Password must be between 8 and 128 characters."), 400
    if not isinstance(confirmation, str) or not hmac.compare_digest(password, confirmation):
        return jsonify(error="Passwords do not match."), 400

    user = User(
        name=name.strip(),
        email=email,
        password_hash=generate_password_hash(password),
    )
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify(error="An account with this email already exists."), 409

    session.clear()
    session.permanent = True
    session["user_id"] = user.id
    session["csrf_token"] = secrets.token_urlsafe(32)
    response = jsonify(user=user.to_dict(), csrf_token=session["csrf_token"])
    response.headers["Cache-Control"] = "no-store"
    return response, 201


@bp.post("/login")
def login():
    csrf_error = _require_csrf()
    if csrf_error:
        return csrf_error

    data, body_error = _json_body()
    if body_error:
        return body_error

    email = data.get("email")
    password = data.get("password")
    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify(error="Email and password are required."), 400

    user = User.query.filter_by(email=email.strip().casefold()).first()
    if user is None or not check_password_hash(user.password_hash, password):
        return jsonify(error="Email or password is incorrect."), 401

    session.clear()
    session.permanent = True
    session["user_id"] = user.id
    session["csrf_token"] = secrets.token_urlsafe(32)
    response = jsonify(user=user.to_dict(), csrf_token=session["csrf_token"])
    response.headers["Cache-Control"] = "no-store"
    return response


@bp.get("/me")
def current_account():
    user = _authenticated_user()
    if user is None:
        return jsonify(error="Authentication required."), 401
    response = jsonify(user=user.to_dict())
    response.headers["Cache-Control"] = "no-store"
    return response


@bp.patch("/profile")
def update_profile():
    csrf_error = _require_csrf()
    if csrf_error:
        return csrf_error

    user = _authenticated_user()
    if user is None:
        return jsonify(error="Authentication required."), 401

    data, body_error = _json_body()
    if body_error:
        return body_error

    allowed_fields = {"name": 80, "university": 120, "faculty": 120, "major": 120}
    if not data or any(field not in allowed_fields for field in data):
        return jsonify(error="Provide one or more valid profile fields."), 400

    for field, value in data.items():
        if not isinstance(value, str) or len(value.strip()) > allowed_fields[field]:
            return jsonify(error=f"{field} must be a string of at most {allowed_fields[field]} characters."), 400
        if field == "name" and not value.strip():
            return jsonify(error="Name cannot be empty."), 400
        setattr(user, field, value.strip() or None if field != "name" else value.strip())

    db.session.commit()
    return jsonify(user=user.to_dict())


@bp.post("/logout")
def logout():
    csrf_error = _require_csrf()
    if csrf_error:
        return csrf_error
    session.clear()
    response = jsonify(message="Logged out.")
    response.headers["Cache-Control"] = "no-store"
    return response
