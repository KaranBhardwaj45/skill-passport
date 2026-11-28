"""
models.py — SQLAlchemy database models for Skill Passport Platform
"""
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, date
import json

db = SQLAlchemy()


# ─────────────────────────────────────────────
#  User (authentication)
# ─────────────────────────────────────────────
class User(db.Model):
    __tablename__ = 'users'

    id            = db.Column(db.Integer, primary_key=True)
    email         = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role          = db.Column(db.String(20), nullable=False)   # student | college | industry
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    student_profile = db.relationship('StudentProfile', backref='user', uselist=False, cascade='all, delete-orphan')
    college_profile = db.relationship('CollegeProfile', backref='user', uselist=False, cascade='all, delete-orphan')
    company_profile = db.relationship('CompanyProfile', backref='user', uselist=False, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id':         self.id,
            'email':      self.email,
            'role':       self.role,
            'created_at': self.created_at.isoformat()
        }


# ─────────────────────────────────────────────
#  Student Profile
# ─────────────────────────────────────────────
class StudentProfile(db.Model):
    __tablename__ = 'student_profiles'

    id                    = db.Column(db.Integer, primary_key=True)
    user_id               = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    name                  = db.Column(db.String(100), nullable=False)
    roll_no               = db.Column(db.String(30))
    college               = db.Column(db.String(150))
    branch                = db.Column(db.String(80))
    semester              = db.Column(db.Integer, default=5)
    cgpa                  = db.Column(db.Float, default=0.0)
    phone                 = db.Column(db.String(15))
    bio                   = db.Column(db.Text)
    linkedin_url          = db.Column(db.String(200))
    github_url            = db.Column(db.String(200))
    passport_completeness = db.Column(db.Integer, default=30)  # 0-100
    avatar_seed           = db.Column(db.String(50))           # for color generation

    # Relationships
    skills       = db.relationship('Skill', backref='student', cascade='all, delete-orphan')
    applications = db.relationship('Application', backref='student', cascade='all, delete-orphan')
    logbook      = db.relationship('LogbookEntry', backref='student', cascade='all, delete-orphan')
    credits      = db.relationship('CreditRecord', backref='student', cascade='all, delete-orphan')

    def calculate_completeness(self):
        """Recalculate passport completeness percentage"""
        score = 0
        if self.name:            score += 10
        if self.roll_no:         score += 5
        if self.college:         score += 10
        if self.branch:          score += 5
        if self.cgpa:            score += 5
        if self.phone:           score += 5
        if self.bio:             score += 10
        if self.linkedin_url:    score += 10
        if self.github_url:      score += 10
        verified = [s for s in self.skills if s.verified]
        score += min(len(verified) * 5, 20)  # up to 20 pts for verified skills
        if self.applications:    score += 10
        self.passport_completeness = min(score, 100)
        return self.passport_completeness

    def to_dict(self):
        return {
            'id':                    self.id,
            'user_id':               self.user_id,
            'name':                  self.name,
            'roll_no':               self.roll_no,
            'college':               self.college,
            'branch':                self.branch,
            'semester':              self.semester,
            'cgpa':                  self.cgpa,
            'phone':                 self.phone,
            'bio':                   self.bio,
            'linkedin_url':          self.linkedin_url,
            'github_url':            self.github_url,
            'passport_completeness': self.passport_completeness,
            'avatar_seed':           self.avatar_seed,
        }


# ─────────────────────────────────────────────
#  Skill
# ─────────────────────────────────────────────
class Skill(db.Model):
    __tablename__ = 'skills'

    id          = db.Column(db.Integer, primary_key=True)
    student_id  = db.Column(db.Integer, db.ForeignKey('student_profiles.id'), nullable=False)
    name        = db.Column(db.String(80), nullable=False)
    category    = db.Column(db.String(30))    # technical | soft | domain
    level       = db.Column(db.String(20))    # beginner | intermediate | advanced
    verified    = db.Column(db.Boolean, default=False)
    verified_by = db.Column(db.String(100))   # 'AI Test' | supervisor name
    earned_date = db.Column(db.Date, default=date.today)

    def to_dict(self):
        return {
            'id':          self.id,
            'student_id':  self.student_id,
            'name':        self.name,
            'category':    self.category,
            'level':       self.level,
            'verified':    self.verified,
            'verified_by': self.verified_by,
            'earned_date': self.earned_date.isoformat() if self.earned_date else None,
        }


