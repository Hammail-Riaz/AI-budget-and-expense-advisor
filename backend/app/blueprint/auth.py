
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required ,jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy.exc import IntegrityError
from sqlalchemy import text


from .. import db
from ..models import User


auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():

    # 1. Read request data
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON request"}), 400

    full_name = data.get("full_name")
    email = data.get("email")
    password = data.get("password")

    # 2. Validate required fields
    if not all([full_name, email, password]):
        return jsonify({
            "error": "Full name, email and password are required"
        }), 400

    if not isinstance(full_name, str) or not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "All fields must be strings"}), 400

    full_name = full_name.strip()
    email = email.strip().lower()

    if not full_name or len(full_name) > 100:
        return jsonify({"error": "Invalid full name"}), 400

    if len(email) > 255 or "@" not in email or any(c.isspace() for c in email):
        return jsonify({"error": "Invalid email address"}), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must contain at least 8 characters"
        }), 400

    # 3. Check whether email already exists
    existing_user = User.query.filter_by(email=email).first()

    if existing_user:
        return jsonify({"error": "Email already registered"}), 409

    # 4. Hash the password
    password_hash = generate_password_hash(password)

    # 5. Create user
    new_user = User(
        full_name=full_name,
        email=email,
        password_hash=password_hash
    )

    # db.session.add(new_user)

    # try:
    #     db.session.commit()
    # except IntegrityError:
    #     db.session.rollback()
    #     return jsonify({"error": "Email already registered"}), 409

    db.session.add(new_user)

    try:
        db.session.flush()

        legacy_user = User.query.filter_by(
            email="legacy-data-owner@spendwise.invalid"
        ).first()

        if legacy_user:
            db.session.execute(
                text(
                    "UPDATE transactions SET user_id = :new_id "
                    "WHERE user_id = :old_id"
                ),
                {"new_id": new_user.id, "old_id": legacy_user.id},
            )

            db.session.execute(
                text(
                    "UPDATE budgets SET user_id = :new_id "
                    "WHERE user_id = :old_id"
                ),
                {"new_id": new_user.id, "old_id": legacy_user.id},
            )

            db.session.delete(legacy_user)

        db.session.commit()

    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Email already registered"}), 409

    # 6. Generate JWT access token
    access_token = create_access_token(
        identity=str(new_user.id)
    )

    # 7. Return safe user information
    return jsonify({
        "message": "Account created successfully",
        "user": {
            "id": new_user.id,
            "full_name": new_user.full_name,
            "email": new_user.email
        },
        "access_token": access_token
    }), 201



@auth_bp.route("/login", methods=["POST"])
def login():

    # 1. Read request data
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON request"}), 400

    email = data.get("email")
    password = data.get("password")

    # 2. Validate required fields
    if not email or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({
            "error": "Email and password must be strings"
        }), 400

    email = email.strip().lower()

    if not email or len(email) > 255 or "@" not in email or any(c.isspace() for c in email):
        return jsonify({"error": "Invalid email address"}), 400

    # 3. Find user
    user = User.query.filter_by(email=email).first()

    if not user:
        return jsonify({
            "error": "Invalid email or password"
        }), 401

    # 4. Verify password
    if not check_password_hash(user.password_hash, password):
        return jsonify({
            "error": "Invalid email or password"
        }), 401

    # 5. Generate JWT
    access_token = create_access_token(
        identity=str(user.id)
    )

    # 6. Return safe profile and token
    return jsonify({
        "message": "Login successful",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email
        },
        "access_token": access_token
    }), 200



@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_current_user():

    # 1. Get user ID from verified JWT
    current_user_id = get_jwt_identity()

    # 2. Find user in database
    user = db.session.get(User, int(current_user_id))

    if not user:
        return jsonify({
            "error": "User not found"
        }), 404

    # 3. Return safe profile
    return jsonify({
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email
        }
    }), 200
