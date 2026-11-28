/* ============================================================
   api.js — Complete REST API Client for SkillPassport
   Handles: Auth, Student, College, Industry, General
   Supports offline fallback with MOCK data
   ============================================================ */

// Auto-detect backend URL:
// 1. If running from file:// or localhost frontend, use localhost:5000
// 2. Can be overridden by setting window.API_BASE_URL before this script loads
const API_BASE = (typeof window !== 'undefined' && window.API_BASE_URL)
  ? window.API_BASE_URL
  : 'http://localhost:5000/api';

const api = {
  token: localStorage.getItem('sp_token'),

  /* ── Token Management ── */
  setToken(token) {
    this.token = token;
    localStorage.setItem('sp_token', token);
  },
  clearToken() {
    this.token = null;
    localStorage.removeItem('sp_token');
    localStorage.removeItem('sp_user');
  },
  getStoredUser() {
    try { return JSON.parse(localStorage.getItem('sp_user') || 'null'); } catch { return null; }
  },
  storeUser(user) {
    localStorage.setItem('sp_user', JSON.stringify(user));
  },

  /* ── Core Request ── */
  async request(method, endpoint, data = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token && this.token !== 'mock_offline_token_jwt') {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const config = { method, headers };
    let url = `${API_BASE}${endpoint}`;

    if (data) {
      if (method === 'GET') {
        const params = new URLSearchParams(
          Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== ''))
        );
        if (params.toString()) url += `?${params.toString()}`;
      } else {
        config.body = JSON.stringify(data);
      }
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      config.signal = controller.signal;

      const res = await fetch(url, config);
      clearTimeout(timeout);

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json.message || json.error || `HTTP ${res.status}`;
        throw new Error(msg);
      }
      return json;
    } catch (err) {
      if (err.name === 'AbortError' || err.name === 'TypeError' || err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        throw new Error('NETWORK_ERROR');
      }
      throw err;
    }
  },

  get(endpoint, params = null)  { return this.request('GET',    endpoint, params); },
  post(endpoint, data = {})     { return this.request('POST',   endpoint, data);   },
  put(endpoint, data = {})      { return this.request('PUT',    endpoint, data);   },
  del(endpoint)                 { return this.request('DELETE', endpoint);         },

  /* ── Health ── */
  healthCheck() { return this.get('/health'); },

  /* ── AUTH ── */
  login(email, password) { return this.post('/auth/login', { email, password }); },
  register(data)         { return this.post('/auth/register', data); },
  getMe()                { return this.get('/auth/me'); },
  resetPassword(email, newPassword) {
    return this.post('/auth/reset-password', { email, new_password: newPassword });
  },

  /* ── STUDENT ── */
  getPassport()                { return this.get('/student/passport'); },
  updatePassport(data)         { return this.put('/student/passport', data); },
  getSkills()                  { return this.get('/student/skills'); },
  addSkill(data)               { return this.post('/student/skills', data); },
  getTestQuestions(skillName)  { return this.get(`/student/skills/test/${encodeURIComponent(skillName)}`); },
  submitSkillTest(data)        { return this.post('/student/skills/test', data); },
  getInternships(filters = {}) { return this.get('/student/internships', filters); },
  applyToInternship(id)        { return this.post(`/student/apply/${id}`, {}); },
  getApplications()            { return this.get('/student/applications'); },
  getLogbook()                 { return this.get('/student/logbook'); },
  addLogbookEntry(data)        { return this.post('/student/logbook', data); },
  getCredits()                 { return this.get('/student/credits'); },
  getQRData()                  { return this.get('/student/passport/qr-data'); },

  /* ── COLLEGE ── */
  getCollegeDashboard()          { return this.get('/college/dashboard'); },
  getCollegeStudents(params = {}){ return this.get('/college/students', params); },
  getSkillHeatmap()              { return this.get('/college/skill-heatmap'); },
  getPendingLogbook()            { return this.get('/college/logbook/pending'); },
  approveLogbook(id)             { return this.post(`/college/logbook/${id}/approve`, {}); },
  rejectLogbook(id)              { return this.post(`/college/logbook/${id}/reject`, {}); },
  getSkillAnalytics()            { return this.get('/college/analytics/skills'); },
  getPlacementAnalytics()        { return this.get('/college/analytics/placements'); },

  /* ── INDUSTRY ── */
  searchTalent(params)              { return this.get('/industry/talent-search', params); },
  postInternship(data)              { return this.post('/industry/internships', data); },
  getMyInternships()                { return this.get('/industry/internships'); },
  updateInternship(id, data)        { return this.put(`/industry/internships/${id}`, data); },
  getMyApplications()               { return this.get('/industry/applications'); },
  shortlistApplicant(id)            { return this.post(`/industry/applications/${id}/shortlist`, {}); },
  offerApplicant(id)                { return this.post(`/industry/applications/${id}/offer`, {}); },
  rejectApplicant(id)               { return this.post(`/industry/applications/${id}/reject`, {}); },
  getCampusConnect()                { return this.get('/industry/campus-connect'); },

  /* ── GENERAL ── */
  getAllInternships()  { return this.get('/internships'); },
  getSkillsCatalog()  { return this.get('/skills/catalog'); },
};

