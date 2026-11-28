"""
routes/industry.py — Industry partner API endpoints
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import date
from collections import Counter
import json

from models import db, User, StudentProfile, Skill, Internship, Application, CollegeProfile, CompanyProfile

industry_bp = Blueprint('industry', __name__, url_prefix='/api/industry')


def ok(data=None, message='Success', code=200):
    return jsonify({'success': True, 'data': data, 'message': message}), code


def err(message='Error', code=400):
    return jsonify({'success': False, 'message': message}), code


def require_industry(uid):
    user = User.query.get(uid)
    if not user or user.role != 'industry':
        return None, None
    return user, user.company_profile


# ── GET /api/industry/talent-search ──────────────────────────────────
@industry_bp.route('/talent-search', methods=['GET'])
@jwt_required()
def talent_search():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_industry(uid)
        if not cp:
            return err('Unauthorized', 403)

        skills_param = request.args.get('skills', '')
        min_cgpa     = float(request.args.get('min_cgpa', 0))
        location     = request.args.get('location', '').lower()
        semester     = request.args.get('semester', '')

        required_skills = [s.strip() for s in skills_param.split(',') if s.strip()]

        students = StudentProfile.query.all()
        results  = []

        for s in students:
            # CGPA filter
            if s.cgpa < min_cgpa:
                continue
            # Semester filter
            if semester and str(s.semester) != str(semester):
                continue
            # Location filter (college location — approximate)
            if location and location not in (s.college or '').lower():
                pass  # location not stored per student, skip hard filter

            student_skill_names = [sk.name.lower() for sk in s.skills]
            matched_skills = [r for r in required_skills
                              if r.lower() in student_skill_names]

            if required_skills and len(matched_skills) == 0:
                continue

            verified_skills = [sk.to_dict() for sk in s.skills if sk.verified]
            results.append({
                'id':                s.id,
                'name':              s.name,
                'college':           s.college,
                'branch':            s.branch,
                'semester':          s.semester,
                'cgpa':              s.cgpa,
                'passport_completeness': s.passport_completeness,
                'verified_skills':   verified_skills,
                'matched_skills':    matched_skills,
                'match_score':       len(matched_skills),
                'linkedin_url':      s.linkedin_url,
                'github_url':        s.github_url,
            })

        # Sort by match score then CGPA
        results.sort(key=lambda x: (x['match_score'], x['cgpa']), reverse=True)
        return ok(results)

    except Exception as e:
        return err(str(e), 500)


# ── POST /api/industry/internships ────────────────────────────────────
@industry_bp.route('/internships', methods=['POST'])
@jwt_required()
def post_internship():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_industry(uid)
        if not cp:
            return err('Unauthorized', 403)

        body   = request.get_json(silent=True) or {}
        skills = body.get('skills_required', [])

        deadline_str = body.get('deadline')
        deadline = date.fromisoformat(deadline_str) if deadline_str else None

        intr = Internship(
            company_id=cp.id,
            title=body.get('title', ''),
            company_name=cp.company_name,
            location=body.get('location', cp.location),
            type=body.get('type', 'remote'),
            domain=body.get('domain', ''),
            duration_weeks=int(body.get('duration_weeks', 8)),
            stipend=body.get('stipend', 'Unpaid'),
            skills_required=json.dumps(skills if isinstance(skills, list) else []),
            description=body.get('description', ''),
            status='active',
            deadline=deadline,
            seats=int(body.get('seats', 2)),
        )
        db.session.add(intr)
        db.session.commit()
        return ok(intr.to_dict(), 'Internship posted successfully!', 201)

    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── GET /api/industry/internships ─────────────────────────────────────
@industry_bp.route('/internships', methods=['GET'])
@jwt_required()
def get_my_internships():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_industry(uid)
        if not cp:
            return err('Unauthorized', 403)

        internships = Internship.query.filter_by(company_id=cp.id).all()
        result = []
        for i in internships:
            d = i.to_dict()
            d['application_count'] = len(i.applications)
            result.append(d)
        return ok(result)
    except Exception as e:
        return err(str(e), 500)


# ── PUT /api/industry/internships/<id> ───────────────────────────────
@industry_bp.route('/internships/<int:internship_id>', methods=['PUT'])
@jwt_required()
def update_internship(internship_id):
    try:
        uid = int(get_jwt_identity())
        user, cp = require_industry(uid)
        if not cp:
            return err('Unauthorized', 403)

        intr = Internship.query.filter_by(id=internship_id, company_id=cp.id).first()
        if not intr:
            return err('Internship not found', 404)

        body = request.get_json(silent=True) or {}
        for field in ['title', 'location', 'type', 'domain', 'description', 'stipend', 'status']:
            if field in body:
                setattr(intr, field, body[field])
        if 'duration_weeks' in body:
            intr.duration_weeks = int(body['duration_weeks'])
        if 'skills_required' in body:
            intr.skills_required = json.dumps(body['skills_required'])

        db.session.commit()
        return ok(intr.to_dict(), 'Internship updated')
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── GET /api/industry/applications ───────────────────────────────────
@industry_bp.route('/applications', methods=['GET'])
@jwt_required()
def get_applications():
    try:
        uid = int(get_jwt_identity())
        user, cp = require_industry(uid)
        if not cp:
            return err('Unauthorized', 403)

        my_internship_ids = [i.id for i in
                             Internship.query.filter_by(company_id=cp.id).all()]

        applications = Application.query.filter(
            Application.internship_id.in_(my_internship_ids)
        ).order_by(Application.applied_date.desc()).all()

        result = []
        for a in applications:
            d = a.to_dict()
            if a.student:
                d['student_skills'] = [s.to_dict() for s in a.student.skills if s.verified]
                d['github_url']     = a.student.github_url
                d['linkedin_url']   = a.student.linkedin_url
            result.append(d)
        return ok(result)
    except Exception as e:
        return err(str(e), 500)


# ── POST /api/industry/applications/<id>/shortlist ────────────────────
@industry_bp.route('/applications/<int:app_id>/shortlist', methods=['POST'])
@jwt_required()
def shortlist(app_id):
    try:
        uid = int(get_jwt_identity())
        user, cp = require_industry(uid)
        if not cp:
            return err('Unauthorized', 403)

        app_obj = Application.query.get(app_id)
        if not app_obj:
            return err('Application not found', 404)
        app_obj.status = 'shortlisted'
        db.session.commit()
        return ok(app_obj.to_dict(), 'Candidate shortlisted ✅')
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── POST /api/industry/applications/<id>/offer ────────────────────────
@industry_bp.route('/applications/<int:app_id>/offer', methods=['POST'])
@jwt_required()
def make_offer(app_id):
    try:
        uid = int(get_jwt_identity())
        user, cp = require_industry(uid)
        if not cp:
            return err('Unauthorized', 403)

        app_obj = Application.query.get(app_id)
        if not app_obj:
            return err('Application not found', 404)
        app_obj.status = 'offered'
        db.session.commit()
        return ok(app_obj.to_dict(), 'Offer extended 🎉')
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── POST /api/industry/applications/<id>/reject ───────────────────────
@industry_bp.route('/applications/<int:app_id>/reject', methods=['POST'])
@jwt_required()
def reject_application(app_id):
    try:
        uid = int(get_jwt_identity())
        user, cp = require_industry(uid)
        if not cp:
            return err('Unauthorized', 403)

        app_obj = Application.query.get(app_id)
        if not app_obj:
            return err('Application not found', 404)
        app_obj.status = 'rejected'
        db.session.commit()
        return ok(app_obj.to_dict(), 'Application rejected')
    except Exception as e:
        db.session.rollback()
        return err(str(e), 500)


# ── GET /api/industry/campus-connect ─────────────────────────────────
@industry_bp.route('/campus-connect', methods=['GET'])
@jwt_required()
def campus_connect():
    try:
        colleges = CollegeProfile.query.all()
        result   = []
        for col in colleges:
            # Aggregate stats from students (all students for now)
            students = StudentProfile.query.all()
            avg_cgpa = round(
                sum(s.cgpa for s in students) / len(students), 2) if students else 0
            all_skills = [sk.name for s in students for sk in s.skills if sk.verified]
            top_skills = [name for name, _ in Counter(all_skills).most_common(5)]

            result.append({
                **col.to_dict(),
                'student_count': len(students),
                'avg_cgpa':      avg_cgpa,
                'top_skills':    top_skills,
            })
        return ok(result)
    except Exception as e:
        return err(str(e), 500)
