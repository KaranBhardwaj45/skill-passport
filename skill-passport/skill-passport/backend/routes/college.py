"""
routes/college.py — College admin API endpoints
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import date
from collections import Counter

from models import db, User, StudentProfile, Skill, Internship, Application, LogbookEntry, CollegeProfile

college_bp = Blueprint('college', __name__, url_prefix='/api/college')


def ok(data=None, message='Success', code=200):
    return jsonify({'success': True, 'data': data, 'message': message}), code


def err(message='Error', code=400):
    return jsonify({'success': False, 'message': message}), code


def require_college(uid):
    user = User.query.get(uid)
    if not user or user.role != 'college':
        return None, None
    return user, user.college_profile


# ── GET /api/college/dashboard ────────────────────────────────────────
@college_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def dashboard():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_college(uid)
        if not cp:
            return err('College profile not found', 403)

        all_students   = StudentProfile.query.all()
        total_students = len(all_students)

        students_with_internships = len([
            s for s in all_students
            if any(a.status not in ('rejected',) for a in s.applications)
        ])
        pct_internships = round((students_with_internships / total_students * 100) if total_students else 0)

        # Skill analytics
        all_skills = Skill.query.all()
        skill_counts = Counter(s.name for s in all_skills)
        top_skills   = skill_counts.most_common(8)

        # Weak skills = skills with low verified count relative to total
        verified_counts = Counter(s.name for s in all_skills if s.verified)
        weak_skills = [
            name for name, total in skill_counts.most_common()
            if verified_counts.get(name, 0) / total < 0.3 and total >= 2
        ][:5]

        # Pending logbook approvals
        pending_count = LogbookEntry.query.filter_by(faculty_approved=False).count()

        # Recent activity (last 5 applications)
        recent_apps = Application.query.order_by(Application.applied_date.desc()).limit(5).all()
        recent_activity = []
        for app in recent_apps:
            recent_activity.append({
                'type':    'application',
                'student': app.student.name if app.student else 'Unknown',
                'action':  f"Applied to {app.internship.title if app.internship else 'internship'}",
                'date':    app.applied_date.isoformat() if app.applied_date else None,
                'status':  app.status,
            })

        return ok({
            'total_students':             total_students,
            'students_with_internships':  students_with_internships,
            'pct_internships':            pct_internships,
            'total_skills_tested':        len(all_skills),
            'verified_skills':            len([s for s in all_skills if s.verified]),
            'pending_logbook_approvals':  pending_count,
            'top_skills':                 [{'name': n, 'count': c} for n, c in top_skills],
            'weak_skills':                weak_skills,
            'recent_activity':            recent_activity,
            'nep_compliant_count':        students_with_internships,
        })
    except Exception as e:
        return err(str(e), 500)


# ── GET /api/college/students ─────────────────────────────────────────
@college_bp.route('/students', methods=['GET'])
@jwt_required()
def get_students():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_college(uid)
        if not cp:
            return err('Unauthorized', 403)

        search = request.args.get('q', '').lower()
        branch = request.args.get('branch', '')

        query = StudentProfile.query
        if branch:
            query = query.filter(StudentProfile.branch.ilike(f'%{branch}%'))

        students = query.all()
        if search:
            students = [s for s in students if search in s.name.lower()
                        or search in (s.roll_no or '').lower()]

        result = []
        for s in students:
            internship_status = 'None'
            if s.applications:
                latest = sorted(s.applications, key=lambda a: a.applied_date or date.min, reverse=True)[0]
                internship_status = latest.status.title()

            result.append({
                **s.to_dict(),
                'internship_status': internship_status,
                'verified_skills':   len([sk for sk in s.skills if sk.verified]),
                'total_skills':      len(s.skills),
            })

        return ok(result)
    except Exception as e:
        return err(str(e), 500)


# ── GET /api/college/skill-heatmap ───────────────────────────────────
@college_bp.route('/skill-heatmap', methods=['GET'])
@jwt_required()
def skill_heatmap():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_college(uid)
        if not cp:
            return err('Unauthorized', 403)

        all_skills    = Skill.query.all()
        skill_counter = Counter(s.name for s in all_skills)
        verified_cntr = Counter(s.name for s in all_skills if s.verified)

        heatmap = [
            {
                'skill':    name,
                'total':    total,
                'verified': verified_cntr.get(name, 0),
                'pct_verified': round(verified_cntr.get(name, 0) / total * 100)
            }
            for name, total in skill_counter.most_common(20)
        ]
        return ok(heatmap)
    except Exception as e:
        return err(str(e), 500)


# ── GET /api/college/logbook/pending ─────────────────────────────────
@college_bp.route('/logbook/pending', methods=['GET'])
@jwt_required()
def pending_logbook():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_college(uid)
        if not cp:
            return err('Unauthorized', 403)

        entries = LogbookEntry.query.filter_by(faculty_approved=False).order_by(
            LogbookEntry.date.desc()).all()
        return ok([e.to_dict() for e in entries])
    except Exception as e:
        return err(str(e), 500)


# ── POST /api/college/logbook/<id>/approve ────────────────────────────
@college_bp.route('/logbook/<int:entry_id>/approve', methods=['POST'])
@jwt_required()
def approve_logbook(entry_id):
    try:
        uid = int(get_jwt_identity())
        user, cp = require_college(uid)
        if not cp:
            return err('Unauthorized', 403)

        entry = LogbookEntry.query.get(entry_id)
        if not entry:
            return err('Entry not found', 404)

        entry.faculty_approved = True
        entry.approved_by      = cp.placement_officer or 'Faculty'
        entry.approved_date    = date.today()
        db.session.commit()
        return ok(entry.to_dict(), 'Entry approved ✅')
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── POST /api/college/logbook/<id>/reject ─────────────────────────────
@college_bp.route('/logbook/<int:entry_id>/reject', methods=['POST'])
@jwt_required()
def reject_logbook(entry_id):
    try:
        uid = int(get_jwt_identity())
        user, cp = require_college(uid)
        if not cp:
            return err('Unauthorized', 403)

        entry = LogbookEntry.query.get(entry_id)
        if not entry:
            return err('Entry not found', 404)

        # Mark as rejected (reusing approved_by field with prefix)
        entry.faculty_approved = False
        entry.approved_by      = 'REJECTED'
        db.session.commit()
        return ok({}, 'Entry rejected')
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── GET /api/college/internships ──────────────────────────────────────
@college_bp.route('/internships', methods=['GET'])
@jwt_required()
def get_internships():
    try:
        internships = Internship.query.filter_by(status='active').all()
        return ok([i.to_dict() for i in internships])
    except Exception as e:
        return err(str(e), 500)


# ── POST /api/college/internships ─────────────────────────────────────
@college_bp.route('/internships', methods=['POST'])
@jwt_required()
def create_internship():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_college(uid)
        if not cp:
            return err('Unauthorized', 403)

        body = request.get_json(silent=True) or {}
        import json as _json
        skills = body.get('skills_required', [])

        intr = Internship(
            title=body.get('title', ''),
            company_name=body.get('company_name', cp.college_name),
            location=body.get('location', cp.location),
            type=body.get('type', 'remote'),
            domain=body.get('domain', ''),
            duration_weeks=int(body.get('duration_weeks', 8)),
            stipend=body.get('stipend', 'Unpaid'),
            skills_required=_json.dumps(skills if isinstance(skills, list) else []),
            description=body.get('description', ''),
            status='active',
            deadline=date.fromisoformat(body['deadline']) if body.get('deadline') else None,
            seats=int(body.get('seats', 2)),
        )
        db.session.add(intr)
        db.session.commit()
        return ok(intr.to_dict(), 'Internship posted', 201)
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── GET /api/college/analytics/skills ────────────────────────────────
@college_bp.route('/analytics/skills', methods=['GET'])
@jwt_required()
def analytics_skills():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_college(uid)
        if not cp:
            return err('Unauthorized', 403)

        # Branch-wise skill distribution
        students  = StudentProfile.query.all()
        branches  = {}
        for s in students:
            branch = s.branch or 'Unknown'
            if branch not in branches:
                branches[branch] = {'total': 0, 'verified': 0, 'skills': Counter()}
            branches[branch]['total'] += 1
            for sk in s.skills:
                branches[branch]['skills'][sk.name] += 1
                if sk.verified:
                    branches[branch]['verified'] += 1

        result = []
        for branch, data in branches.items():
            result.append({
                'branch':        branch,
                'student_count': data['total'],
                'verified_skills': data['verified'],
                'top_skills':    [{'name': n, 'count': c}
                                  for n, c in data['skills'].most_common(5)]
            })

        return ok(result)
    except Exception as e:
        return err(str(e), 500)


# ── GET /api/college/analytics/placements ────────────────────────────
@college_bp.route('/analytics/placements', methods=['GET'])
@jwt_required()
def analytics_placements():
    try:
        apps = Application.query.all()
        status_counts = Counter(a.status for a in apps)
        domain_counts = Counter(
            a.internship.domain for a in apps if a.internship
        )
        return ok({
            'status_distribution': dict(status_counts),
            'domain_distribution': dict(domain_counts.most_common(8)),
            'total_applications':  len(apps),
        })
    except Exception as e:
        return err(str(e), 500)
