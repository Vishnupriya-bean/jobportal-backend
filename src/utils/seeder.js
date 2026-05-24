require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const User = require('../models/User');
const JobSeeker = require('../models/JobSeeker');
const Employer = require('../models/Employer');
const Job = require('../models/Job');
const Application = require('../models/Application');
const SkillProgram = require('../models/SkillProgram');

const districts = [
  'Visakhapatnam', 'East Godavari', 'West Godavari', 'Krishna', 'Guntur',
  'Prakasam', 'Nellore', 'Kurnool', 'Anantapur', 'Chittoor', 'YSR Kadapa',
  'Srikakulam', 'Vizianagaram', 'Tirupati', 'Kakinada',
];

const mandals = {
  'Visakhapatnam': ['Visakhapatnam Urban', 'Gajuwaka', 'Bheemunipatnam', 'Anakapalle', 'Narsipatnam'],
  'Guntur': ['Guntur Urban', 'Tenali', 'Narasaraopet', 'Bapatla', 'Ponnur'],
  'Krishna': ['Vijayawada Urban', 'Machilipatnam', 'Gudivada', 'Nuzvid', 'Eluru'],
};

const skills = [
  'JavaScript', 'Python', 'Java', 'React', 'Node.js', 'Angular',
  'Data Entry', 'MS Office', 'Tally ERP', 'AutoCAD', 'MATLAB',
  'Machine Operation', 'Electrical Wiring', 'Plumbing', 'Welding',
  'Nursing', 'Pharmacy', 'Agriculture', 'Textile', 'Garment Making',
  'English Communication', 'Customer Service', 'Sales', 'Digital Marketing',
  'Graphic Design', 'Video Editing', 'Cybersecurity', 'Cloud Computing',
];

const companies = [
  { name: 'TechMahindra Vizag', industry: 'IT & Technology', district: 'Visakhapatnam' },
  { name: 'APSRTC', industry: 'Government PSU', district: 'Guntur' },
  { name: 'Hetero Pharma', industry: 'Healthcare', district: 'Hyderabad' },
  { name: 'Decathlon India', industry: 'Retail', district: 'Visakhapatnam' },
  { name: 'RINL Visakhapatnam Steel', industry: 'Manufacturing', district: 'Visakhapatnam' },
  { name: 'ONGC Rajahmundry', industry: 'Oil & Gas', district: 'East Godavari' },
  { name: 'Cognizant Vijayawada', industry: 'IT & Technology', district: 'Krishna' },
  { name: 'Sri City SEZ', industry: 'Manufacturing', district: 'Chittoor' },
  { name: 'ITC Agribusiness', industry: 'Agriculture', district: 'Guntur' },
  { name: 'Andhra Cements', industry: 'Construction', district: 'Kurnool' },
];

const jobTitles = [
  'Software Engineer', 'Data Entry Operator', 'Machine Operator', 'Field Officer',
  'Pharmacist', 'Nurse', 'Sales Executive', 'HR Assistant', 'Civil Engineer',
  'Electrical Technician', 'Agriculture Extension Officer', 'Customer Support',
  'Digital Marketing Executive', 'Tally Operator', 'Lab Technician',
  'Warehouse Manager', 'Quality Inspector', 'Safety Officer', 'IT Support',
  'Accounts Assistant',
];

