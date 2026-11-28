"""
routes/student.py — All student-facing API endpoints
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import date, datetime
import json

from models import db, User, StudentProfile, Skill, Internship, Application, LogbookEntry, SkillTest, CreditRecord

student_bp = Blueprint('student', __name__, url_prefix='/api/student')


def ok(data=None, message='Success', code=200):
    return jsonify({'success': True, 'data': data, 'message': message}), code


def err(message='Error', code=400):
    return jsonify({'success': False, 'message': message}), code


def get_student(user_id):
    user = User.query.get(user_id)
    if not user or user.role != 'student':
        return None, None
    return user, user.student_profile


# ── GET /api/student/passport ─────────────────────────────────────────
@student_bp.route('/passport', methods=['GET'])
@jwt_required()
def get_passport():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)

        sp.calculate_completeness()
        db.session.commit()

        total_hours = sum(e.hours_worked for e in sp.logbook)
        approved_hours = sum(e.hours_worked for e in sp.logbook if e.faculty_approved)

        return ok({
            'profile':         sp.to_dict(),
            'skills':          [s.to_dict() for s in sp.skills],
            'applications':    [a.to_dict() for a in sp.applications],
            'credits':         [c.to_dict() for c in sp.credits],
            'total_logbook_hours':    total_hours,
            'approved_logbook_hours': approved_hours,
            'verified_skills_count':  len([s for s in sp.skills if s.verified]),
            'total_skills_count':     len(sp.skills),
        })
    except Exception as e:
        return err(str(e), 500)


# ── PUT /api/student/passport ─────────────────────────────────────────
@student_bp.route('/passport', methods=['PUT'])
@jwt_required()
def update_passport():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)

        body = request.get_json(silent=True) or {}
        allowed = ['name', 'roll_no', 'college', 'branch', 'semester',
                   'cgpa', 'phone', 'bio', 'linkedin_url', 'github_url']
        for field in allowed:
            if field in body:
                setattr(sp, field, body[field])

        sp.calculate_completeness()
        db.session.commit()
        return ok(sp.to_dict(), 'Profile updated')
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── GET /api/student/skills ───────────────────────────────────────────
@student_bp.route('/skills', methods=['GET'])
@jwt_required()
def get_skills():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)
        return ok([s.to_dict() for s in sp.skills])
    except Exception as e:
        return err(str(e), 500)


# ── POST /api/student/skills ──────────────────────────────────────────
@student_bp.route('/skills', methods=['POST'])
@jwt_required()
def add_skill():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)

        body = request.get_json(silent=True) or {}
        name = body.get('name', '').strip()
        if not name:
            return err('Skill name is required')

        skill = Skill(
            student_id=sp.id,
            name=name,
            category=body.get('category', 'technical'),
            level=body.get('level', 'beginner'),
            verified=False,
            earned_date=date.today()
        )
        db.session.add(skill)
        sp.calculate_completeness()
        db.session.commit()
        return ok(skill.to_dict(), 'Skill added', 201)
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── POST /api/student/skills/test ─────────────────────────────────────
@student_bp.route('/skills/test', methods=['POST'])
@jwt_required()
def submit_skill_test():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)

        body       = request.get_json(silent=True) or {}
        skill_name = body.get('skill_name', '').strip()
        answers    = body.get('answers', [])   # list of ints (chosen option indices)

        if not skill_name:
            return err('skill_name is required')

        # Fetch questions for this skill
        questions = SkillTest.query.filter_by(skill_name=skill_name).limit(5).all()
        if not questions:
            return err(f'No test available for skill: {skill_name}', 404)

        # Grade
        correct = 0
        for i, q in enumerate(questions):
            if i < len(answers) and answers[i] == q.correct_answer:
                correct += 1

        score   = round((correct / len(questions)) * 100)
        passed  = score >= 70

        badge_awarded = False
        if passed:
            # Check if already verified
            existing = Skill.query.filter_by(student_id=sp.id, name=skill_name).first()
            if existing:
                existing.verified    = True
                existing.verified_by = 'AI Test'
                existing.level       = 'intermediate' if existing.level == 'beginner' else existing.level
            else:
                new_skill = Skill(
                    student_id=sp.id,
                    name=skill_name, category='technical',
                    level='intermediate', verified=True,
                    verified_by='AI Test', earned_date=date.today()
                )
                db.session.add(new_skill)
            badge_awarded = True
            sp.calculate_completeness()
            db.session.commit()

        return ok({
            'skill_name':    skill_name,
            'score':         score,
            'correct':       correct,
            'total':         len(questions),
            'passed':        passed,
            'badge_awarded': badge_awarded,
        }, f'Test completed! You scored {score}%')

    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── GET /api/student/skills/test/<skill_name> ─────────────────────────
@student_bp.route('/skills/test/<skill_name>', methods=['GET'])
@jwt_required()
def get_test_questions(skill_name):
    """Return test questions (without answers) for a skill"""
    try:
        questions = SkillTest.query.filter_by(skill_name=skill_name).limit(5).all()
        if not questions:
            return err(f'No test available for: {skill_name}', 404)
        return ok([q.to_dict(include_answer=False) for q in questions])
    except Exception as e:
        return err(str(e), 500)


# ── GET /api/student/internships ──────────────────────────────────────
@student_bp.route('/internships', methods=['GET'])
@jwt_required()
def get_internships():
    try:
        domain   = request.args.get('domain', '')
        location = request.args.get('location', '')
        itype    = request.args.get('type', '')

        query = Internship.query.filter_by(status='active')
        if domain:
            query = query.filter(Internship.domain.ilike(f'%{domain}%'))
        if location:
            query = query.filter(Internship.location.ilike(f'%{location}%'))
        if itype:
            query = query.filter_by(type=itype)

        internships = query.all()
        return ok([i.to_dict() for i in internships])
    except Exception as e:
        return err(str(e), 500)


# ── POST /api/student/apply/<internship_id> ───────────────────────────
@student_bp.route('/apply/<int:internship_id>', methods=['POST'])
@jwt_required()
def apply_internship(internship_id):
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)

        internship = Internship.query.get(internship_id)
        if not internship:
            return err('Internship not found', 404)
        if internship.status != 'active':
            return err('This internship is no longer accepting applications')

        # Check duplicate
        existing = Application.query.filter_by(
            student_id=sp.id, internship_id=internship_id).first()
        if existing:
            return err('You have already applied to this internship', 409)

        app_obj = Application(
            student_id=sp.id,
            internship_id=internship_id,
            status='applied',
            applied_date=date.today()
        )
        db.session.add(app_obj)
        db.session.commit()
        return ok(app_obj.to_dict(), 'Applied successfully!', 201)
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── GET /api/student/applications ────────────────────────────────────
@student_bp.route('/applications', methods=['GET'])
@jwt_required()
def get_applications():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)
        return ok([a.to_dict() for a in sp.applications])
    except Exception as e:
        return err(str(e), 500)


# ── GET /api/student/logbook ──────────────────────────────────────────
@student_bp.route('/logbook', methods=['GET'])
@jwt_required()
def get_logbook():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)

        entries = sorted(sp.logbook, key=lambda e: e.date, reverse=True)
        total_hours = sum(e.hours_worked for e in entries)
        return ok({
            'entries':     [e.to_dict() for e in entries],
            'total_hours': total_hours,
            'required_hours': 200
        })
    except Exception as e:
        return err(str(e), 500)


# ── POST /api/student/logbook ─────────────────────────────────────────
@student_bp.route('/logbook', methods=['POST'])
@jwt_required()
def add_logbook_entry():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)

        body  = request.get_json(silent=True) or {}
        title = body.get('title', '').strip()
        desc  = body.get('description', '').strip()
        if not title or not desc:
            return err('Title and description are required')

        raw_date = body.get('date', str(date.today()))
        try:
            entry_date = date.fromisoformat(raw_date)
        except Exception:
            entry_date = date.today()

        entry = LogbookEntry(
            student_id=sp.id,
            internship_id=body.get('internship_id'),
            date=entry_date,
            title=title,
            description=desc,
            hours_worked=float(body.get('hours_worked', 8.0)),
            faculty_approved=False
        )
        db.session.add(entry)
        db.session.commit()
        return ok(entry.to_dict(), 'Logbook entry added', 201)
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── GET /api/student/credits ──────────────────────────────────────────
@student_bp.route('/credits', methods=['GET'])
@jwt_required()
def get_credits():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)

        credits        = sp.credits
        total_credits  = sum(c.credits_earned for c in credits)
        nep_compliant  = any(c.nep_compliant for c in credits)

        # NEP checklist
        total_hours = sum(e.hours_worked for e in sp.logbook)
        has_internship = len(sp.applications) > 0
        has_logbook    = len(sp.logbook) > 0
        has_report     = total_hours >= 100
        has_verified   = any(s.verified for s in sp.skills)

        checklist = [
            {'item': 'Internship Application Submitted',  'done': has_internship},
            {'item': 'Logbook Entries Started',           'done': has_logbook},
            {'item': 'Completed 100+ Hours',              'done': has_report},
            {'item': 'At Least 1 Verified Skill Badge',   'done': has_verified},
            {'item': 'Faculty Logbook Approval Obtained', 'done': any(e.faculty_approved for e in sp.logbook)},
        ]

        return ok({
            'records':       [c.to_dict() for c in credits],
            'total_credits': total_credits,
            'required_credits': 4,
            'nep_compliant': nep_compliant,
            'checklist':     checklist,
            'logbook_hours': total_hours,
        })
    except Exception as e:
        return err(str(e), 500)


# ── GET /api/student/passport/qr-data ────────────────────────────────
@student_bp.route('/passport/qr-data', methods=['GET'])
@jwt_required()
def get_qr_data():
    try:
        uid = int(get_jwt_identity())
        user, sp = get_student(uid)
        if not sp:
            return err('Student profile not found', 404)

        verified_skills = [s.name for s in sp.skills if s.verified]
        return ok({
            'unique_id':      f'SP-{sp.id:05d}',
            'name':           sp.name,
            'college':        sp.college,
            'branch':         sp.branch,
            'semester':       sp.semester,
            'verified_skills': verified_skills,
            'verified_count': len(verified_skills),
            'passport_score': sp.passport_completeness,
            'issued_at':      datetime.utcnow().isoformat(),
            'verify_url':     f'https://skillpassport.in/verify/SP-{sp.id:05d}',
        })
    except Exception as e:
        return err(str(e), 500)
