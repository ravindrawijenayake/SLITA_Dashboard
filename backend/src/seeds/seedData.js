const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { query, exec } = require('../config/db');
const fs = require('fs');
const path = require('path');

async function seed(force = false) {
  console.log('--- Initializing SLITA Database Schema ---');
  const schemaPath = path.resolve(__dirname, '../schema/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await exec(schemaSql);
  console.log('Schema executed successfully.');

  // If force is true, or if users count is 0 or email format is old, re-seed
  const existingUsers = await query('SELECT count(*) as count FROM users');
  const userCount = parseInt(existingUsers.rows[0]?.count || 0, 10);
  
  const sampleUser = await query('SELECT email FROM users LIMIT 1');
  const hasOldDomain = sampleUser.rows[0]?.email?.includes('slita.gov.lk');

  // Check if new tables exist (kpis, courses) and have data
  let upToDate = false;
  try {
    const kpiCheck = await query("SELECT COUNT(*) as count FROM kpis");
    const courseCheck = await query("SELECT COUNT(*) as count FROM courses");
    const kpiCount = parseInt(kpiCheck.rows[0]?.count || 0, 10);
    const courseCount = parseInt(courseCheck.rows[0]?.count || 0, 10);
    if (!force && userCount > 0 && !hasOldDomain && kpiCount > 0 && courseCount > 0) {
      console.log('SLITA Core Database already seeded. Running new module sync...');
      const { seedNewModules } = require('./seedNewModules');
      await seedNewModules();
      console.log('SLITA Database ready.');
      return;
    }
  } catch (_) {
    upToDate = false;
  }

  console.log('--- Clearing outdated data for clean SLITA reorganization & update ---');
  await exec(`
      DROP TABLE IF EXISTS course_sessions CASCADE;
      DROP TABLE IF EXISTS courses CASCADE;
      DROP TABLE IF EXISTS kpis CASCADE;
      DROP TABLE IF EXISTS performance_records CASCADE;
      DROP TABLE IF EXISTS tasks CASCADE;
      DROP TABLE IF EXISTS project_members CASCADE;
      DROP TABLE IF EXISTS projects CASCADE;
      DROP TABLE IF EXISTS users CASCADE;
      DROP TABLE IF EXISTS sections CASCADE;
      DROP TABLE IF EXISTS departments CASCADE;
      DROP TABLE IF EXISTS roles CASCADE;
      DROP TABLE IF EXISTS wings CASCADE;
      DROP TABLE IF EXISTS audit_logs CASCADE;
    `);
    await exec(schemaSql);

  console.log('--- 1. Seeding SLITA Wings ---');
  const wings = [
    {
      id: 'wing-gov',
      code: 'GOVERNANCE',
      name: 'Governance & Board of Governors',
      description: 'Supreme governing apex body responsible for institutional policy, strategic mandate, and governance.'
    },
    {
      id: 'wing-audit',
      code: 'AUDIT',
      name: 'Internal Affairs & Audit Unit',
      description: 'Independent audit function reporting directly to the Chairman.'
    },
    {
      id: 'wing-exec',
      code: 'EXECUTIVE',
      name: 'Office of the Director General (DG)',
      description: 'Executive management and administration of SLITA led by the Director General / CEO.'
    },
    {
      id: 'wing-ops',
      code: 'OPERATIONS',
      name: 'Operations Wing',
      description: 'Under Director (Operations) / DO - Administration, Accounts, Procurement, Planning & Logistics.'
    },
    {
      id: 'wing-tech',
      code: 'TRAINING_TECH',
      name: 'Training & Technical Wing',
      description: 'Under Director (Training & Technical) / DTT - Technical laboratories, Engineering, and Training.'
    },
    {
      id: 'wing-acad',
      code: 'ACADEMIC',
      name: 'Academic Wing',
      description: 'Directly responsible to the DG - Faculty of Textile and Apparel Studies, Registrar, Academic Consultants.'
    }
  ];

  for (const w of wings) {
    await query(
      `INSERT INTO wings (id, code, name, description)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [w.id, w.code, w.name, w.description]
    );
  }

  console.log('--- 2. Seeding SLITA Roles ---');
  const roles = [
    {
      id: 'role-super-admin',
      name: 'SUPER_ADMIN',
      display_name: 'Super Administrator',
      description: 'Exclusive IT and executive administrative authority reserved solely for the DG and dedicated IT Officer.',
      permissions: JSON.stringify(['all:manage', 'iam:manage', 'system:config', 'audit:view', 'reports:all', 'tasks:all'])
    },
    {
      id: 'role-chairman',
      name: 'CHAIRMAN',
      display_name: 'Chairman & Board of Governors',
      description: 'Apex institutional oversight, formal executive reports, audit inspection, and high-level strategic task assignment.',
      permissions: JSON.stringify(['org:view', 'iam:view', 'reports:all', 'dashboard:all', 'audit:view', 'tasks:assign'])
    },
    {
      id: 'role-executive-director',
      name: 'EXECUTIVE_DIRECTOR',
      display_name: 'Director (DO / DTT / Dean)',
      description: 'Wing executive leadership overseeing operational, technical, or academic divisions and their respective HoDs.',
      permissions: JSON.stringify(['org:wing', 'iam:wing', 'reports:wing', 'dashboard:wing', 'tasks:wing'])
    },
    {
      id: 'role-dept-head',
      name: 'HEAD_OF_DEPT',
      display_name: 'Head of Department (HoD)',
      description: 'Departmental head authority (Chief Technologist HM 1-1, Chief Engineer, Asst. Director Admin, etc.) to assign tasks and evaluate subordinates.',
      permissions: JSON.stringify(['org:dept', 'iam:dept', 'reports:dept', 'tasks:dept'])
    },
    {
      id: 'role-senior-staff',
      name: 'SENIOR_STAFF',
      display_name: 'Senior Officer / Technologist (MM 1-2)',
      description: 'Senior Technologist, Engineer, Administrative Officer, or Academic Consultant leading core assignments.',
      permissions: JSON.stringify(['reports:self', 'tasks:update', 'tasks:subordinate_view'])
    },
    {
      id: 'role-officer',
      name: 'OFFICER',
      display_name: 'Officer / Technologist (MM 1-1 / JM)',
      description: 'Technologist, Assistant Engineer, Lecturer, Assistant Technologist executing assignments.',
      permissions: JSON.stringify(['reports:self', 'tasks:update'])
    },
    {
      id: 'role-staff',
      name: 'STAFF',
      display_name: 'Operational Staff (MA / Support)',
      description: 'Management Assistants (Technical & Non-Technical), Drivers, Workshop Assistants, and Support Staff.',
      permissions: JSON.stringify(['reports:self', 'tasks:update'])
    }
  ];

  for (const r of roles) {
    await query(
      `INSERT INTO roles (id, name, display_name, description, permissions)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      [r.id, r.name, r.display_name, r.description, r.permissions]
    );
  }

  console.log('--- 3. Seeding SLITA Departments ---');
  const departments = [
    // Operations Wing (Under DO)
    { id: 'dept-admin', wing_id: 'wing-ops', code: 'ADMIN', name: 'Administration', description: 'Institutional administration, human resources, fleet, and general services.', budget: 15000000 },
    { id: 'dept-accounts', wing_id: 'wing-ops', code: 'ACCOUNTS', name: 'Accounts & Finance', description: 'Financial accounting, payroll, budget allocation, and fund disbursement.', budget: 20000000 },
    { id: 'dept-procure', wing_id: 'wing-ops', code: 'PROC', name: 'Procurement', description: 'Equipment tender governance, material acquisition, and vendor management.', budget: 12000000 },
    { id: 'dept-planning', wing_id: 'wing-ops', code: 'PLAN', name: 'Planning & Corporate Strategy', description: 'Institutional corporate planning, KPIs, and resource projection.', budget: 10000000 },
    { id: 'dept-support', wing_id: 'wing-ops', code: 'OPS-SUPP', name: 'Logistics & Front Office', description: 'Reception, driver fleet pool, and operational logistics.', budget: 5000000 },

    // Training & Technical Wing (Under DTT)
    { id: 'dept-leather', wing_id: 'wing-tech', code: 'LEATHER', name: 'Leather and Footwear', description: 'Footwear design, leather physical/chemical testing, and pilot footwear production.', budget: 18000000 },
    { id: 'dept-textile', wing_id: 'wing-tech', code: 'TEXTILE', name: 'Textile Technologies', description: 'Yarn spinning, weaving, circular knitting, and dyeing technical evaluations.', budget: 22000000 },
    { id: 'dept-prod-dev', wing_id: 'wing-tech', code: 'PROD-DEV', name: 'Product Development', description: 'Sample technical design, CAD pattern grading, and marker simulation.', budget: 16000000 },
    { id: 'dept-clothing', wing_id: 'wing-tech', code: 'CLOTHING', name: 'Clothing Technology', description: 'Apparel manufacturing techniques, garment assembly line balancing, and lean stitching.', budget: 17500000 },
    { id: 'dept-iau-qa', wing_id: 'wing-tech', code: 'IAU-QA', name: 'Internal Affairs Unit (IAU) & Quality Assurance', description: 'Internal quality verification, lab calibration standards, and ISO 17025 compliance.', budget: 14000000 },
    { id: 'dept-test-lab', wing_id: 'wing-tech', code: 'TEST-LAB', name: 'Testing Laboratory', description: 'Accredited physical, chemical, flammability, and colourfastness testing.', budget: 25000000 },
    { id: 'dept-engineering', wing_id: 'wing-tech', code: 'ENG', name: 'Engineering Department', description: 'Mechanical maintenance, electrical utilities, plant operations, and IT systems.', budget: 19000000 },
    { id: 'dept-training', wing_id: 'wing-tech', code: 'TRAIN', name: 'Training Department', description: 'Professional diplomas, national NVQ certifications, and corporate industry workshops.', budget: 21000000 },

    // Academic Wing (Directly responsible to DG)
    { id: 'dept-ftas', wing_id: 'wing-acad', code: 'FTAS', name: 'Faculty of Textile and Apparel Studies', description: 'Higher academic education, undergraduate diplomas, research papers, and curriculum.', budget: 24000000 },

    // Audit (Directly responsible to Chairman)
    { id: 'dept-audit', wing_id: 'wing-audit', code: 'AUDIT', name: 'Internal Audit', description: 'Independent statutory audits, financial inspections, and internal review.', budget: 8000000 }
  ];

  for (const d of departments) {
    await query(
      `INSERT INTO departments (id, wing_id, code, name, description, budget_allocated)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO NOTHING`,
      [d.id, d.wing_id, d.code, d.name, d.description, d.budget]
    );
  }

  console.log('--- 4. Seeding Sections ---');
  const sections = [
    { id: 'sec-hr', dept_id: 'dept-admin', code: 'HR', name: 'Human Resources Management' },
    { id: 'sec-stores', dept_id: 'dept-admin', code: 'STORES', name: 'Transport & Stores Unit' },
    { id: 'sec-it', dept_id: 'dept-engineering', code: 'IT-UNIT', name: 'Information Technology (IT) Unit' },
    { id: 'sec-plant', dept_id: 'dept-engineering', code: 'PLANT', name: 'Plant & Facilities Maintenance' },
    { id: 'sec-phys', dept_id: 'dept-test-lab', code: 'PHYS-LAB', name: 'Physical Testing Unit' },
    { id: 'sec-chem', dept_id: 'dept-test-lab', code: 'CHEM-LAB', name: 'Chemical Testing Unit' }
  ];

  for (const s of sections) {
    await query(
      `INSERT INTO sections (id, department_id, code, name)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [s.id, s.dept_id, s.code, s.name]
    );
  }

  console.log('--- 5. Seeding SLITA Users with Official @slita.ac.lk Emails ---');
  const salt = await bcrypt.genSalt(10);
  const defaultPasswordHash = await bcrypt.hash('Password123!', salt);

  const users = [
    // Top Governance
    {
      id: 'usr-chairman',
      employee_id: 'SLITA-CH-001',
      full_name: 'Prof. Mohan De Silva',
      email: 'chairman@slita.ac.lk',
      designation: 'Chairman & Board of Governors',
      salary_cadre: 'Apex Governance',
      rank_level: 10,
      wing_id: 'wing-gov',
      department_id: null,
      reports_to_id: null,
      role_id: 'role-chairman'
    },
    // Director General (Super Admin 1)
    {
      id: 'usr-dg',
      employee_id: 'SLITA-DG-001',
      full_name: 'Eng. Bandula Egodage',
      email: 'dg@slita.ac.lk',
      designation: 'Director General / CEO',
      salary_cadre: 'Chief Executive',
      rank_level: 9,
      wing_id: 'wing-exec',
      department_id: null,
      reports_to_id: 'usr-chairman',
      role_id: 'role-super-admin'
    },
    // Dedicated IT Officer (Super Admin 2)
    {
      id: 'usr-engineer-it',
      employee_id: 'SLITA-IT-001',
      full_name: 'Eng. Rohan Dissanayake',
      email: 'engineer.it@slita.ac.lk',
      designation: 'Engineer (IT)',
      salary_cadre: 'MM 1-2',
      rank_level: 6,
      wing_id: 'wing-tech',
      department_id: 'dept-engineering',
      section_id: 'sec-it',
      reports_to_id: 'usr-dg',
      role_id: 'role-super-admin'
    },
    // Internal Auditor (Direct to Chairman)
    {
      id: 'usr-auditor',
      employee_id: 'SLITA-IA-001',
      full_name: 'Mr. Sunil Gunawardena',
      email: 'internal.auditor@slita.ac.lk',
      designation: 'Internal Auditor',
      salary_cadre: 'HM 1-1',
      rank_level: 8,
      wing_id: 'wing-audit',
      department_id: 'dept-audit',
      reports_to_id: 'usr-chairman',
      role_id: 'role-dept-head'
    },
    // Director (Operations) / DO
    {
      id: 'usr-do',
      employee_id: 'SLITA-DO-001',
      full_name: 'Mr. Sarath Wijeratne',
      email: 'do@slita.ac.lk',
      designation: 'Director (Operations) / DO',
      salary_cadre: 'Executive Director',
      rank_level: 8,
      wing_id: 'wing-ops',
      department_id: null,
      reports_to_id: 'usr-dg',
      role_id: 'role-executive-director'
    },
    // Director (Training and Technical) / DTT
    {
      id: 'usr-dtt',
      employee_id: 'SLITA-DTT-001',
      full_name: 'Dr. Chandani Jayasinghe',
      email: 'dtt@slita.ac.lk',
      designation: 'Director (Training & Technical) / DTT',
      salary_cadre: 'Executive Director',
      rank_level: 8,
      wing_id: 'wing-tech',
      department_id: null,
      reports_to_id: 'usr-dg',
      role_id: 'role-executive-director'
    },
    // Dean (Academic Wing)
    {
      id: 'usr-dean',
      employee_id: 'SLITA-DN-001',
      full_name: 'Prof. Anura Wijesuriya',
      email: 'dean@slita.ac.lk',
      designation: 'Dean - Academic Wing',
      salary_cadre: 'Executive Dean',
      rank_level: 8,
      wing_id: 'wing-acad',
      department_id: 'dept-ftas',
      reports_to_id: 'usr-dg',
      role_id: 'role-executive-director'
    },

    // --- Operations Wing Subordinates (Under DO) ---
    // Administration
    {
      id: 'usr-ad-admin',
      employee_id: 'SLITA-AD-001',
      full_name: 'Mrs. Priyantha Jayasuriya',
      email: 'ad.admin@slita.ac.lk',
      designation: 'Assistant Director (Administration)',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-ops',
      department_id: 'dept-admin',
      reports_to_id: 'usr-do',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-ao-admin',
      employee_id: 'SLITA-AO-001',
      full_name: 'Mr. Damith Senanayake',
      email: 'ao.admin@slita.ac.lk',
      designation: 'Administrative Officer',
      salary_cadre: 'MM 1-2',
      rank_level: 6,
      wing_id: 'wing-ops',
      department_id: 'dept-admin',
      reports_to_id: 'usr-ad-admin',
      role_id: 'role-senior-staff'
    },
    {
      id: 'usr-ma-hr',
      employee_id: 'SLITA-MA-001',
      full_name: 'Ms. Kasuni Alwis',
      email: 'ma.hr@slita.ac.lk',
      designation: 'Management Assistant - HR',
      salary_cadre: 'MA 1-2',
      rank_level: 3,
      wing_id: 'wing-ops',
      department_id: 'dept-admin',
      section_id: 'sec-hr',
      reports_to_id: 'usr-ao-admin',
      role_id: 'role-staff'
    },
    {
      id: 'usr-ma-stores',
      employee_id: 'SLITA-MA-002',
      full_name: 'Mr. Nuwan Perera',
      email: 'ma.stores@slita.ac.lk',
      designation: 'Management Assistant - Transport & Stores',
      salary_cadre: 'MA 1-2',
      rank_level: 3,
      wing_id: 'wing-ops',
      department_id: 'dept-admin',
      section_id: 'sec-stores',
      reports_to_id: 'usr-ao-admin',
      role_id: 'role-staff'
    },
    // Accounts
    {
      id: 'usr-accountant',
      employee_id: 'SLITA-ACC-001',
      full_name: 'Mr. Mahinda Jayawardena',
      email: 'accountant@slita.ac.lk',
      designation: 'Accountant',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-ops',
      department_id: 'dept-accounts',
      reports_to_id: 'usr-do',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-acct-asst',
      employee_id: 'SLITA-ACC-002',
      full_name: 'Mrs. Sandya Kumari',
      email: 'accounts.asst@slita.ac.lk',
      designation: 'Accounts Assistant',
      salary_cadre: 'MM 1-1',
      rank_level: 5,
      wing_id: 'wing-ops',
      department_id: 'dept-accounts',
      reports_to_id: 'usr-accountant',
      role_id: 'role-officer'
    },
    {
      id: 'usr-ma-accounts',
      employee_id: 'SLITA-MA-003',
      full_name: 'Ms. Dilini Silva',
      email: 'ma.accounts@slita.ac.lk',
      designation: 'Management Assistant - Accounts',
      salary_cadre: 'MA 1-2',
      rank_level: 3,
      wing_id: 'wing-ops',
      department_id: 'dept-accounts',
      reports_to_id: 'usr-accountant',
      role_id: 'role-staff'
    },
    // Procurement
    {
      id: 'usr-procurement-officer',
      employee_id: 'SLITA-PR-001',
      full_name: 'Mr. Jagath Rathnayake',
      email: 'procurement.officer@slita.ac.lk',
      designation: 'Procurement Officer',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-ops',
      department_id: 'dept-procure',
      reports_to_id: 'usr-do',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-ma-procurement',
      employee_id: 'SLITA-MA-004',
      full_name: 'Mr. Malith Mendis',
      email: 'ma.procurement@slita.ac.lk',
      designation: 'Management Assistant - Procurement',
      salary_cadre: 'MA 1-2',
      rank_level: 3,
      wing_id: 'wing-ops',
      department_id: 'dept-procure',
      reports_to_id: 'usr-procurement-officer',
      role_id: 'role-staff'
    },
    // Planning
    {
      id: 'usr-ct-planning',
      employee_id: 'SLITA-PL-001',
      full_name: 'Eng. Kusal Fernando',
      email: 'ct.planning@slita.ac.lk',
      designation: 'Chief Technologist - Planning',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-ops',
      department_id: 'dept-planning',
      reports_to_id: 'usr-do',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-ma-planning',
      employee_id: 'SLITA-MA-005',
      full_name: 'Ms. Tharushi Wickramasinghe',
      email: 'ma.planning@slita.ac.lk',
      designation: 'Management Assistant - Planning',
      salary_cadre: 'MA 1-2',
      rank_level: 3,
      wing_id: 'wing-ops',
      department_id: 'dept-planning',
      reports_to_id: 'usr-ct-planning',
      role_id: 'role-staff'
    },
    // Support Staff
    {
      id: 'usr-receptionist',
      employee_id: 'SLITA-SUP-001',
      full_name: 'Ms. Shani Peiris',
      email: 'receptionist@slita.ac.lk',
      designation: 'Receptionist',
      salary_cadre: 'Support Cadre',
      rank_level: 2,
      wing_id: 'wing-ops',
      department_id: 'dept-support',
      reports_to_id: 'usr-ad-admin',
      role_id: 'role-staff'
    },
    {
      id: 'usr-driver',
      employee_id: 'SLITA-SUP-002',
      full_name: 'Mr. Gamini Bandara',
      email: 'driver@slita.ac.lk',
      designation: 'Driver',
      salary_cadre: 'Support Cadre',
      rank_level: 2,
      wing_id: 'wing-ops',
      department_id: 'dept-support',
      reports_to_id: 'usr-ad-admin',
      role_id: 'role-staff'
    },

    // --- Training & Technical Wing Subordinates (Under DTT) ---
    // Testing Laboratory
    {
      id: 'usr-ct-testing',
      employee_id: 'SLITA-TL-001',
      full_name: 'Dr. Nimali Wijesinghe',
      email: 'ct.testing@slita.ac.lk',
      designation: 'Chief Technologist (HM 1-1) - Testing Lab',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-tech',
      department_id: 'dept-test-lab',
      reports_to_id: 'usr-dtt',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-st-testing',
      employee_id: 'SLITA-TL-002',
      full_name: 'Mr. Lalith Abeysekara',
      email: 'st.testing@slita.ac.lk',
      designation: 'Senior Technologist (MM 1-2)',
      salary_cadre: 'MM 1-2',
      rank_level: 6,
      wing_id: 'wing-tech',
      department_id: 'dept-test-lab',
      section_id: 'sec-phys',
      reports_to_id: 'usr-ct-testing',
      role_id: 'role-senior-staff'
    },
    {
      id: 'usr-tech-testing',
      employee_id: 'SLITA-TL-003',
      full_name: 'Ms. Oshadi De Silva',
      email: 'tech.testing@slita.ac.lk',
      designation: 'Technologist (MM 1-1)',
      salary_cadre: 'MM 1-1',
      rank_level: 5,
      wing_id: 'wing-tech',
      department_id: 'dept-test-lab',
      section_id: 'sec-chem',
      reports_to_id: 'usr-st-testing',
      role_id: 'role-officer'
    },
    {
      id: 'usr-asst-tech',
      employee_id: 'SLITA-TL-004',
      full_name: 'Mr. Dinuka Vidanage',
      email: 'asst.tech@slita.ac.lk',
      designation: 'Assistant Technologist (JM)',
      salary_cadre: 'JM',
      rank_level: 4,
      wing_id: 'wing-tech',
      department_id: 'dept-test-lab',
      reports_to_id: 'usr-tech-testing',
      role_id: 'role-officer'
    },
    {
      id: 'usr-ma-tech',
      employee_id: 'SLITA-TL-005',
      full_name: 'Mr. Ramesh Fonseka',
      email: 'ma.tech@slita.ac.lk',
      designation: 'Management Assistant (Technical) (MA 2-2)',
      salary_cadre: 'MA 2-2',
      rank_level: 3,
      wing_id: 'wing-tech',
      department_id: 'dept-test-lab',
      reports_to_id: 'usr-ct-testing',
      role_id: 'role-staff'
    },
    {
      id: 'usr-ma-nontech',
      employee_id: 'SLITA-TL-006',
      full_name: 'Ms. Hasini Jayawardena',
      email: 'ma.nontech@slita.ac.lk',
      designation: 'Management Assistant (Non-Technical) (MA 1-2)',
      salary_cadre: 'MA 1-2',
      rank_level: 3,
      wing_id: 'wing-tech',
      department_id: 'dept-test-lab',
      reports_to_id: 'usr-ct-testing',
      role_id: 'role-staff'
    },
    {
      id: 'usr-workshop-asst',
      employee_id: 'SLITA-TL-007',
      full_name: 'Mr. Kamal Senarath',
      email: 'workshop.asst@slita.ac.lk',
      designation: 'Workshop Assistant',
      salary_cadre: 'Workshop Cadre',
      rank_level: 2,
      wing_id: 'wing-tech',
      department_id: 'dept-test-lab',
      reports_to_id: 'usr-asst-tech',
      role_id: 'role-staff'
    },

    // Technical HoDs
    {
      id: 'usr-ct-leather',
      employee_id: 'SLITA-LF-001',
      full_name: 'Eng. Chinthaka Senaratne',
      email: 'ct.leather@slita.ac.lk',
      designation: 'Chief Technologist (HM 1-1) - Leather & Footwear',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-tech',
      department_id: 'dept-leather',
      reports_to_id: 'usr-dtt',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-ct-textile',
      employee_id: 'SLITA-TT-001',
      full_name: 'Dr. Ruwantha Alahakoon',
      email: 'ct.textile@slita.ac.lk',
      designation: 'Chief Technologist (HM 1-1) - Textile Technologies',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-tech',
      department_id: 'dept-textile',
      reports_to_id: 'usr-dtt',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-ct-productdev',
      employee_id: 'SLITA-PD-001',
      full_name: 'Mrs. Kanthi Amarasinghe',
      email: 'ct.productdev@slita.ac.lk',
      designation: 'Chief Technologist (HM 1-1) - Product Development',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-tech',
      department_id: 'dept-prod-dev',
      reports_to_id: 'usr-dtt',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-ct-clothing',
      employee_id: 'SLITA-CL-001',
      full_name: 'Mr. Rohan Karunaratne',
      email: 'ct.clothing@slita.ac.lk',
      designation: 'Chief Technologist (HM 1-1) - Clothing',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-tech',
      department_id: 'dept-clothing',
      reports_to_id: 'usr-dtt',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-ct-qa',
      employee_id: 'SLITA-QA-001',
      full_name: 'Mrs. Menaka Samaraweera',
      email: 'ct.qa@slita.ac.lk',
      designation: 'Chief Technologist (HM 1-1) - IAU & Quality Assurance',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-tech',
      department_id: 'dept-iau-qa',
      reports_to_id: 'usr-dtt',
      role_id: 'role-dept-head'
    },

    // Engineering Department
    {
      id: 'usr-chief-engineer',
      employee_id: 'SLITA-EG-001',
      full_name: 'Eng. Sanath Gamage',
      email: 'chief.engineer@slita.ac.lk',
      designation: 'Chief Engineer',
      salary_cadre: 'HM 1-1',
      rank_level: 7,
      wing_id: 'wing-tech',
      department_id: 'dept-engineering',
      reports_to_id: 'usr-dtt',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-asst-engineer',
      employee_id: 'SLITA-EG-002',
      full_name: 'Eng. Prabath Kaluarachchi',
      email: 'asst.engineer@slita.ac.lk',
      designation: 'Assistant Engineer',
      salary_cadre: 'MM 1-1',
      rank_level: 5,
      wing_id: 'wing-tech',
      department_id: 'dept-engineering',
      section_id: 'sec-plant',
      reports_to_id: 'usr-chief-engineer',
      role_id: 'role-officer'
    },
    {
      id: 'usr-ea-it',
      employee_id: 'SLITA-EG-003',
      full_name: 'Mr. Asanka Priyadarshana',
      email: 'ea.it@slita.ac.lk',
      designation: 'Engineering Assistant (IT)',
      salary_cadre: 'JM',
      rank_level: 4,
      wing_id: 'wing-tech',
      department_id: 'dept-engineering',
      section_id: 'sec-it',
      reports_to_id: 'usr-engineer-it',
      role_id: 'role-officer'
    },
    {
      id: 'usr-office-aid',
      employee_id: 'SLITA-AID-001',
      full_name: 'Mr. Sunil Premachandra',
      email: 'office.aid@slita.ac.lk',
      designation: 'Office Aid',
      salary_cadre: 'Office Aid',
      rank_level: 1,
      wing_id: 'wing-tech',
      department_id: 'dept-engineering',
      reports_to_id: 'usr-chief-engineer',
      role_id: 'role-staff'
    },

    // Training Department
    {
      id: 'usr-ma-training',
      employee_id: 'SLITA-TR-001',
      full_name: 'Ms. Nelum Kumari',
      email: 'ma.training@slita.ac.lk',
      designation: 'Management Assistant - Training',
      salary_cadre: 'MA 1-2',
      rank_level: 3,
      wing_id: 'wing-tech',
      department_id: 'dept-training',
      reports_to_id: 'usr-dtt',
      role_id: 'role-staff'
    },

    // Academic Wing (Direct to DG)
    {
      id: 'usr-hod-ftas',
      employee_id: 'SLITA-AC-001',
      full_name: 'Dr. Thushara Herath',
      email: 'hod.ftas@slita.ac.lk',
      designation: 'Head of Department - Faculty of Textile And Apparel Studies',
      salary_cadre: 'Senior Academic Lead',
      rank_level: 7,
      wing_id: 'wing-acad',
      department_id: 'dept-ftas',
      reports_to_id: 'usr-dean',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-registrar',
      employee_id: 'SLITA-AC-002',
      full_name: 'Mr. Douglas Nanayakkara',
      email: 'registrar@slita.ac.lk',
      designation: 'Registrar',
      salary_cadre: 'Executive Registrar',
      rank_level: 7,
      wing_id: 'wing-acad',
      department_id: 'dept-ftas',
      reports_to_id: 'usr-dean',
      role_id: 'role-dept-head'
    },
    {
      id: 'usr-lecturer',
      employee_id: 'SLITA-AC-003',
      full_name: 'Ms. Vihara Rajapakse',
      email: 'lecturer@slita.ac.lk',
      designation: 'Lecturer',
      salary_cadre: 'Academic MM 1-1',
      rank_level: 5,
      wing_id: 'wing-acad',
      department_id: 'dept-ftas',
      reports_to_id: 'usr-hod-ftas',
      role_id: 'role-officer'
    },
    {
      id: 'usr-prof-consultant',
      employee_id: 'SLITA-AC-004',
      full_name: 'Prof. Jayantha Jayasinghe',
      email: 'prof.consultant@slita.ac.lk',
      designation: 'Academic Consultant / Professor',
      salary_cadre: 'Consultant MM 1-2',
      rank_level: 6,
      wing_id: 'wing-acad',
      department_id: 'dept-ftas',
      reports_to_id: 'usr-dean',
      role_id: 'role-senior-staff'
    }
  ];

  for (const u of users) {
    await query(
      `INSERT INTO users (id, employee_id, full_name, email, password_hash, designation, salary_cadre, rank_level, wing_id, department_id, section_id, reports_to_id, role_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'ACTIVE')
       ON CONFLICT (id) DO UPDATE SET
         email = EXCLUDED.email,
         full_name = EXCLUDED.full_name,
         designation = EXCLUDED.designation,
         salary_cadre = EXCLUDED.salary_cadre,
         rank_level = EXCLUDED.rank_level,
         wing_id = EXCLUDED.wing_id,
         department_id = EXCLUDED.department_id,
         reports_to_id = EXCLUDED.reports_to_id,
         role_id = EXCLUDED.role_id`,
      [
        u.id, u.employee_id, u.full_name, u.email, defaultPasswordHash,
        u.designation, u.salary_cadre, u.rank_level, u.wing_id,
        u.department_id || null, u.section_id || null, u.reports_to_id || null,
        u.role_id
      ]
    );
  }

  // Update Department HoD references
  const hodUpdates = [
    { dept_id: 'dept-admin', hod_id: 'usr-ad-admin' },
    { dept_id: 'dept-accounts', hod_id: 'usr-accountant' },
    { dept_id: 'dept-procure', hod_id: 'usr-procurement-officer' },
    { dept_id: 'dept-planning', hod_id: 'usr-ct-planning' },
    { dept_id: 'dept-test-lab', hod_id: 'usr-ct-testing' },
    { dept_id: 'dept-leather', hod_id: 'usr-ct-leather' },
    { dept_id: 'dept-textile', hod_id: 'usr-ct-textile' },
    { dept_id: 'dept-prod-dev', hod_id: 'usr-ct-productdev' },
    { dept_id: 'dept-clothing', hod_id: 'usr-ct-clothing' },
    { dept_id: 'dept-iau-qa', hod_id: 'usr-ct-qa' },
    { dept_id: 'dept-engineering', hod_id: 'usr-chief-engineer' },
    { dept_id: 'dept-training', hod_id: 'usr-ma-training' },
    { dept_id: 'dept-ftas', hod_id: 'usr-hod-ftas' },
    { dept_id: 'dept-audit', hod_id: 'usr-auditor' }
  ];

  for (const h of hodUpdates) {
    await query('UPDATE departments SET head_of_department_id = $1 WHERE id = $2', [h.hod_id, h.dept_id]);
  }

  console.log('--- 6. Seeding Tasks (Top-Down Subordinate Assignments) ---');
  const tasks = [
    {
      id: 'task-101',
      code: 'TSK-LAB-01',
      title: 'ISO 17025 Accreditation Physical Testing Verification',
      description: 'Execute tensile and burst strength verification trials on 40 export garment batches according to ISO standard.',
      assigned_to_id: 'usr-st-testing',
      assigned_by_id: 'usr-ct-testing',
      department_id: 'dept-test-lab',
      priority: 'CRITICAL',
      status: 'IN_PROGRESS',
      completion_percentage: 75,
      due_date: '2026-11-15'
    },
    {
      id: 'task-102',
      code: 'TSK-LAB-02',
      title: 'Azo Dye & Chemical Residue Calibrations',
      description: 'Perform spectrometer calibration and prepare safety documentation for testing reactive dye pigments.',
      assigned_to_id: 'usr-tech-testing',
      assigned_by_id: 'usr-st-testing',
      department_id: 'dept-test-lab',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      completion_percentage: 60,
      due_date: '2026-11-20'
    },
    {
      id: 'task-103',
      code: 'TSK-ENG-01',
      title: 'Enterprise Server Security Patching & Firewall Audit',
      description: 'Audit server cluster, patch Linux and database hosts, and strengthen role-based endpoint security.',
      assigned_to_id: 'usr-ea-it',
      assigned_by_id: 'usr-engineer-it',
      department_id: 'dept-engineering',
      priority: 'CRITICAL',
      status: 'COMPLETED',
      completion_percentage: 100,
      due_date: '2026-10-25'
    },
    {
      id: 'task-104',
      code: 'TSK-HR-01',
      title: 'Staff Cadre Audit & Promotion Review Submissions',
      description: 'Compile performance appraisal documentation for all Management Assistants and Technical staff across wings.',
      assigned_to_id: 'usr-ma-hr',
      assigned_by_id: 'usr-ao-admin',
      department_id: 'dept-admin',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      completion_percentage: 85,
      due_date: '2026-11-10'
    },
    {
      id: 'task-105',
      code: 'TSK-ACAD-01',
      title: 'National Diploma in Textile Studies Curriculum Revision',
      description: 'Integrate automated CAD/CAM 3D simulation modules into Year 2 diploma coursework.',
      assigned_to_id: 'usr-lecturer',
      assigned_by_id: 'usr-hod-ftas',
      department_id: 'dept-ftas',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      completion_percentage: 50,
      due_date: '2026-12-05'
    },
    {
      id: 'task-106',
      code: 'TSK-PL-01',
      title: 'National Textile Masterplan 2026-2030 Projections',
      description: 'Consolidate productivity and export projections across Sri Lanka apparel clusters for Ministry report.',
      assigned_to_id: 'usr-ma-planning',
      assigned_by_id: 'usr-ct-planning',
      department_id: 'dept-planning',
      priority: 'HIGH',
      status: 'PENDING',
      completion_percentage: 20,
      due_date: '2026-12-20'
    }
  ];

  for (const t of tasks) {
    await query(
      `INSERT INTO tasks (id, code, title, description, assigned_to_id, assigned_by_id, department_id, priority, status, completion_percentage, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (id) DO NOTHING`,
      [t.id, t.code, t.title, t.description, t.assigned_to_id, t.assigned_by_id, t.department_id, t.priority, t.status, t.completion_percentage, t.due_date]
    );
  }

  console.log('--- 7. Seeding Performance Records (Daily/Weekly Officer Logs) ---');
  const perfRecords = [
    {
      id: 'perf-001',
      task_id: 'task-101',
      user_id: 'usr-st-testing',
      log_date: '2026-10-16',
      hours_spent: 6.5,
      progress_percentage: 75,
      achievements: 'Completed tear resistance testing on 30 export samples. Calibrated Instron tensile machine against reference weights.',
      blockers_challenges: 'Minor delay awaiting high-temperature conditioning chamber availability.',
      status_marker: 'ON_TRACK'
    },
    {
      id: 'perf-002',
      task_id: 'task-102',
      user_id: 'usr-tech-testing',
      log_date: '2026-10-17',
      hours_spent: 5.0,
      progress_percentage: 60,
      achievements: 'Validated spectrometer absorbance curves for standard red, blue, and black pigment solutions.',
      blockers_challenges: 'None. Ready for chemical run.',
      status_marker: 'ON_TRACK'
    },
    {
      id: 'perf-003',
      task_id: 'task-103',
      user_id: 'usr-ea-it',
      log_date: '2026-10-15',
      hours_spent: 8.0,
      progress_percentage: 100,
      achievements: 'Applied Linux kernel security patches, updated PostgreSQL SSL parameters, and verified immutable audit triggers.',
      blockers_challenges: 'Completed during scheduled maintenance window without disruption.',
      status_marker: 'COMPLETED'
    },
    {
      id: 'perf-004',
      task_id: 'task-104',
      user_id: 'usr-ma-hr',
      log_date: '2026-10-17',
      hours_spent: 7.0,
      progress_percentage: 85,
      achievements: 'Processed 52 officer performance appraisal sheets and cross-referenced with attendance rosters.',
      blockers_challenges: 'Awaiting 3 final forms from Academic Wing.',
      status_marker: 'ON_TRACK'
    }
  ];

  for (const p of perfRecords) {
    await query(
      `INSERT INTO performance_records (id, task_id, user_id, log_date, hours_spent, progress_percentage, achievements, blockers_challenges, status_marker)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO NOTHING`,
      [p.id, p.task_id, p.user_id, p.log_date, p.hours_spent, p.progress_percentage, p.achievements, p.blockers_challenges, p.status_marker]
    );
  }

  console.log('--- 8. Seeding Initial Immutable Audit Trail ---');
  const auditEntries = [
    {
      id: uuidv4(),
      user_id: 'usr-dg',
      action: 'SYSTEM_INITIALIZATION',
      entity_type: 'SYSTEM',
      entity_id: 'SYS-INIT',
      details: JSON.stringify({ message: 'SLITA Information System successfully initialized with institutional hierarchy and immutable security triggers.' }),
      ip_address: '127.0.0.1'
    },
    {
      id: uuidv4(),
      user_id: 'usr-engineer-it',
      action: 'SECURITY_ENFORCEMENT',
      entity_type: 'IAM',
      entity_id: 'SUPER_ADMIN_POLICY',
      details: JSON.stringify({ message: 'Super Admin authority locked exclusively to DG and dedicated IT Officer (Engineer IT).' }),
      ip_address: '127.0.0.1'
    }
  ];

  for (const a of auditEntries) {
    await query(
      `INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO NOTHING`,
      [a.id, a.user_id, a.action, a.entity_type, a.entity_id, a.details, a.ip_address]
    );
  }

  console.log('--- 9. Seeding Strategic Projects ---');
  const projects = [
    {
      id: 'proj-001',
      code: 'PRJ-LAB-2026-01',
      title: 'ISO 17025 Accreditation Renewal for Testing Laboratory',
      description: 'Full scope accreditation renewal covering physical, chemical, flammability, and colourfastness testing.',
      wing_id: 'wing-tech',
      department_id: 'dept-test-lab',
      lead_id: 'usr-ct-testing',
      priority: 'CRITICAL',
      status: 'IN_PROGRESS',
      start_date: '2026-07-01',
      target_completion_date: '2026-12-31',
      completion_percentage: 65,
      allocated_budget: 4500000,
      spent_budget: 2800000
    },
    {
      id: 'proj-002',
      code: 'PRJ-ENG-2026-01',
      title: 'IT Infrastructure Modernization & Network Upgrade',
      description: 'Upgrade campus fiber network, deploy centralized server cluster, and implement role-based access.',
      wing_id: 'wing-tech',
      department_id: 'dept-engineering',
      lead_id: 'usr-engineer-it',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      start_date: '2026-08-01',
      target_completion_date: '2026-12-15',
      completion_percentage: 50,
      allocated_budget: 6000000,
      spent_budget: 3100000
    },
    {
      id: 'proj-003',
      code: 'PRJ-ACAD-2026-01',
      title: 'Undergraduate Diploma Programme Curriculum Enhancement',
      description: 'Integrate CAD/CAM, digital textile design, and sustainable fabric modules into BSc programmes.',
      wing_id: 'wing-acad',
      department_id: 'dept-ftas',
      lead_id: 'usr-hod-ftas',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      start_date: '2026-06-01',
      target_completion_date: '2026-11-30',
      completion_percentage: 70,
      allocated_budget: 3000000,
      spent_budget: 2100000
    },
    {
      id: 'proj-004',
      code: 'PRJ-PL-2026-01',
      title: 'National Textile Sector Strategic Plan 2026-2030',
      description: 'Five-year productivity roadmap for Sri Lanka apparel export growth in collaboration with the Ministry.',
      wing_id: 'wing-ops',
      department_id: 'dept-planning',
      lead_id: 'usr-ct-planning',
      priority: 'CRITICAL',
      status: 'IN_PROGRESS',
      start_date: '2026-09-01',
      target_completion_date: '2027-03-31',
      completion_percentage: 30,
      allocated_budget: 2500000,
      spent_budget: 750000
    },
    {
      id: 'proj-005',
      code: 'PRJ-LF-2026-01',
      title: 'Leather Testing Laboratory Pilot Expansion',
      description: 'Expand physical and chemical leather testing capacity with automated specimen conditioning chambers.',
      wing_id: 'wing-tech',
      department_id: 'dept-leather',
      lead_id: 'usr-ct-leather',
      priority: 'MEDIUM',
      status: 'PLANNING',
      start_date: '2026-11-01',
      target_completion_date: '2027-06-30',
      completion_percentage: 10,
      allocated_budget: 5000000,
      spent_budget: 200000
    },
    {
      id: 'proj-006',
      code: 'PRJ-ADM-2026-01',
      title: 'Staff Performance Appraisal & Incentive System Implementation',
      description: 'Develop and roll out the Performance-Based Incentive System aligned with KPI tracking across all cadres.',
      wing_id: 'wing-ops',
      department_id: 'dept-admin',
      lead_id: 'usr-ad-admin',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      start_date: '2026-10-01',
      target_completion_date: '2026-12-31',
      completion_percentage: 45,
      allocated_budget: 1500000,
      spent_budget: 600000
    }
  ];

  for (const p of projects) {
    await query(
      `INSERT INTO projects (id, code, title, description, wing_id, department_id, lead_id, priority, status, start_date, target_completion_date, completion_percentage, allocated_budget, spent_budget)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (id) DO NOTHING`,
      [p.id, p.code, p.title, p.description, p.wing_id, p.department_id, p.lead_id, p.priority, p.status, p.start_date, p.target_completion_date, p.completion_percentage, p.allocated_budget, p.spent_budget]
    );
  }

  // Add project members
  const projectMembers = [
    { id: 'pm-001', project_id: 'proj-001', user_id: 'usr-st-testing', role: 'Senior Testing Lead', alloc: 80 },
    { id: 'pm-002', project_id: 'proj-001', user_id: 'usr-tech-testing', role: 'Testing Technologist', alloc: 70 },
    { id: 'pm-003', project_id: 'proj-001', user_id: 'usr-asst-tech', role: 'Assistant Technologist', alloc: 60 },
    { id: 'pm-004', project_id: 'proj-002', user_id: 'usr-ea-it', role: 'IT Implementation Lead', alloc: 90 },
    { id: 'pm-005', project_id: 'proj-002', user_id: 'usr-asst-engineer', role: 'Network Cabling Lead', alloc: 60 },
    { id: 'pm-006', project_id: 'proj-003', user_id: 'usr-lecturer', role: 'Curriculum Developer', alloc: 70 },
    { id: 'pm-007', project_id: 'proj-003', user_id: 'usr-prof-consultant', role: 'Academic Consultant', alloc: 50 },
    { id: 'pm-008', project_id: 'proj-004', user_id: 'usr-ma-planning', role: 'Research & Data Analyst', alloc: 80 },
    { id: 'pm-009', project_id: 'proj-006', user_id: 'usr-ao-admin', role: 'HR Documentation Lead', alloc: 60 },
    { id: 'pm-010', project_id: 'proj-006', user_id: 'usr-ma-hr', role: 'HR Data Compiler', alloc: 70 }
  ];

  for (const pm of projectMembers) {
    await query(
      `INSERT INTO project_members (id, project_id, user_id, role_in_project, allocation_percentage)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      [pm.id, pm.project_id, pm.user_id, pm.role, pm.alloc]
    );
  }

  console.log('--- 10. Seeding KPIs (Performance Indicators per Staff) ---');
  const kpis = [
    // DG-level assigned KPIs to Directors
    { id: 'kpi-01', user_id: 'usr-do', assigned_by_id: 'usr-dg', dept_id: null, title: 'Operations Wing Efficiency Index', desc: 'Overall operational efficiency across Admin, Accounts, Procurement, and Planning.', target: 100, achieved: 82, unit: '%', weight: 2.0, due: '2026-12-31' },
    { id: 'kpi-02', user_id: 'usr-dtt', assigned_by_id: 'usr-dg', dept_id: null, title: 'Training & Technical Wing Output', desc: 'Number of accredited courses delivered and testing throughput achieved.', target: 100, achieved: 91, unit: '%', weight: 2.0, due: '2026-12-31' },
    { id: 'kpi-03', user_id: 'usr-dean', assigned_by_id: 'usr-dg', dept_id: null, title: 'Academic Programmes Quality Index', desc: 'Student satisfaction, pass rates, and curriculum adherence.', target: 100, achieved: 88, unit: '%', weight: 2.0, due: '2026-12-31' },

    // Chief Technologist KPIs (assigned by DTT)
    { id: 'kpi-04', user_id: 'usr-ct-testing', assigned_by_id: 'usr-dtt', dept_id: 'dept-test-lab', title: 'ISO 17025 Accreditation Milestone Achievement', desc: 'Achieve all mandatory accreditation milestones for testing laboratory renewal.', target: 100, achieved: 65, unit: '%', weight: 1.5, due: '2026-12-31' },
    { id: 'kpi-05', user_id: 'usr-ct-leather', assigned_by_id: 'usr-dtt', dept_id: 'dept-leather', title: 'Leather Testing Throughput (Samples/Quarter)', desc: 'Number of validated leather samples tested per quarter.', target: 200, achieved: 187, unit: 'samples', weight: 1.0, due: '2026-12-31' },
    { id: 'kpi-06', user_id: 'usr-ct-textile', assigned_by_id: 'usr-dtt', dept_id: 'dept-textile', title: 'Textile Yarn Testing Completion Rate', desc: 'Percentage of yarn and fabric testing orders completed on time.', target: 100, achieved: 95, unit: '%', weight: 1.0, due: '2026-12-31' },
    { id: 'kpi-07', user_id: 'usr-ct-clothing', assigned_by_id: 'usr-dtt', dept_id: 'dept-clothing', title: 'Garment Assembly Lean Training Delivery', desc: 'Completion of lean stitching and IE method training sessions for industry.', target: 8, achieved: 6, unit: 'sessions', weight: 1.0, due: '2026-12-31' },
    { id: 'kpi-08', user_id: 'usr-ct-productdev', assigned_by_id: 'usr-dtt', dept_id: 'dept-prod-dev', title: 'CAD/CAM Training Programmes Delivered', desc: 'Number of industry CAD pattern grading sessions conducted by Product Dev team.', target: 10, achieved: 9, unit: 'sessions', weight: 1.0, due: '2026-12-31' },
    { id: 'kpi-09', user_id: 'usr-ct-qa', assigned_by_id: 'usr-dtt', dept_id: 'dept-iau-qa', title: 'Quality Audit Non-Conformance Resolution Rate', desc: 'Percentage of raised non-conformances resolved within 30 days.', target: 100, achieved: 78, unit: '%', weight: 1.5, due: '2026-12-31' },

    // Operations/Admin KPIs (assigned by DO)
    { id: 'kpi-10', user_id: 'usr-accountant', assigned_by_id: 'usr-do', dept_id: 'dept-accounts', title: 'Budget Utilization Accuracy', desc: 'Monthly budget variance within ±3% of departmental allocations.', target: 100, achieved: 93, unit: '%', weight: 1.5, due: '2026-12-31' },
    { id: 'kpi-11', user_id: 'usr-procurement-officer', assigned_by_id: 'usr-do', dept_id: 'dept-procure', title: 'Procurement Cycle Time Reduction', desc: 'Reduce tender-to-award cycle by 15% against 2025 baseline.', target: 15, achieved: 11, unit: '% reduction', weight: 1.0, due: '2026-12-31' },
    { id: 'kpi-12', user_id: 'usr-ct-planning', assigned_by_id: 'usr-do', dept_id: 'dept-planning', title: 'Corporate Plan Progress Reports Submitted', desc: 'Quarterly corporate plan progress reports delivered to DG on schedule.', target: 4, achieved: 3, unit: 'reports', weight: 1.0, due: '2026-12-31' },

    // Academic KPIs (assigned by Dean)
    { id: 'kpi-13', user_id: 'usr-hod-ftas', assigned_by_id: 'usr-dean', dept_id: 'dept-ftas', title: 'Student Pass Rate - Diploma Programmes', desc: 'Overall pass rate across National Diploma in Textile Studies cohorts.', target: 90, achieved: 87, unit: '%', weight: 1.5, due: '2026-12-31' },
    { id: 'kpi-14', user_id: 'usr-lecturer', assigned_by_id: 'usr-hod-ftas', dept_id: 'dept-ftas', title: 'Lectures Delivered vs. Scheduled', desc: 'Percentage of scheduled lectures delivered without postponement.', target: 100, achieved: 96, unit: '%', weight: 1.0, due: '2026-12-31' },
    { id: 'kpi-15', user_id: 'usr-st-testing', assigned_by_id: 'usr-ct-testing', dept_id: 'dept-test-lab', title: 'Test Report Turnaround Time', desc: 'Percentage of test reports issued within 5 working days of sample receipt.', target: 95, achieved: 88, unit: '%', weight: 1.0, due: '2026-12-31' }
  ];

  for (const k of kpis) {
    await query(
      `INSERT INTO kpis (id, user_id, assigned_by_id, department_id, title, description, target_value, achieved_value, unit, weight, due_date, fiscal_year, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, '2026', 'ACTIVE')
       ON CONFLICT (id) DO NOTHING`,
      [k.id, k.user_id, k.assigned_by_id, k.dept_id || null, k.title, k.desc, k.target, k.achieved, k.unit, k.weight, k.due]
    );
  }

  console.log('--- 11. Seeding SLITA Courses & Training Programmes ---');
  const courses = [
    {
      id: 'crs-001',
      code: 'CRS-NDT-2026',
      title: 'National Diploma in Textile Studies (NDTS)',
      description: 'Comprehensive two-year national diploma covering yarn spinning, weaving, fabric analysis, and quality testing.',
      coordinator_id: 'usr-ct-textile',
      department_id: 'dept-textile',
      course_type: 'NATIONAL_DIPLOMA',
      level: 'NVQ Level 5',
      duration_hours: 480,
      max_participants: 25,
      enrolled_participants: 22,
      fee_per_participant: 45000,
      total_revenue: 990000,
      status: 'ACTIVE',
      start_date: '2026-01-06',
      end_date: '2027-11-30',
      venue: 'Textile Technology Lab - Block C'
    },
    {
      id: 'crs-002',
      code: 'CRS-GARMENT-2026',
      title: 'Professional Diploma in Garment Technology',
      description: 'Industry-aligned programme covering lean sewing, IE methods, SAM calculation, and line balancing.',
      coordinator_id: 'usr-ct-clothing',
      department_id: 'dept-clothing',
      course_type: 'PROFESSIONAL_DIPLOMA',
      level: 'NVQ Level 4',
      duration_hours: 240,
      max_participants: 30,
      enrolled_participants: 28,
      fee_per_participant: 35000,
      total_revenue: 980000,
      status: 'ACTIVE',
      start_date: '2026-03-01',
      end_date: '2026-12-15',
      venue: 'Clothing Technology Lab - Block B'
    },
    {
      id: 'crs-003',
      code: 'CRS-LFD-2026',
      title: 'Leather & Footwear Design Certificate',
      description: 'Short certificate programme on footwear pattern making, last fitting, upper stitching, and sole assembly.',
      coordinator_id: 'usr-ct-leather',
      department_id: 'dept-leather',
      course_type: 'CERTIFICATE',
      level: 'NVQ Level 3',
      duration_hours: 120,
      max_participants: 20,
      enrolled_participants: 18,
      fee_per_participant: 22000,
      total_revenue: 396000,
      status: 'ACTIVE',
      start_date: '2026-04-01',
      end_date: '2026-10-31',
      venue: 'Leather Technology Lab - Block D'
    },
    {
      id: 'crs-004',
      code: 'CRS-CAD-2026',
      title: 'CAD/CAM Pattern Grading & Marker Planning',
      description: 'Industry workshop on digital grading, marker efficiency, and computer-aided design using Optitex and Gerber.',
      coordinator_id: 'usr-ct-productdev',
      department_id: 'dept-prod-dev',
      course_type: 'CORPORATE_WORKSHOP',
      level: 'INTERMEDIATE',
      duration_hours: 40,
      max_participants: 15,
      enrolled_participants: 15,
      fee_per_participant: 18000,
      total_revenue: 270000,
      status: 'COMPLETED',
      start_date: '2026-07-15',
      end_date: '2026-09-30',
      venue: 'Product Development Studio - Block A'
    },
    {
      id: 'crs-005',
      code: 'CRS-QA-2026',
      title: 'ISO 9001 Quality Management Systems for Apparel',
      description: 'Quality management training for industry personnel covering ISO 9001:2015 standard implementation and internal audit.',
      coordinator_id: 'usr-ct-qa',
      department_id: 'dept-iau-qa',
      course_type: 'CORPORATE_WORKSHOP',
      level: 'ADVANCED',
      duration_hours: 32,
      max_participants: 20,
      enrolled_participants: 17,
      fee_per_participant: 25000,
      total_revenue: 425000,
      status: 'ACTIVE',
      start_date: '2026-09-01',
      end_date: '2026-11-30',
      venue: 'QA Training Room - Block A'
    },
    {
      id: 'crs-006',
      code: 'CRS-TEST-2026',
      title: 'Textile Testing Methods & Standards - Short Course',
      description: 'Practical training on physical and chemical textile testing using BS, ISO, and AATCC standards.',
      coordinator_id: 'usr-ct-testing',
      department_id: 'dept-test-lab',
      course_type: 'SHORT_COURSE',
      level: 'INTERMEDIATE',
      duration_hours: 60,
      max_participants: 12,
      enrolled_participants: 12,
      fee_per_participant: 30000,
      total_revenue: 360000,
      status: 'ACTIVE',
      start_date: '2026-08-01',
      end_date: '2026-11-15',
      venue: 'Physical Testing Laboratory'
    },
    {
      id: 'crs-007',
      code: 'CRS-FTAS-DIP-2026',
      title: 'BSc (Hons) in Textile & Apparel Management - Year 1',
      description: 'First year of the academic degree programme covering textile science, design fundamentals, and management principles.',
      coordinator_id: 'usr-lecturer',
      department_id: 'dept-ftas',
      course_type: 'ACADEMIC_DEGREE',
      level: 'DEGREE',
      duration_hours: 1200,
      max_participants: 35,
      enrolled_participants: 31,
      fee_per_participant: 85000,
      total_revenue: 2635000,
      status: 'ACTIVE',
      start_date: '2026-01-10',
      end_date: '2026-12-10',
      venue: 'FTAS Academic Block - Level 3'
    },
    {
      id: 'crs-008',
      code: 'CRS-TRAIN-NVQ-2026',
      title: 'NVQ Level 2 - Sewing Machine Operation',
      description: 'Vocational training for entry-level garment workers covering basic machine operations and stitch quality standards.',
      coordinator_id: 'usr-dtt',
      department_id: 'dept-training',
      course_type: 'NVQ_VOCATIONAL',
      level: 'NVQ Level 2',
      duration_hours: 80,
      max_participants: 40,
      enrolled_participants: 38,
      fee_per_participant: 8000,
      total_revenue: 304000,
      status: 'ACTIVE',
      start_date: '2026-06-01',
      end_date: '2026-11-30',
      venue: 'Sewing Technology Workshop - Block B'
    }
  ];

  for (const c of courses) {
    await query(
      `INSERT INTO courses (id, code, title, description, coordinator_id, department_id, course_type, level, duration_hours, max_participants, enrolled_participants, fee_per_participant, total_revenue, status, start_date, end_date, venue)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       ON CONFLICT (id) DO NOTHING`,
      [c.id, c.code, c.title, c.description, c.coordinator_id, c.department_id, c.course_type, c.level, c.duration_hours, c.max_participants, c.enrolled_participants, c.fee_per_participant, c.total_revenue, c.status, c.start_date, c.end_date, c.venue]
    );
  }

  console.log('--- 12. Seeding Course Sessions (Progress Tracking) ---');
  const sessions = [
    { id: 'ses-001', course_id: 'crs-001', date: '2026-10-06', num: 38, topic: 'Woven Fabric Defect Analysis - Double Picks & Float Errors', hours: 4.0, attendance: 21, notes: 'Hands-on loom fault inspection exercise completed.', marker: 'usr-ct-textile' },
    { id: 'ses-002', course_id: 'crs-002', num: 24, date: '2026-10-07', topic: 'SAM Calculation & Line Balancing Practical', hours: 6.0, attendance: 27, notes: 'Time study on 5-pocket jeans line. All targets met.', marker: 'usr-ct-clothing' },
    { id: 'ses-003', course_id: 'crs-003', num: 18, date: '2026-10-08', topic: 'Heel & Counter Assembly - Injection Moulding', hours: 3.0, attendance: 17, notes: 'New batch of materials used. Good participation.', marker: 'usr-ct-leather' },
    { id: 'ses-004', course_id: 'crs-005', num: 4, date: '2026-10-09', topic: 'ISO 9001 Clause 8 - Operational Planning & Control', hours: 4.0, attendance: 16, notes: 'Mock internal audit exercise carried out by trainees.', marker: 'usr-ct-qa' },
    { id: 'ses-005', course_id: 'crs-006', num: 7, date: '2026-10-10', topic: 'Colorfastness to Washing (ISO 105-C06)', hours: 5.0, attendance: 12, notes: 'Full specimen set evaluated with standard Blue Wool ratings.', marker: 'usr-ct-testing' },
    { id: 'ses-006', course_id: 'crs-007', num: 28, date: '2026-10-10', topic: 'Supply Chain Management in Textile Exports', hours: 3.0, attendance: 30, notes: 'Guest lecture by industry professional from MAS Holdings.', marker: 'usr-lecturer' },
    { id: 'ses-007', course_id: 'crs-008', num: 10, date: '2026-10-11', topic: 'Overlock Machine - Seam Tension Adjustment', hours: 4.0, attendance: 37, notes: 'Practical on 5-thread overedge seam quality improvement.', marker: 'usr-dtt' },
    { id: 'ses-008', course_id: 'crs-001', num: 39, date: '2026-10-13', topic: 'Knitted Fabric Structure - Interlock vs Rib Analysis', hours: 4.0, attendance: 22, notes: 'Microscopic analysis of knit structures completed.', marker: 'usr-ct-textile' }
  ];

  for (const s of sessions) {
    await query(
      `INSERT INTO course_sessions (id, course_id, session_date, session_number, topic, hours_delivered, attendance_count, notes, marked_by_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO NOTHING`,
      [s.id, s.course_id, s.date, s.num, s.topic, s.hours, s.attendance, s.notes, s.marker]
    );
  }

  console.log('--- SLITA Seeding Completed Successfully! ---');
}

module.exports = { seed };

