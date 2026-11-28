"""
routes/auth.py — Authentication routes: register, login, /me
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash

from models import db, User, StudentProfile, CollegeProfile, CompanyProfile

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


def ok(data=None, message='Success', code=200):
    return jsonify({'success': True, 'data': data, 'message': message}), code


def err(message='Error', code=400):
    return jsonify({'success': False, 'message': message}), code


# ── POST /api/auth/register ───────────────────────────────────────────
@auth_bp.route('/register', methods=['POST'])
def register():
    try:
        body = request.get_json(silent=True) or {}
        email    = body.get('email', '').strip().lower()
        password = body.get('password', '')
        role     = body.get('role', 'student')  # student | college | industry

        if not email or not password:
            return err('Email and password are required')
        if role not in ('student', 'college', 'industry'):
            return err('Invalid role. Must be student, college, or industry')
        if User.query.filter_by(email=email).first():
            return err('Email already registered', 409)

        user = User(
            email=email,
            password_hash=generate_password_hash(password),
            role=role
        )
        db.session.add(user)
        db.session.flush()

        # Create matching profile
        if role == 'student':
            profile = StudentProfile(
                user_id=user.id,
                name=body.get('name', email.split('@')[0].title()),
                roll_no=body.get('roll_no', ''),
                college=body.get('college', ''),
                branch=body.get('branch', ''),
                semester=int(body.get('semester', 5)),
                cgpa=float(body.get('cgpa', 0.0)),
                phone=body.get('phone', ''),
                avatar_seed=email[:5]
            )
            db.session.add(profile)

        elif role == 'college':
            profile = CollegeProfile(
                user_id=user.id,
                college_name=body.get('college_name', ''),
                location=body.get('location', ''),
                placement_officer=body.get('placement_officer', '')
            )
            db.session.add(profile)

        elif role == 'industry':
            profile = CompanyProfile(
                user_id=user.id,
                company_name=body.get('company_name', ''),
                industry=body.get('industry', ''),
                location=body.get('location', ''),
                contact_person=body.get('contact_person', '')
            )
            db.session.add(profile)

        db.session.commit()

        token = create_access_token(identity=str(user.id))
        return ok({
            'token': token,
            'user': user.to_dict()
        }, 'Registration successful', 201)

    except Exception as e:
        db.session.rollback()
        return err(f'Registration failed: {str(e)}', 500)


# ── POST /api/auth/login ──────────────────────────────────────────────
@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        body     = request.get_json(silent=True) or {}
        email    = body.get('email', '').strip().lower()
        password = body.get('password', '')

        if not email or not password:
            return err('Email and password are required')

        user = User.query.filter_by(email=email).first()
        if not user or not check_password_hash(user.password_hash, password):
            return err('Invalid email or password', 401)

        token = create_access_token(identity=str(user.id))

        # Build profile data based on role
        profile = None
        if user.role == 'student' and user.student_profile:
            profile = user.student_profile.to_dict()
        elif user.role == 'college' and user.college_profile:
            profile = user.college_profile.to_dict()
        elif user.role == 'industry' and user.company_profile:
            profile = user.company_profile.to_dict()

        return ok({
            'token':   token,
            'user':    user.to_dict(),
            'profile': profile
        }, 'Login successful')

    except Exception as e:
        return err(f'Login failed: {str(e)}', 500)


# ── POST /api/auth/reset-password ─────────────────────────────────────
@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    """Allow password reset — for demo use and self-service recovery"""
    try:
        body     = request.get_json(silent=True) or {}
        email    = body.get('email', '').strip().lower()
        new_pass = body.get('new_password', '')

        if not email or not new_pass:
            return err('Email and new_password are required')
        if len(new_pass) < 6:
            return err('Password must be at least 6 characters')

        user = User.query.filter_by(email=email).first()
        if not user:
            return err('No account found with this email', 404)

        user.password_hash = generate_password_hash(new_pass)
        db.session.commit()

        return ok({'email': email}, 'Password reset successful. You can now log in.')

    except Exception as e:
        db.session.rollback()
        return err(f'Reset failed: {str(e)}', 500)


# ── GET /api/auth/me ──────────────────────────────────────────────────
@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    try:
        user_id = int(get_jwt_identity())
        user    = User.query.get(user_id)
        if not user:
            return err('User not found', 404)

        profile = None
        if user.role == 'student' and user.student_profile:
            profile = user.student_profile.to_dict()
        elif user.role == 'college' and user.college_profile:
            profile = user.college_profile.to_dict()
        elif user.role == 'industry' and user.company_profile:
            profile = user.company_profile.to_dict()

        return ok({
            'user':    user.to_dict(),
            'profile': profile
        })
    except Exception as e:
        return err(f'Error fetching profile: {str(e)}', 500)
