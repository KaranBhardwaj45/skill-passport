# SkillPassport — AI-based Skill Passport & Internship Management Platform

An education-to-employment bridge aligned with the National Education Policy (NEP 2020) guidelines. The platform helps students maintain a digital, tamper-proof, verified log of credentials ("Skill Passport") and daily logbooks. It gives colleges a dashboard for batch skill analytics, placement tracking, and logbook sign-offs. It gives industry partners tools for talent search, direct recruitment, and posting credit-linked internships.

---

## Features

### 🎓 Student View
*   **Digital Skill Passport**: Blockchain-style card showing completeness score, total skills, verified badges, and credit breakdown.
*   **QR Verification**: Shareable profile verification QR card.
*   **Internship Portal**: Browse openings and track application statuses.
*   **Digital Logbook**: Log daily hours towards the 200-hour requirement with faculty review triggers.
*   **AI Assessments**: Test skills with MCQ quizzes; score >=70% instantly mints a verified gold badge on the passport.

### 🏫 College View
*   **Live Dashboard**: Monitor student counts, placement rates, and NEP compliance.
*   **Skill Heatmap**: Aggregated view of batch technical capabilities.
*   **Logbook Reviews**: Review and digitally sign off student hours.
*   **Weak Area Analytics**: Flags skills with low student proficiency and schedules targeted bootcamps/workshops.

### 🏢 Industry Partner View
*   **Talent Search**: Query students using specific skill tag lists and CGPA thresholds.
*   **Post Internships**: Publish credit-linked internships for students.
*   **Received Applications**: Manage pipelines (Shortlist -> Interview -> Offer -> Completed).
*   **Campus Connect**: Manage MoUs and request webinar drives.

---

## Technology Stack

*   **Backend**: Python 3.x, Flask, Flask-SQLAlchemy (SQLite database), Flask-JWT-Extended, Flask-CORS.
*   **Frontend**: Vanilla HTML5, CSS3 (Custom variables, dark glassmorphism styling), Vanilla JavaScript (Modular SPA router and component renders).
*   **Database**: SQLite (`backend/instance/skillpassport.db` auto-created on launch).

---

## Getting Started

### 1. Prerequisites
Make sure you have Python installed on your system.

### 2. Setup and Launch Backend

Open a terminal, navigate to the `backend` directory, install requirements, and run:

```bash
cd backend
pip install -r requirements.txt
python run.py
```

This will automatically:
1.  Initialize the database.
2.  Seed realistic demo data (1 college admin, 1 industry partner, 5 students, multiple internships, and active applications).
3.  Launch the REST API server on `http://localhost:5000`.

### 3. Launch Frontend

Since the frontend is a pure Single Page Application (SPA), you can:
*   Simply open `frontend/index.html` in your browser (e.g. Chrome, Firefox, Edge).
*   Or run a local development server using Node.js:
    ```bash
    cd frontend
    # If you have live-server or any other static file server installed:
    npx live-server --port=8080
    ```

### 4. Quick Demo logins (Top-Right Floating Button)
Use the floating **Bolt/Demo** button in the bottom-right corner of the application screen to perform instant, passwordless logins:
*   **Student Profile**: `student1@demo.com` (Password: `demo123`)
*   **College Profile**: `college@demo.com` (Password: `demo123`)
*   **Industry Profile**: `industry@demo.com` (Password: `demo123`)

*Note: The frontend is built with a seamless offline fallback mode. If the Python backend is not running, the application will automatically activate mock data mode so you can still explore all screens, complete quizzes, submit logbooks, and shortlist candidates.*