# ─────────────────────────────────────────────
#  Internship Listing
# ─────────────────────────────────────────────
class Internship(db.Model):
    __tablename__ = 'internships'

    id               = db.Column(db.Integer, primary_key=True)
    company_id       = db.Column(db.Integer, db.ForeignKey('company_profiles.id'), nullable=True)
    title            = db.Column(db.String(120), nullable=False)
    company_name     = db.Column(db.String(120))
    location         = db.Column(db.String(100))
    type             = db.Column(db.String(20))    # remote | hybrid | onsite
    domain           = db.Column(db.String(80))
    duration_weeks   = db.Column(db.Integer)
    stipend          = db.Column(db.String(50))    # e.g. "₹15,000/month"
    skills_required  = db.Column(db.Text)          # JSON list
    description      = db.Column(db.Text)
    status           = db.Column(db.String(20), default='active')  # active | closed
    posted_date      = db.Column(db.Date, default=date.today)
    deadline         = db.Column(db.Date)
    seats            = db.Column(db.Integer, default=3)

    applications = db.relationship('Application', backref='internship', cascade='all, delete-orphan')

    def get_skills_list(self):
        try:
            return json.loads(self.skills_required) if self.skills_required else []
        except Exception:
            return []

    def to_dict(self):
        return {
            'id':             self.id,
            'company_id':     self.company_id,
            'title':          self.title,
            'company_name':   self.company_name,
            'location':       self.location,
            'type':           self.type,
            'domain':         self.domain,
            'duration_weeks': self.duration_weeks,
            'stipend':        self.stipend,
            'skills_required': self.get_skills_list(),
            'description':    self.description,
            'status':         self.status,
            'posted_date':    self.posted_date.isoformat() if self.posted_date else None,
            'deadline':       self.deadline.isoformat() if self.deadline else None,
            'seats':          self.seats,
        }


# ─────────────────────────────────────────────
#  Application
# ─────────────────────────────────────────────
class Application(db.Model):
    __tablename__ = 'applications'

    id             = db.Column(db.Integer, primary_key=True)
    student_id     = db.Column(db.Integer, db.ForeignKey('student_profiles.id'), nullable=False)
    internship_id  = db.Column(db.Integer, db.ForeignKey('internships.id'), nullable=False)
    status         = db.Column(db.String(30), default='applied')
    # applied | shortlisted | interview | offered | completed | rejected
    applied_date   = db.Column(db.Date, default=date.today)
    notes          = db.Column(db.Text)

    def to_dict(self):
        internship = self.internship
        student    = self.student
        return {
            'id':             self.id,
            'student_id':     self.student_id,
            'internship_id':  self.internship_id,
            'status':         self.status,
            'applied_date':   self.applied_date.isoformat() if self.applied_date else None,
            'notes':          self.notes,
            'internship':     internship.to_dict() if internship else None,
            'student_name':   student.name if student else None,
            'student_college': student.college if student else None,
            'student_cgpa':   student.cgpa if student else None,
        }


# ─────────────────────────────────────────────
#  Logbook Entry
# ─────────────────────────────────────────────
class LogbookEntry(db.Model):
    __tablename__ = 'logbook_entries'

    id               = db.Column(db.Integer, primary_key=True)
    student_id       = db.Column(db.Integer, db.ForeignKey('student_profiles.id'), nullable=False)
    internship_id    = db.Column(db.Integer, db.ForeignKey('internships.id'), nullable=True)
    date             = db.Column(db.Date, nullable=False)
    title            = db.Column(db.String(200), nullable=False)
    description      = db.Column(db.Text, nullable=False)
    hours_worked     = db.Column(db.Float, default=8.0)
    faculty_approved = db.Column(db.Boolean, default=False)
    approved_by      = db.Column(db.String(100))
    approved_date    = db.Column(db.Date)

    def to_dict(self):
        return {
            'id':               self.id,
            'student_id':       self.student_id,
            'internship_id':    self.internship_id,
            'date':             self.date.isoformat() if self.date else None,
            'title':            self.title,
            'description':      self.description,
            'hours_worked':     self.hours_worked,
            'faculty_approved': self.faculty_approved,
            'approved_by':      self.approved_by,
            'approved_date':    self.approved_date.isoformat() if self.approved_date else None,
            'student_name':     self.student.name if self.student else None,
        }


