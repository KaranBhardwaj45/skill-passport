"""
seed_data.py — Populate the database with realistic Indian demo data
"""
from datetime import date, timedelta
from werkzeug.security import generate_password_hash
import json


def seed_database(app, db):
    """Seed DB only if empty. Safe to call on every startup."""
    from models import (User, StudentProfile, Skill, Internship, Application,
                        LogbookEntry, CollegeProfile, CompanyProfile,
                        SkillTest, CreditRecord)

    with app.app_context():
        if User.query.count() > 0:
            print("[INFO] Database already seeded - skipping.")
            return

        print("[INFO] Seeding database with demo data...")

        # ── College Admin ──────────────────────────────────────────────
        college_user = User(
            email='college@demo.com',
            password_hash=generate_password_hash('demo123'),
            role='college'
        )
        db.session.add(college_user)
        db.session.flush()

        college_profile = CollegeProfile(
            user_id=college_user.id,
            college_name='Delhi Institute of Technology & Management',
            location='New Delhi',
            established=1998,
            affiliated_university='Guru Gobind Singh Indraprastha University',
            total_students=4200,
            placement_officer='Prof. Sunita Verma'
        )
        db.session.add(college_profile)

        # ── Industry Users ─────────────────────────────────────────────
        industry_user = User(
            email='industry@demo.com',
            password_hash=generate_password_hash('demo123'),
            role='industry'
        )
        db.session.add(industry_user)
        db.session.flush()

        company1 = CompanyProfile(
            user_id=industry_user.id,
            company_name='TechCorp India Pvt. Ltd.',
            industry='Information Technology',
            location='Bengaluru',
            website='https://techcorp.in',
            about='Leading software solutions company specializing in AI and cloud services.',
            contact_person='Rohan Kapoor'
        )
        db.session.add(company1)

        industry_user2 = User(
            email='industry2@demo.com',
            password_hash=generate_password_hash('demo123'),
            role='industry'
        )
        db.session.add(industry_user2)
        db.session.flush()

        company2 = CompanyProfile(
            user_id=industry_user2.id,
            company_name='DataVision Analytics',
            industry='Data Science & Analytics',
            location='Mumbai',
            website='https://datavision.io',
            about='Data-driven insights company helping enterprises make smarter decisions.',
            contact_person='Neha Joshi'
        )
        db.session.add(company2)

        industry_user3 = User(
            email='industry3@demo.com',
            password_hash=generate_password_hash('demo123'),
            role='industry'
        )
        db.session.add(industry_user3)
        db.session.flush()

        company3 = CompanyProfile(
            user_id=industry_user3.id,
            company_name='GreenTech Solutions',
            industry='CleanTech / Sustainability',
            location='Hyderabad',
            website='https://greentech.co.in',
            about='Building sustainable tech solutions for a greener India.',
            contact_person='Amit Rajan'
        )
        db.session.add(company3)
        db.session.flush()

        # ── Students ───────────────────────────────────────────────────
        students_data = [
            {
                'email': 'student1@demo.com',
                'name': 'Priya Sharma',
                'roll_no': 'CS2021001',
                'college': 'IIT Delhi',
                'branch': 'Computer Science',
                'semester': 5,
                'cgpa': 8.9,
                'phone': '9876543210',
                'bio': 'Passionate about AI/ML and open source. Love building things that matter.',
                'linkedin_url': 'https://linkedin.com/in/priyasharma',
                'github_url': 'https://github.com/priyasharma',
                'avatar_seed': 'priya',
            },
            {
                'email': 'student2@demo.com',
                'name': 'Arjun Mehta',
                'roll_no': 'EC2021042',
                'college': 'NIT Trichy',
                'branch': 'Electronics & Communication',
                'semester': 5,
                'cgpa': 7.8,
                'phone': '9765432109',
                'bio': 'Embedded systems enthusiast exploring IoT and edge computing.',
                'linkedin_url': 'https://linkedin.com/in/arjunmehta',
                'github_url': 'https://github.com/arjunmehta',
                'avatar_seed': 'arjun',
            },
            {
                'email': 'student3@demo.com',
                'name': 'Kavya Reddy',
                'roll_no': 'DS2021019',
                'college': 'BITS Pilani',
                'branch': 'Data Science',
                'semester': 5,
                'cgpa': 9.2,
                'phone': '9654321098',
                'bio': 'Data storyteller who loves turning numbers into insights. Kaggle enthusiast.',
                'linkedin_url': 'https://linkedin.com/in/kavyareddy',
                'github_url': 'https://github.com/kavyareddy',
                'avatar_seed': 'kavya',
            },
            {
                'email': 'student4@demo.com',
                'name': 'Rahul Gupta',
                'roll_no': 'IT2021067',
                'college': 'VIT Vellore',
                'branch': 'Information Technology',
                'semester': 5,
                'cgpa': 7.5,
                'phone': '9543210987',
                'bio': 'Full-stack developer with a knack for building scalable web apps.',
                'linkedin_url': 'https://linkedin.com/in/rahulgupta',
                'github_url': 'https://github.com/rahulgupta',
                'avatar_seed': 'rahul',
            },
            {
                'email': 'student5@demo.com',
                'name': 'Ananya Singh',
                'roll_no': 'CS2021088',
                'college': 'Delhi University',
                'branch': 'Computer Science',
                'semester': 5,
                'cgpa': 8.3,
                'phone': '9432109876',
                'bio': 'UI/UX designer + frontend dev. Making the web beautiful, one pixel at a time.',
                'linkedin_url': 'https://linkedin.com/in/ananyasingh',
                'github_url': 'https://github.com/ananyasingh',
                'avatar_seed': 'ananya',
            },
        ]

        student_profiles = []
        for i, sd in enumerate(students_data):
            u = User(
                email=sd['email'],
                password_hash=generate_password_hash('demo123'),
                role='student'
            )
            db.session.add(u)
            db.session.flush()

            sp = StudentProfile(
                user_id=u.id,
                name=sd['name'], roll_no=sd['roll_no'],
                college=sd['college'], branch=sd['branch'],
                semester=sd['semester'], cgpa=sd['cgpa'],
                phone=sd['phone'], bio=sd['bio'],
                linkedin_url=sd['linkedin_url'], github_url=sd['github_url'],
                avatar_seed=sd['avatar_seed'],
                passport_completeness=60 + i * 7
            )
            db.session.add(sp)
            db.session.flush()
            student_profiles.append(sp)

        # ── Skills ─────────────────────────────────────────────────────
        skills_data = [
            # Priya — CS/AI
            (0, 'Python',           'technical', 'advanced',     True,  'AI Test'),
            (0, 'Machine Learning', 'technical', 'intermediate', True,  'AI Test'),
            (0, 'TensorFlow',       'technical', 'intermediate', True,  'TechCorp India'),
            (0, 'Communication',    'soft',      'advanced',     False, None),
            (0, 'Data Analysis',    'domain',    'intermediate', True,  'AI Test'),
            # Arjun — ECE/IoT
            (1, 'C Programming',    'technical', 'advanced',     True,  'AI Test'),
            (1, 'Arduino',          'technical', 'intermediate', True,  'AI Test'),
            (1, 'MATLAB',           'technical', 'beginner',     False, None),
            (1, 'Team Leadership',  'soft',      'intermediate', False, None),
            # Kavya — Data Science
            (2, 'Python',           'technical', 'advanced',     True,  'AI Test'),
            (2, 'R Programming',    'technical', 'intermediate', True,  'AI Test'),
            (2, 'Tableau',          'technical', 'advanced',     True,  'DataVision Analytics'),
            (2, 'SQL',              'technical', 'advanced',     True,  'AI Test'),
            (2, 'Statistics',       'domain',    'advanced',     True,  'AI Test'),
            # Rahul — IT/Web
            (3, 'JavaScript',       'technical', 'advanced',     True,  'AI Test'),
            (3, 'React.js',         'technical', 'intermediate', True,  'AI Test'),
            (3, 'Node.js',          'technical', 'intermediate', False, None),
            (3, 'Problem Solving',  'soft',      'advanced',     False, None),
            # Ananya — CS/Design
            (4, 'Figma',            'technical', 'advanced',     True,  'AI Test'),
            (4, 'HTML/CSS',         'technical', 'advanced',     True,  'AI Test'),
            (4, 'JavaScript',       'technical', 'intermediate', True,  'AI Test'),
            (4, 'UI/UX Design',     'domain',    'advanced',     True,  'GreenTech Solutions'),
            (4, 'Creative Thinking','soft',      'advanced',     False, None),
        ]

        for si, name, cat, level, verified, verified_by in skills_data:
            skill = Skill(
                student_id=student_profiles[si].id,
                name=name, category=cat, level=level,
                verified=verified, verified_by=verified_by,
                earned_date=date.today() - timedelta(days=30)
            )
            db.session.add(skill)

        # ── Internships ────────────────────────────────────────────────
        internships_data = [
            {
                'company_id': company1.id,
                'title': 'Machine Learning Engineer Intern',
                'company_name': 'TechCorp India Pvt. Ltd.',
                'location': 'Bengaluru',
                'type': 'hybrid',
                'domain': 'Artificial Intelligence',
                'duration_weeks': 8,
                'stipend': '₹20,000/month',
                'skills_required': json.dumps(['Python', 'Machine Learning', 'TensorFlow', 'Data Analysis']),
                'description': 'Work with our AI team to build and deploy ML models for production use cases. Hands-on experience with real datasets and model optimization.',
                'deadline': date.today() + timedelta(days=15),
                'seats': 2,
            },
            {
                'company_id': company1.id,
                'title': 'Full Stack Web Developer Intern',
                'company_name': 'TechCorp India Pvt. Ltd.',
                'location': 'Remote',
                'type': 'remote',
                'domain': 'Web Development',
                'duration_weeks': 12,
                'stipend': '₹15,000/month',
                'skills_required': json.dumps(['JavaScript', 'React.js', 'Node.js', 'SQL']),
                'description': 'Join our product team to build features for our SaaS platform. Work on both frontend and backend with modern tech stack.',
                'deadline': date.today() + timedelta(days=20),
                'seats': 3,
            },
            {
                'company_id': company2.id,
                'title': 'Data Analyst Intern',
                'company_name': 'DataVision Analytics',
                'location': 'Mumbai',
                'type': 'hybrid',
                'domain': 'Data Science',
                'duration_weeks': 8,
                'stipend': '₹18,000/month',
                'skills_required': json.dumps(['Python', 'SQL', 'Tableau', 'Statistics']),
                'description': 'Analyze large datasets to generate business intelligence reports. Build dashboards and present insights to stakeholders.',
                'deadline': date.today() + timedelta(days=10),
                'seats': 2,
            },
            {
                'company_id': company2.id,
                'title': 'Business Intelligence Intern',
                'company_name': 'DataVision Analytics',
                'location': 'Remote',
                'type': 'remote',
                'domain': 'Business Analytics',
                'duration_weeks': 6,
                'stipend': '₹12,000/month',
                'skills_required': json.dumps(['SQL', 'Excel', 'Tableau', 'Communication']),
                'description': 'Support the BI team in creating reports and dashboards for enterprise clients.',
                'deadline': date.today() + timedelta(days=25),
                'seats': 4,
            },
            {
                'company_id': company3.id,
                'title': 'IoT Solutions Intern',
                'company_name': 'GreenTech Solutions',
                'location': 'Hyderabad',
                'type': 'onsite',
                'domain': 'Internet of Things',
                'duration_weeks': 10,
                'stipend': '₹10,000/month',
                'skills_required': json.dumps(['C Programming', 'Arduino', 'IoT', 'Python']),
                'description': 'Design and prototype IoT sensors for environmental monitoring. Work on real hardware in our innovation lab.',
                'deadline': date.today() + timedelta(days=30),
                'seats': 2,
            },
            {
                'company_id': company3.id,
                'title': 'UI/UX Design Intern',
                'company_name': 'GreenTech Solutions',
                'location': 'Remote',
                'type': 'remote',
                'domain': 'Design',
                'duration_weeks': 8,
                'stipend': '₹12,000/month',
                'skills_required': json.dumps(['Figma', 'UI/UX Design', 'HTML/CSS', 'Creative Thinking']),
                'description': 'Redesign our customer-facing mobile app and web portal. Conduct user research and deliver polished prototypes.',
                'deadline': date.today() + timedelta(days=18),
                'seats': 1,
            },
        ]

        internship_objects = []
        for indata in internships_data:
            intr = Internship(**indata)
            db.session.add(intr)
            db.session.flush()
            internship_objects.append(intr)

        # ── Applications ───────────────────────────────────────────────
        apps_data = [
            (0, 0, 'shortlisted',  date.today() - timedelta(days=10)),
            (0, 2, 'interview',    date.today() - timedelta(days=8)),
            (1, 4, 'applied',      date.today() - timedelta(days=5)),
            (2, 2, 'offered',      date.today() - timedelta(days=12)),
            (2, 3, 'applied',      date.today() - timedelta(days=3)),
            (3, 1, 'completed',    date.today() - timedelta(days=45)),
            (4, 5, 'shortlisted',  date.today() - timedelta(days=7)),
            (4, 1, 'applied',      date.today() - timedelta(days=2)),
        ]

        for si, ii, status, adate in apps_data:
            app_obj = Application(
                student_id=student_profiles[si].id,
                internship_id=internship_objects[ii].id,
                status=status,
                applied_date=adate
            )
            db.session.add(app_obj)

        # ── Logbook Entries ────────────────────────────────────────────
        logbook_data = [
            (0, 0, date.today()-timedelta(days=30), 'Orientation & Setup',
             'Set up development environment, met the ML team, reviewed project requirements.', 8, True, 'Prof. Verma'),
            (0, 0, date.today()-timedelta(days=27), 'Data Preprocessing',
             'Cleaned and preprocessed the customer dataset. Handled missing values and outliers.', 8, True, 'Prof. Verma'),
            (0, 0, date.today()-timedelta(days=24), 'Feature Engineering',
             'Created new features from raw data using domain knowledge. Ran correlation analysis.', 9, False, None),
            (2, 2, date.today()-timedelta(days=20), 'Stakeholder Meeting',
             'Attended the analytics review meeting. Understood the KPI dashboard requirements.', 7, True, 'Dr. Mehta'),
            (2, 2, date.today()-timedelta(days=17), 'Dashboard Prototype',
             'Built the first version of the sales dashboard in Tableau. Got feedback from manager.', 8, True, 'Dr. Mehta'),
            (2, 2, date.today()-timedelta(days=14), 'SQL Optimization',
             'Optimized slow-running SQL queries for the reporting pipeline. Reduced query time by 60%.', 8, False, None),
            (3, 1, date.today()-timedelta(days=50), 'React Component Library',
             'Built reusable React components for the design system. Documented component APIs.', 9, True, 'Prof. Kumar'),
            (3, 1, date.today()-timedelta(days=47), 'API Integration',
             'Integrated 3 backend REST APIs into the frontend. Handled loading and error states.', 8, True, 'Prof. Kumar'),
            (4, 5, date.today()-timedelta(days=10), 'User Research',
             'Conducted 5 user interviews and synthesized pain points into design requirements.', 7, False, None),
            (4, 5, date.today()-timedelta(days=7), 'Wireframing',
             'Created low-fidelity wireframes for 8 app screens. Reviewed with product team.', 8, False, None),
        ]

        for si, ii, ldate, title, desc, hours, approved, approver in logbook_data:
            entry = LogbookEntry(
                student_id=student_profiles[si].id,
                internship_id=internship_objects[ii].id,
                date=ldate, title=title, description=desc,
                hours_worked=hours,
                faculty_approved=approved,
                approved_by=approver if approved else None,
                approved_date=ldate + timedelta(days=1) if approved else None
            )
            db.session.add(entry)

        # ── Skill Tests ────────────────────────────────────────────────
        test_questions = [
            # Python
            ('Python', 'What does the `len()` function return?',
             '["The length of an object", "The last element", "A list copy", "The memory size"]', 0, 'easy'),
            ('Python', 'Which keyword is used to define a function in Python?',
             '["func", "define", "def", "function"]', 2, 'easy'),
            ('Python', 'What is the output of `type(3/2)` in Python 3?',
             '["int", "float", "double", "fraction"]', 1, 'medium'),
            # Machine Learning
            ('Machine Learning', 'Which algorithm is used for classification?',
             '["Linear Regression", "K-Means", "Logistic Regression", "PCA"]', 2, 'medium'),
            ('Machine Learning', 'What does overfitting mean?',
             '["Model performs well on test data", "Model memorizes training data but fails on new data", "Model is too simple", "Model has too few parameters"]', 1, 'medium'),
            # Data Analysis
            ('Data Analysis', 'Which Python library is primarily used for data analysis?',
             '["NumPy", "Pandas", "Matplotlib", "Scikit-learn"]', 1, 'easy'),
            ('Data Analysis', 'What does a box plot show?',
             '["Mean and mode only", "Median, quartiles, and outliers", "Standard deviation only", "Correlation"]', 1, 'medium'),
            # JavaScript
            ('JavaScript', 'What does `===` compare in JavaScript?',
             '["Only value", "Only type", "Both value and type", "Neither"]', 2, 'easy'),
            ('JavaScript', 'Which method adds an element to the end of an array?',
             '["pop()", "shift()", "push()", "unshift()"]', 2, 'easy'),
            # UI/UX Design
            ('UI/UX Design', 'What does UX stand for?',
             '["User Experience", "User Execution", "Universal Exchange", "Unique Experience"]', 0, 'easy'),
            ('UI/UX Design', 'What is a wireframe?',
             '["A final design mockup", "A low-fidelity structural layout", "A CSS framework", "A user persona"]', 1, 'medium'),
            # SQL
            ('SQL', 'Which SQL clause filters records after aggregation?',
             '["WHERE", "HAVING", "GROUP BY", "ORDER BY"]', 1, 'medium'),
            ('SQL', 'What does PRIMARY KEY do?',
             '["Allows NULL values", "Uniquely identifies each row", "Links two tables", "Sorts the table"]', 1, 'easy'),
        ]

        for skill_name, question, options, correct, difficulty in test_questions:
            qt = SkillTest(
                skill_name=skill_name,
                question=question,
                options=options,
                correct_answer=correct,
                difficulty=difficulty
            )
            db.session.add(qt)

        # ── Credit Records ─────────────────────────────────────────────
        credit_data = [
            (3, 1, 4, 5, '2024-25', True),   # Rahul completed internship
            (0, 0, 4, 5, '2024-25', True),   # Priya in progress (partial)
        ]
        for si, ii, credits, sem, yr, nep in credit_data:
            cr = CreditRecord(
                student_id=student_profiles[si].id,
                internship_id=internship_objects[ii].id,
                credits_earned=credits, semester=sem,
                academic_year=yr, nep_compliant=nep
            )
            db.session.add(cr)

        db.session.commit()
        print("[SUCCESS] Seed complete! 5 students, 3 companies, 6 internships, 8 applications seeded.")
