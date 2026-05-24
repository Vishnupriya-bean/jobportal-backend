module.exports = {
  ROLES: {
    JOB_SEEKER: 'JOB_SEEKER',
    EMPLOYER: 'EMPLOYER',
    DEPARTMENT_OFFICER: 'DEPARTMENT_OFFICER',
    SUPER_ADMIN: 'SUPER_ADMIN',
  },

  AP_DISTRICTS: [
    'Anantapur', 'Chittoor', 'East Godavari', 'Guntur', 'Krishna',
    'Kurnool', 'Nellore', 'Prakasam', 'Srikakulam', 'Visakhapatnam',
    'Vizianagaram', 'West Godavari', 'YSR Kadapa', 'Alluri Sitharama Raju',
    'Anakapalli', 'Bapatla', 'Eluru', 'Kakinada', 'Konaseema',
    'Manyam', 'N T Rama Rao', 'Nandyal', 'Palnadu', 'Parvathipuram',
    'Sri Balaji', 'Sri Sathya Sai', 'Tirupati',
  ],

  TOP_SKILLS: [
    'JavaScript', 'Python', 'Java', 'React', 'Node.js',
    'Data Entry', 'MS Office', 'Tally ERP', 'AutoCAD',
    'Machine Operation', 'Electrical Wiring', 'Plumbing',
    'Nursing', 'Pharmacy', 'Agriculture', 'Textile',
    'English Communication', 'Customer Service', 'Sales',
  ],

  JOB_TYPES: ['Full Time', 'Part Time', 'Contract', 'Internship', 'Temporary'],

  APPLICATION_STATUSES: [
    'APPLIED', 'UNDER_REVIEW', 'SHORTLISTED', 'ASSESSMENT',
    'INTERVIEW_SCHEDULED', 'SELECTED', 'REJECTED', 'WITHDRAWN',
  ],

  OTP_EXPIRY_MINUTES: 5,
  OTP_MAX_ATTEMPTS: 3,
  OTP_LENGTH: 6,
};