# ─────────────────────────────────────────────
#  College Profile
# ─────────────────────────────────────────────
class CollegeProfile(db.Model):
    __tablename__ = 'college_profiles'

    id                    = db.Column(db.Integer, primary_key=True)
    user_id               = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    college_name          = db.Column(db.String(150))
    location              = db.Column(db.String(100))
    established           = db.Column(db.Integer)
    affiliated_university = db.Column(db.String(150))
    total_students        = db.Column(db.Integer, default=0)
    placement_officer     = db.Column(db.String(100))

    def to_dict(self):
        return {
            'id':                    self.id,
            'user_id':               self.user_id,
            'college_name':          self.college_name,
            'location':              self.location,
            'established':           self.established,
            'affiliated_university': self.affiliated_university,
            'total_students':        self.total_students,
            'placement_officer':     self.placement_officer,
        }


# ─────────────────────────────────────────────
#  Company Profile
# ─────────────────────────────────────────────
class CompanyProfile(db.Model):
    __tablename__ = 'company_profiles'

    id             = db.Column(db.Integer, primary_key=True)
    user_id        = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    company_name   = db.Column(db.String(150))
    industry       = db.Column(db.String(80))
    location       = db.Column(db.String(100))
    website        = db.Column(db.String(200))
    about          = db.Column(db.Text)
    contact_person = db.Column(db.String(100))

    internships = db.relationship('Internship', backref='company', cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id':             self.id,
            'user_id':        self.user_id,
            'company_name':   self.company_name,
            'industry':       self.industry,
            'location':       self.location,
            'website':        self.website,
            'about':          self.about,
            'contact_person': self.contact_person,
        }


# ─────────────────────────────────────────────
#  Skill Test Question
# ─────────────────────────────────────────────
class SkillTest(db.Model):
    __tablename__ = 'skill_tests'

    id             = db.Column(db.Integer, primary_key=True)
    skill_name     = db.Column(db.String(80), nullable=False)
    question       = db.Column(db.Text, nullable=False)
    options        = db.Column(db.Text)    # JSON: ["opt1", "opt2", "opt3", "opt4"]
    correct_answer = db.Column(db.Integer) # index 0-3
    difficulty     = db.Column(db.String(20), default='medium')  # easy | medium | hard

    def get_options(self):
        try:
            return json.loads(self.options) if self.options else []
        except Exception:
            return []

    def to_dict(self, include_answer=False):
        d = {
            'id':         self.id,
            'skill_name': self.skill_name,
            'question':   self.question,
            'options':    self.get_options(),
            'difficulty': self.difficulty,
        }
        if include_answer:
            d['correct_answer'] = self.correct_answer
        return d


# ─────────────────────────────────────────────
#  Credit Record
# ─────────────────────────────────────────────
class CreditRecord(db.Model):
    __tablename__ = 'credit_records'

    id             = db.Column(db.Integer, primary_key=True)
    student_id     = db.Column(db.Integer, db.ForeignKey('student_profiles.id'), nullable=False)
    internship_id  = db.Column(db.Integer, db.ForeignKey('internships.id'), nullable=True)
    credits_earned = db.Column(db.Integer, default=4)
    semester       = db.Column(db.Integer)
    academic_year  = db.Column(db.String(10))   # e.g. "2024-25"
    nep_compliant  = db.Column(db.Boolean, default=True)

    def to_dict(self):
        return {
            'id':             self.id,
            'student_id':     self.student_id,
            'internship_id':  self.internship_id,
            'credits_earned': self.credits_earned,
            'semester':       self.semester,
            'academic_year':  self.academic_year,
            'nep_compliant':  self.nep_compliant,
        }