const seedData = async () => {
  await connectDB();
  console.log('🌱 Seeding database...');

  // Clear existing
  await Promise.all([
    User.deleteMany({}),
    JobSeeker.deleteMany({}),
    Employer.deleteMany({}),
    Job.deleteMany({}),
    Application.deleteMany({}),
    SkillProgram.deleteMany({}),
  ]);
  console.log('✅ Cleared existing data');

  // Create Super Admin
  const adminUser = await User.create({
    mobile: '9999999999',
    role: 'SUPER_ADMIN',
    isActive: true,
    isVerified: true,
  });
  console.log(`✅ Super Admin created: mobile=9999999999`);

  // Create Department Officer
  const officerUser = await User.create({
    mobile: '9999999998',
    role: 'DEPARTMENT_OFFICER',
    isActive: true,
    isVerified: true,
  });
  console.log(`✅ Department Officer created: mobile=9999999998`);

  // Create Employers
  const employerUsers = [];
  for (let i = 0; i < companies.length; i++) {
    const user = await User.create({
      mobile: `90000000${String(i).padStart(2, '0')}`,
      role: 'EMPLOYER',
      isActive: true,
      isVerified: true,
    });

    const employer = await Employer.create({
      user: user._id,
      companyName: companies[i].name,
      companyType: 'Private Limited',
      industry: companies[i].industry,
      description: `Leading ${companies[i].industry} company in Andhra Pradesh providing quality employment.`,
      address: { city: companies[i].district, district: companies[i].district, pincode: '520001', state: 'Andhra Pradesh' },
      hrContact: { name: `HR Manager ${i + 1}`, email: `hr${i + 1}@${companies[i].name.replace(/\s/g, '').toLowerCase()}.com`, mobile: `80000000${String(i).padStart(2, '0')}` },
      verificationStatus: 'APPROVED',
      verifiedAt: new Date(),
      verifiedBy: adminUser._id,
      totalJobsPosted: 0,
      rating: (3.5 + Math.random() * 1.5).toFixed(1),
    });

    employerUsers.push({ user, employer });
  }
  console.log(`✅ Created ${companies.length} employers`);

  // Create Jobs
  const jobs = [];
  for (let i = 0; i < 50; i++) {
    const empIdx = i % employerUsers.length;
    const emp = employerUsers[empIdx];
    const district = districts[i % districts.length];
    const jobSkills = [skills[i % skills.length], skills[(i + 1) % skills.length]];
    const salaryMin = 15000 + (i % 5) * 5000;
    const salaryMax = salaryMin + 20000;

    const job = await Job.create({
      employer: emp.employer._id,
      postedBy: emp.user._id,
      title: jobTitles[i % jobTitles.length],
      description: `We are looking for a skilled ${jobTitles[i % jobTitles.length]} to join our team at ${companies[empIdx].name}. The candidate should be motivated, hardworking, and ready to contribute to Andhra Pradesh's growth.`,
      requirements: ['Minimum 10+2 qualification', 'Good communication skills', 'Willingness to work in shifts'],
      responsibilities: ['Perform assigned duties', 'Coordinate with team', 'Submit daily reports'],
      skills: jobSkills,
      qualificationRequired: ['SSC', 'Intermediate', 'Diploma', 'B.Tech', 'Any Graduate'][i % 5],
      experienceRequired: ['Fresher', '0-1 years', '1-2 years'][i % 3],
      jobType: ['Full Time', 'Part Time', 'Contract'][i % 3],
      salaryMin,
      salaryMax,
      district,
      location: { city: district, address: `Plot No. ${i + 1}, Industrial Area, ${district}` },
      vacancies: 2 + (i % 8),
      applicationDeadline: new Date(Date.now() + (30 + i) * 24 * 60 * 60 * 1000),
      status: 'ACTIVE',
      isGovernmentScheme: i % 7 === 0,
      totalApplications: Math.floor(Math.random() * 50),
      views: Math.floor(Math.random() * 200),
    });
    jobs.push(job);
  }
  console.log(`✅ Created 50 jobs`);

  // Create Skill Programs
  const programData = [
    { title: 'Python for Data Science', category: 'IT & Technology', skills: ['Python', 'Data Analysis', 'Machine Learning'], duration: { weeks: 12, hours: 120 }, salaryRange: { min: 30000, max: 70000 }, district: 'Visakhapatnam' },
    { title: 'Industrial Electrician Certification', category: 'Manufacturing', skills: ['Electrical Wiring', 'Panel Installation', 'Safety'], duration: { weeks: 8, hours: 80 }, salaryRange: { min: 20000, max: 45000 }, district: 'Guntur' },
    { title: 'Garment Technology & Fashion', category: 'Textile', skills: ['Garment Making', 'Pattern Design', 'Quality Control'], duration: { weeks: 16, hours: 160 }, salaryRange: { min: 15000, max: 35000 }, district: 'Nellore' },
    { title: 'Digital Marketing Mastery', category: 'IT & Technology', skills: ['Digital Marketing', 'SEO', 'Social Media'], duration: { weeks: 6, hours: 60 }, salaryRange: { min: 25000, max: 55000 }, district: 'Krishna' },
    { title: 'Hospital Assistant Training', category: 'Healthcare', skills: ['Nursing', 'Patient Care', 'First Aid'], duration: { weeks: 10, hours: 100 }, salaryRange: { min: 18000, max: 40000 }, district: 'Chittoor' },
    { title: 'Tally & Accounts Executive', category: 'Finance', skills: ['Tally ERP', 'GST', 'Financial Reporting'], duration: { weeks: 8, hours: 80 }, salaryRange: { min: 20000, max: 45000 }, district: 'Prakasam' },
    { title: 'Agriculture Technology & Organic Farming', category: 'Agriculture', skills: ['Agriculture', 'Organic Farming', 'Irrigation Systems'], duration: { weeks: 6, hours: 60 }, salaryRange: { min: 15000, max: 30000 }, district: 'Kurnool' },
    { title: 'Cybersecurity Fundamentals', category: 'IT & Technology', skills: ['Cybersecurity', 'Network Security', 'Ethical Hacking'], duration: { weeks: 14, hours: 140 }, salaryRange: { min: 35000, max: 80000 }, district: 'Visakhapatnam' },
    { title: 'Retail Sales & Customer Service', category: 'Retail', skills: ['Customer Service', 'Sales', 'POS Operations'], duration: { weeks: 4, hours: 40 }, salaryRange: { min: 12000, max: 25000 }, district: 'East Godavari' },
    { title: 'AutoCAD & Civil Drafting', category: 'Construction', skills: ['AutoCAD', 'Civil Drafting', 'Structural Design'], duration: { weeks: 8, hours: 80 }, salaryRange: { min: 22000, max: 50000 }, district: 'Vizianagaram' },
  ];

  for (const prog of programData) {
    await SkillProgram.create({
      title: prog.title,
      description: `This government-supported training program equips participants with industry-ready ${prog.skills.join(', ')} skills. Placement assistance provided with salary range ₹${prog.salaryRange.min.toLocaleString('en-IN')}–₹${prog.salaryRange.max.toLocaleString('en-IN')}/month.`,
      category: prog.category,
      skills: prog.skills,
      eligibility: { minQualification: 'Intermediate', ageMin: 18, ageMax: 35 },
      duration: prog.duration,
      mode: 'Hybrid',
      location: { district: prog.district, address: `Government Training Center, ${prog.district}` },
      conductedBy: 'AP Skill Development Corporation',
      governmentScheme: { name: 'Naipunyam AP', fundedBy: 'Government of Andhra Pradesh' },
      placementAssistance: true,
      expectedSalaryRange: prog.salaryRange,
      batchStartDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      batchEndDate: new Date(Date.now() + (15 + prog.duration.weeks * 7) * 24 * 60 * 60 * 1000),
      totalSeats: 30,
      enrolledCount: Math.floor(Math.random() * 25),
      completedCount: Math.floor(Math.random() * 200),
      placedCount: Math.floor(Math.random() * 180),
      status: 'UPCOMING',
      isFeatured: Math.random() > 0.5,
    });
  }
  console.log(`✅ Created ${programData.length} skill programs`);

  // Create Job Seekers
  const seekerNames = [
    'Ravi Kumar', 'Lakshmi Devi', 'Suresh Babu', 'Priya Reddy', 'Ramesh Naidu',
    'Anitha Kumari', 'Venkat Rao', 'Deepika Sharma', 'Srinivas Murthy', 'Kavitha B',
  ];

  const createdSeekers = [];
  for (let i = 0; i < 10; i++) {
    const user = await User.create({
      mobile: `70000000${String(i).padStart(2, '0')}`,
      role: 'JOB_SEEKER',
      isActive: true,
      isVerified: true,
    });

    const district = districts[i % districts.length];
    const seeker = await JobSeeker.create({
      user: user._id,
      fullName: seekerNames[i],
      aadhaarNumber: `${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      dateOfBirth: new Date(1995 + (i % 8), i % 12, (i % 28) + 1),
      gender: i % 3 === 0 ? 'Female' : 'Male',
      district,
      mandal: (mandals[district] || ['Central Mandal'])[0],
      address: { street: `${i + 1} Main Road`, village: district, pincode: '500001' },
      sscPassedYear: 2010 + (i % 5),
      intermediatePassedYear: 2012 + (i % 5),
      highestQualification: ['B.Tech', 'B.Sc', 'Diploma', 'Intermediate', 'MBA'][i % 5],
      skills: [skills[i % skills.length], skills[(i + 3) % skills.length], skills[(i + 6) % skills.length]],
      computerSkills: ['Basic', 'Intermediate', 'Advanced'][i % 3],
      isProfileComplete: true,
      totalApplications: Math.floor(Math.random() * 10),
      selectedCount: Math.floor(Math.random() * 2),
    });
    createdSeekers.push({ user, seeker });
  }
  console.log(`✅ Created 10 job seekers`);

  // Create sample applications
  for (let i = 0; i < 20; i++) {
    const seeker = createdSeekers[i % createdSeekers.length];
    const job = jobs[i % jobs.length];

    try {
      await Application.create({
        job: job._id,
        applicant: seeker.user._id,
        seekerProfile: seeker.seeker._id,
        employer: job.employer,
        coverLetter: 'I am very interested in this position and believe my skills match perfectly.',
        status: ['APPLIED', 'SHORTLISTED', 'SELECTED', 'REJECTED', 'UNDER_REVIEW'][i % 5],
        statusHistory: [{ status: 'APPLIED', note: 'Application submitted' }],
      });
    } catch (e) { /* ignore duplicate key errors */ }
  }
  console.log(`✅ Created sample applications`);

  console.log('\n🎉 Database seeded successfully!\n');
  console.log('Test Accounts:');
  console.log('  Super Admin   : mobile=9999999999, OTP=123456');
  console.log('  Officer       : mobile=9999999998, OTP=123456');
  console.log('  Employer      : mobile=9000000000, OTP=123456');
  console.log('  Job Seeker    : mobile=7000000000, OTP=123456');
  console.log('\nOTP Demo Mode is ON — use 123456 for any mobile number.\n');

  await mongoose.disconnect();
  process.exit(0);
};

seedData().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