/* ═══════════════════════════════════════════════════════
   MOCK DATA — used when Flask backend is offline
   ═══════════════════════════════════════════════════════ */
const MOCK = {
  /* User objects */
  student: {
    id: 1, email: 'student1@demo.com', role: 'student',
    name: 'Priya Sharma', college: 'IIT Delhi', branch: 'Computer Science',
    semester: 5, cgpa: 8.9, phone: '9876543210',
    passport_completeness: 82, avatar_seed: 'priya',
    bio: 'Passionate about AI/ML and open source.',
    linkedin_url: 'https://linkedin.com/in/priyasharma',
    github_url: 'https://github.com/priyasharma',
  },
  college: {
    id: 10, email: 'college@demo.com', role: 'college',
    name: 'College Admin', college_name: 'Delhi Institute of Technology & Management',
    location: 'New Delhi',
  },
  industry: {
    id: 20, email: 'industry@demo.com', role: 'industry',
    name: 'TechCorp Recruiter', company_name: 'TechCorp India Pvt. Ltd.',
    industry: 'Information Technology', location: 'Bengaluru',
  },

  /* Student passport */
  passport: {
    profile: {
      id: 1, name: 'Priya Sharma', roll_no: 'CS2021001',
      college: 'IIT Delhi', branch: 'Computer Science', semester: 5,
      cgpa: 8.9, phone: '9876543210',
      bio: 'Passionate about AI/ML and open source.',
      linkedin_url: 'https://linkedin.com/in/priyasharma',
      github_url: 'https://github.com/priyasharma',
      passport_completeness: 82, avatar_seed: 'priya',
    },
    skills: [
      { id: 1, name: 'Python',         category: 'technical', level: 'advanced',     verified: true,  verified_by: 'AI Test',       earned_date: '2024-03-10' },
      { id: 2, name: 'Machine Learning',category: 'technical', level: 'intermediate', verified: true,  verified_by: 'AI Test',       earned_date: '2024-02-15' },
      { id: 3, name: 'TensorFlow',     category: 'technical', level: 'intermediate', verified: true,  verified_by: 'TechCorp India', earned_date: '2024-04-05' },
      { id: 4, name: 'Data Analysis',  category: 'domain',    level: 'intermediate', verified: true,  verified_by: 'AI Test',       earned_date: '2024-01-20' },
      { id: 5, name: 'Communication',  category: 'soft',      level: 'advanced',     verified: false, verified_by: null,             earned_date: '2024-05-01' },
      { id: 6, name: 'Docker',         category: 'technical', level: 'beginner',     verified: false, verified_by: null,             earned_date: '2024-05-15' },
    ],
    applications: [
      { id: 1, internship_id: 1, status: 'shortlisted', applied_date: '2024-06-01',
        internship: { title: 'ML Engineer Intern', company_name: 'TechCorp India Pvt. Ltd.', domain: 'Artificial Intelligence', location: 'Bengaluru', type: 'hybrid', stipend: '₹20,000/month', duration_weeks: 8, skills_required: ['Python','Machine Learning','TensorFlow'] } },
      { id: 2, internship_id: 3, status: 'interview', applied_date: '2024-06-05',
        internship: { title: 'Data Analyst Intern', company_name: 'DataVision Analytics', domain: 'Data Science', location: 'Mumbai', type: 'hybrid', stipend: '₹18,000/month', duration_weeks: 8, skills_required: ['Python','SQL','Tableau'] } },
    ],
    credits: [],
    total_logbook_hours: 41, approved_logbook_hours: 32,
    verified_skills_count: 4, total_skills_count: 6,
  },

  /* Logbook */
  logbook: {
    entries: [
      { id: 1, date: '2024-06-10', title: 'Environment Setup & Orientation', description: 'Set up ML development environment, met team, reviewed project scope and roadmap.', hours_worked: 8, faculty_approved: true,  approved_by: 'Prof. Verma', approved_date: '2024-06-11', internship_id: 1, student_name: 'Priya Sharma' },
      { id: 2, date: '2024-06-12', title: 'Data Preprocessing Pipeline', description: 'Cleaned customer dataset, handled missing values, encoded categorical columns. Used Pandas and Scikit-learn.', hours_worked: 8, faculty_approved: true,  approved_by: 'Prof. Verma', approved_date: '2024-06-13', internship_id: 1, student_name: 'Priya Sharma' },
      { id: 3, date: '2024-06-14', title: 'Feature Engineering', description: 'Created 8 new features using domain knowledge. Ran correlation matrix and eliminated multicollinearity.', hours_worked: 9, faculty_approved: false, approved_by: null,          approved_date: null, internship_id: 1, student_name: 'Priya Sharma' },
      { id: 4, date: '2024-06-17', title: 'Model Training & Evaluation', description: 'Trained Random Forest and XGBoost models. Compared accuracy, precision, recall. Best accuracy: 87.3%.', hours_worked: 8, faculty_approved: false, approved_by: null,          approved_date: null, internship_id: 1, student_name: 'Priya Sharma' },
      { id: 5, date: '2024-06-19', title: 'API Integration for Model Serving', description: 'Built Flask REST API endpoint to serve predictions. Deployed on local Docker container.', hours_worked: 8, faculty_approved: false, approved_by: null,          approved_date: null, internship_id: 1, student_name: 'Priya Sharma' },
    ],
    total_hours: 41, required_hours: 200,
  },

  /* Credits */
  credits: {
    records: [{ id: 1, credits_earned: 4, semester: 5, academic_year: '2024-25', nep_compliant: true, internship_id: 1 }],
    total_credits: 4, required_credits: 4, nep_compliant: true,
    logbook_hours: 41,
    checklist: [
      { item: 'Internship Application Submitted', done: true },
      { item: 'Logbook Entries Started',          done: true },
      { item: 'Completed 100+ Hours',             done: false },
      { item: 'At Least 1 Verified Skill Badge',  done: true },
      { item: 'Faculty Logbook Approval Obtained',done: true },
    ],
  },

  /* Internships list */
  internships: [
    { id: 1, title: 'Machine Learning Engineer Intern', company_name: 'TechCorp India Pvt. Ltd.', location: 'Bengaluru', type: 'hybrid', domain: 'Artificial Intelligence', duration_weeks: 8, stipend: '₹20,000/month', skills_required: ['Python','Machine Learning','TensorFlow','Data Analysis'], description: 'Work with our AI team to build and deploy ML models for production use cases.', status: 'active', deadline: '2024-07-15', seats: 2, posted_date: '2024-06-01' },
    { id: 2, title: 'Full Stack Web Developer Intern',  company_name: 'TechCorp India Pvt. Ltd.', location: 'Remote',    type: 'remote', domain: 'Web Development', duration_weeks: 12, stipend: '₹15,000/month', skills_required: ['JavaScript','React.js','Node.js','SQL'], description: 'Join our product team to build features for our SaaS platform using MERN stack.', status: 'active', deadline: '2024-07-20', seats: 3, posted_date: '2024-06-02' },
    { id: 3, title: 'Data Analyst Intern',              company_name: 'DataVision Analytics',   location: 'Mumbai',     type: 'hybrid', domain: 'Data Science',          duration_weeks: 8, stipend: '₹18,000/month', skills_required: ['Python','SQL','Tableau','Statistics'], description: 'Analyze large datasets, build BI dashboards, and present insights to stakeholders.', status: 'active', deadline: '2024-07-10', seats: 2, posted_date: '2024-06-03' },
    { id: 4, title: 'Business Intelligence Intern',     company_name: 'DataVision Analytics',   location: 'Remote',     type: 'remote', domain: 'Business Analytics',    duration_weeks: 6, stipend: '₹12,000/month', skills_required: ['SQL','Excel','Tableau','Communication'], description: 'Support BI team in creating reports and dashboards for enterprise clients.', status: 'active', deadline: '2024-07-25', seats: 4, posted_date: '2024-06-04' },
    { id: 5, title: 'IoT Solutions Intern',             company_name: 'GreenTech Solutions',     location: 'Hyderabad',  type: 'onsite', domain: 'Internet of Things',   duration_weeks: 10, stipend: '₹10,000/month', skills_required: ['C Programming','Arduino','IoT','Python'], description: 'Design and prototype IoT sensors for environmental monitoring in our innovation lab.', status: 'active', deadline: '2024-07-30', seats: 2, posted_date: '2024-06-05' },
    { id: 6, title: 'UI/UX Design Intern',              company_name: 'GreenTech Solutions',     location: 'Remote',     type: 'remote', domain: 'Design',               duration_weeks: 8, stipend: '₹12,000/month', skills_required: ['Figma','UI/UX Design','HTML/CSS','Creative Thinking'], description: 'Redesign customer-facing mobile app and portal. Conduct user research.', status: 'active', deadline: '2024-07-18', seats: 1, posted_date: '2024-06-05' },
  ],

  /* College dashboard */
  collegeDashboard: {
    total_students: 5, students_with_internships: 4, pct_internships: 80,
    total_skills_tested: 23, verified_skills: 17,
    pending_logbook_approvals: 4, nep_compliant_count: 4,
    top_skills: [
      { name: 'Python', count: 4 }, { name: 'JavaScript', count: 3 },
      { name: 'SQL', count: 3 }, { name: 'Machine Learning', count: 2 },
      { name: 'React.js', count: 2 }, { name: 'Figma', count: 1 },
      { name: 'C Programming', count: 1 }, { name: 'Tableau', count: 1 },
    ],
    weak_skills: ['Docker', 'Kubernetes', 'MATLAB', 'Node.js'],
    recent_activity: [
      { student: 'Priya Sharma',  action: 'Applied to ML Engineer Intern',    date: '2024-06-10', status: 'shortlisted', type: 'purple' },
      { student: 'Kavya Reddy',   action: 'Got offered at DataVision',         date: '2024-06-09', status: 'offered',     type: 'teal'   },
      { student: 'Arjun Mehta',   action: 'Applied to IoT Solutions Intern',   date: '2024-06-08', status: 'applied',     type: 'gold'   },
      { student: 'Ananya Singh',  action: 'Shortlisted for UI/UX Intern',      date: '2024-06-07', status: 'shortlisted', type: 'coral'  },
      { student: 'Rahul Gupta',   action: 'Completed internship at TechCorp',  date: '2024-06-01', status: 'completed',   type: 'green'  },
    ],
  },

  /* College students */
  collegeStudents: [
    { id: 1, name: 'Priya Sharma',  roll_no: 'CS2021001', branch: 'Computer Science', semester: 5, cgpa: 8.9, passport_completeness: 82, internship_status: 'Shortlisted', verified_skills: 4, total_skills: 6 },
    { id: 2, name: 'Arjun Mehta',   roll_no: 'EC2021042', branch: 'Electronics & Communication', semester: 5, cgpa: 7.8, passport_completeness: 60, internship_status: 'Applied',     verified_skills: 2, total_skills: 4 },
    { id: 3, name: 'Kavya Reddy',   roll_no: 'DS2021019', branch: 'Data Science',     semester: 5, cgpa: 9.2, passport_completeness: 88, internship_status: 'Offered',     verified_skills: 5, total_skills: 5 },
    { id: 4, name: 'Rahul Gupta',   roll_no: 'IT2021067', branch: 'Information Technology', semester: 5, cgpa: 7.5, passport_completeness: 74, internship_status: 'Completed',   verified_skills: 3, total_skills: 4 },
    { id: 5, name: 'Ananya Singh',  roll_no: 'CS2021088', branch: 'Computer Science', semester: 5, cgpa: 8.3, passport_completeness: 78, internship_status: 'Shortlisted', verified_skills: 4, total_skills: 5 },
  ],

  /* Heatmap */
  heatmap: [
    { skill: 'Python',         total: 4, verified: 4, pct_verified: 100 },
    { skill: 'SQL',            total: 3, verified: 3, pct_verified: 100 },
    { skill: 'JavaScript',     total: 3, verified: 3, pct_verified: 100 },
    { skill: 'Machine Learning',total: 2, verified: 2, pct_verified: 100 },
    { skill: 'React.js',       total: 2, verified: 2, pct_verified: 100 },
    { skill: 'Figma',          total: 2, verified: 2, pct_verified: 100 },
    { skill: 'Communication',  total: 3, verified: 0, pct_verified: 0   },
    { skill: 'C Programming',  total: 1, verified: 1, pct_verified: 100 },
    { skill: 'Tableau',        total: 1, verified: 1, pct_verified: 100 },
    { skill: 'Docker',         total: 1, verified: 0, pct_verified: 0   },
    { skill: 'Node.js',        total: 1, verified: 0, pct_verified: 0   },
    { skill: 'UI/UX Design',   total: 1, verified: 1, pct_verified: 100 },
  ],

  /* Pending logbook */
  pendingLogbook: [
    { id: 3, student_name: 'Priya Sharma',  roll_no: 'CS2021001', date: '2024-06-14', title: 'Feature Engineering',       description: 'Created 8 new features. Ran correlation matrix and eliminated multicollinearity.', hours_worked: 9 },
    { id: 4, student_name: 'Priya Sharma',  roll_no: 'CS2021001', date: '2024-06-17', title: 'Model Training & Evaluation', description: 'Trained RF and XGBoost. Best accuracy: 87.3%.', hours_worked: 8 },
    { id: 9, student_name: 'Ananya Singh',  roll_no: 'CS2021088', date: '2024-06-10', title: 'User Research',              description: 'Conducted 5 user interviews and synthesized pain points.', hours_worked: 7 },
    { id: 10,student_name: 'Ananya Singh',  roll_no: 'CS2021088', date: '2024-06-07', title: 'Wireframing',                description: 'Created low-fidelity wireframes for 8 app screens. Reviewed with product team.', hours_worked: 8 },
    { id: 6, student_name: 'Kavya Reddy',   roll_no: 'DS2021019', date: '2024-06-14', title: 'SQL Query Optimization',     description: 'Optimized 5 slow queries. Reduced response time by 60%.', hours_worked: 8 },
  ],

  /* Industry applications */
  industryApplications: [
    { id: 1, student_name: 'Priya Sharma',  student_college: 'IIT Delhi',      student_cgpa: 8.9, status: 'shortlisted', applied_date: '2024-06-01', internship: { title: 'ML Engineer Intern',      company_name: 'TechCorp India' }, student_skills: [{name:'Python'},{name:'ML'},{name:'TensorFlow'}] },
    { id: 2, student_name: 'Kavya Reddy',   student_college: 'BITS Pilani',    student_cgpa: 9.2, status: 'offered',     applied_date: '2024-06-03', internship: { title: 'Data Analyst Intern',      company_name: 'TechCorp India' }, student_skills: [{name:'Python'},{name:'SQL'},{name:'Tableau'}] },
    { id: 3, student_name: 'Arjun Mehta',   student_college: 'NIT Trichy',     student_cgpa: 7.8, status: 'applied',     applied_date: '2024-06-05', internship: { title: 'Full Stack Intern',         company_name: 'TechCorp India' }, student_skills: [{name:'JavaScript'},{name:'React.js'}] },
    { id: 4, student_name: 'Ananya Singh',  student_college: 'Delhi University',student_cgpa: 8.3, status: 'shortlisted', applied_date: '2024-06-07', internship: { title: 'Full Stack Intern',         company_name: 'TechCorp India' }, student_skills: [{name:'HTML/CSS'},{name:'JavaScript'},{name:'Figma'}] },
    { id: 5, student_name: 'Rahul Gupta',   student_college: 'VIT Vellore',    student_cgpa: 7.5, status: 'completed',   applied_date: '2024-04-01', internship: { title: 'Full Stack Intern',         company_name: 'TechCorp India' }, student_skills: [{name:'React.js'},{name:'Node.js'},{name:'SQL'}] },
  ],

  /* Talent pool */
  talentPool: [
    { id: 1, name: 'Priya Sharma',  college: 'IIT Delhi',       branch: 'Computer Science', semester: 5, cgpa: 8.9, passport_completeness: 82, verified_skills: [{name:'Python'},{name:'Machine Learning'},{name:'TensorFlow'},{name:'Data Analysis'}], matched_skills: [] },
    { id: 2, name: 'Arjun Mehta',   college: 'NIT Trichy',      branch: 'Electronics & Communication', semester: 5, cgpa: 7.8, passport_completeness: 60, verified_skills: [{name:'C Programming'},{name:'Arduino'}], matched_skills: [] },
    { id: 3, name: 'Kavya Reddy',   college: 'BITS Pilani',     branch: 'Data Science',     semester: 5, cgpa: 9.2, passport_completeness: 88, verified_skills: [{name:'Python'},{name:'SQL'},{name:'Tableau'},{name:'Statistics'},{name:'R Programming'}], matched_skills: [] },
    { id: 4, name: 'Rahul Gupta',   college: 'VIT Vellore',     branch: 'Information Technology', semester: 5, cgpa: 7.5, passport_completeness: 74, verified_skills: [{name:'JavaScript'},{name:'React.js'}], matched_skills: [] },
    { id: 5, name: 'Ananya Singh',  college: 'Delhi University', branch: 'Computer Science', semester: 5, cgpa: 8.3, passport_completeness: 78, verified_skills: [{name:'Figma'},{name:'HTML/CSS'},{name:'JavaScript'},{name:'UI/UX Design'}], matched_skills: [] },
  ],

  /* My postings (industry) */
  myInternshipPostings: [
    { id: 1, title: 'Machine Learning Engineer Intern', company_name: 'TechCorp India Pvt. Ltd.', domain: 'Artificial Intelligence', location: 'Bengaluru', type: 'hybrid', duration_weeks: 8, stipend: '₹20,000/month', skills_required: ['Python','Machine Learning','TensorFlow'], deadline: '2024-07-15', seats: 2, status: 'active', application_count: 3 },
    { id: 2, title: 'Full Stack Web Developer Intern',  company_name: 'TechCorp India Pvt. Ltd.', domain: 'Web Development',        location: 'Remote',    type: 'remote', duration_weeks: 12, stipend: '₹15,000/month', skills_required: ['JavaScript','React.js','Node.js'], deadline: '2024-07-20', seats: 3, status: 'active', application_count: 4 },
  ],

  /* Campus colleges */
  campusColleges: [
    { id: 1, college_name: 'Delhi Institute of Technology & Management', location: 'New Delhi',  total_students: 5, avg_cgpa: 8.34, top_skills: ['Python','JavaScript','SQL','Machine Learning','Figma'] },
  ],

  /* Skills catalog */
  skillsCatalog: {
    technical: ['Python','JavaScript','Java','C Programming','C++','React.js','Node.js','HTML/CSS','SQL','R Programming','Machine Learning','TensorFlow','PyTorch','Data Analysis','Arduino','MATLAB','Figma','Tableau','Power BI','Docker','Git','REST APIs','MongoDB','PostgreSQL','TypeScript','Vue.js','Flutter','Swift'],
    soft:      ['Communication','Team Leadership','Problem Solving','Creative Thinking','Time Management','Critical Thinking','Adaptability','Presentation Skills','Collaboration','Emotional Intelligence'],
    domain:    ['UI/UX Design','Data Science','Statistics','Finance','Marketing','IoT','Cybersecurity','Cloud Computing','Business Analytics','Project Management','Entrepreneurship','Digital Marketing'],
  },
};
