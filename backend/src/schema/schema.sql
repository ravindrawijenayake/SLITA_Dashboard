-- SLITA Information System (SIS) PostgreSQL Schema

-- 1. Institutional Wings
CREATE TABLE IF NOT EXISTS wings (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  head_user_id VARCHAR(36),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. System Roles
CREATE TABLE IF NOT EXISTS roles (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  permissions TEXT,
  parent_role_id VARCHAR(36) REFERENCES roles(id) ON DELETE SET NULL,
  level INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add hierarchical fields to roles if table already existed
ALTER TABLE roles ADD COLUMN IF NOT EXISTS parent_role_id VARCHAR(36) REFERENCES roles(id) ON DELETE SET NULL;
ALTER TABLE roles ADD COLUMN IF NOT EXISTS level INTEGER NOT NULL DEFAULT 0;

-- 3. Departments
CREATE TABLE IF NOT EXISTS departments (
  id VARCHAR(36) PRIMARY KEY,
  wing_id VARCHAR(36),
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  head_of_department_id VARCHAR(36),
  budget_allocated NUMERIC(14,2) DEFAULT 0.00,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_department_wing FOREIGN KEY (wing_id) REFERENCES wings(id) ON DELETE SET NULL
);

-- 4. Sections
CREATE TABLE IF NOT EXISTS sections (
  id VARCHAR(36) PRIMARY KEY,
  department_id VARCHAR(36) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  head_of_section_id VARCHAR(36),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_section_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
);

-- 5. Users
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  employee_id VARCHAR(50) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30),
  designation VARCHAR(150) NOT NULL,
  salary_cadre VARCHAR(50),
  rank_level INTEGER NOT NULL DEFAULT 3,
  wing_id VARCHAR(36),
  department_id VARCHAR(36),
  section_id VARCHAR(36),
  reports_to_id VARCHAR(36),
  role_id VARCHAR(36) NOT NULL,
  status VARCHAR(20) DEFAULT 'ACTIVE',
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_wing FOREIGN KEY (wing_id) REFERENCES wings(id) ON DELETE SET NULL,
  CONSTRAINT fk_user_role FOREIGN KEY (role_id) REFERENCES roles(id),
  CONSTRAINT fk_user_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_user_section FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL,
  CONSTRAINT fk_user_reports_to FOREIGN KEY (reports_to_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 6. Projects & Members
CREATE TABLE IF NOT EXISTS projects (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  wing_id VARCHAR(36),
  department_id VARCHAR(36) NOT NULL,
  section_id VARCHAR(36),
  lead_id VARCHAR(36) NOT NULL,
  priority VARCHAR(20) DEFAULT 'MEDIUM',
  status VARCHAR(20) DEFAULT 'PLANNING',
  start_date DATE NOT NULL,
  target_completion_date DATE NOT NULL,
  completion_percentage INTEGER DEFAULT 0,
  allocated_budget NUMERIC(14,2) DEFAULT 0.00,
  spent_budget NUMERIC(14,2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_project_wing FOREIGN KEY (wing_id) REFERENCES wings(id) ON DELETE SET NULL,
  CONSTRAINT fk_project_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_project_section FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL,
  CONSTRAINT fk_project_lead FOREIGN KEY (lead_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS project_members (
  id VARCHAR(36) PRIMARY KEY,
  project_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  role_in_project VARCHAR(100) NOT NULL,
  allocation_percentage INTEGER DEFAULT 50,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_project_member UNIQUE (project_id, user_id),
  CONSTRAINT fk_pm_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_pm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 7. Tasks (Assigned Top-Down to Subordinates)
CREATE TABLE IF NOT EXISTS tasks (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  assigned_to_id VARCHAR(36) NOT NULL,
  assigned_by_id VARCHAR(36) NOT NULL,
  department_id VARCHAR(36),
  project_id VARCHAR(36),
  priority VARCHAR(20) DEFAULT 'MEDIUM',
  status VARCHAR(20) DEFAULT 'PENDING',
  completion_percentage INTEGER DEFAULT 0,
  due_date DATE,
  feedback TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_task_assignee FOREIGN KEY (assigned_to_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_task_assigner FOREIGN KEY (assigned_by_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_task_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_task_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
);

-- 8. Performance Progress Logs (Officers record progress, hours, achievements)
CREATE TABLE IF NOT EXISTS performance_records (
  id VARCHAR(36) PRIMARY KEY,
  task_id VARCHAR(36),
  user_id VARCHAR(36) NOT NULL,
  log_date DATE DEFAULT CURRENT_DATE,
  hours_spent NUMERIC(5,2) DEFAULT 0.00,
  progress_percentage INTEGER DEFAULT 0,
  achievements TEXT NOT NULL,
  blockers_challenges TEXT,
  status_marker VARCHAR(30) DEFAULT 'ON_TRACK',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_perf_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL,
  CONSTRAINT fk_perf_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 9. Immutable Audit Logs (Undeletable space enforced via Trigger)
CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(36),
  details TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Immutability enforcement function
CREATE OR REPLACE FUNCTION prevent_audit_tampering()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'SECURITY VIOLATION: Audit logs are permanently immutable and cannot be deleted or modified.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW
EXECUTE FUNCTION prevent_audit_tampering();

-- 10. KPIs (Key Performance Indicators for each staff member - assigned top-down)
CREATE TABLE IF NOT EXISTS kpis (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  assigned_by_id VARCHAR(36) NOT NULL,
  department_id VARCHAR(36),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  target_value NUMERIC(10,2) NOT NULL DEFAULT 100,
  achieved_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  unit VARCHAR(50) DEFAULT '%',
  weight NUMERIC(5,2) DEFAULT 1.00,
  period VARCHAR(20) DEFAULT 'ANNUAL',
  fiscal_year VARCHAR(10) DEFAULT '2026',
  status VARCHAR(20) DEFAULT 'ACTIVE',
  due_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_kpi_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_kpi_assigner FOREIGN KEY (assigned_by_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_kpi_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

-- Allocation Types & Statuses (DO block ensures idempotency)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'allocation_type') THEN
        CREATE TYPE allocation_type AS ENUM ('Class', 'Project', 'Procurement', 'SpecialAssignment');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'allocation_status') THEN
        CREATE TYPE allocation_status AS ENUM ('Pending', 'Accepted', 'Refused', 'Altered', 'Completed');
    END IF;
END $$;

-- Allocations (tasks)
CREATE TABLE IF NOT EXISTS allocations (
    id VARCHAR(36) PRIMARY KEY,
    allocator_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assignee_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    type allocation_type NOT NULL,
    status allocation_status NOT NULL DEFAULT 'Pending',
    title VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Timeslots for allocations
CREATE TABLE IF NOT EXISTS allocation_timeslots (
    id VARCHAR(36) PRIMARY KEY,
    allocation_id VARCHAR(36) NOT NULL REFERENCES allocations(id) ON DELETE CASCADE,
    start_ts TIMESTAMP WITH TIME ZONE NOT NULL,
    end_ts TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Refusal reasons (required when status = Refused)
CREATE TABLE IF NOT EXISTS allocation_refusals (
    allocation_id VARCHAR(36) PRIMARY KEY REFERENCES allocations(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Alternative time slots proposed by assignee (max 3 per allocation)
CREATE TABLE IF NOT EXISTS allocation_alternatives (
    id VARCHAR(36) PRIMARY KEY,
    allocation_id VARCHAR(36) NOT NULL REFERENCES allocations(id) ON DELETE CASCADE,
    start_ts TIMESTAMP WITH TIME ZONE NOT NULL,
    end_ts TIMESTAMP WITH TIME ZONE NOT NULL,
    selected BOOLEAN DEFAULT FALSE
);

-- Notifications table (in‑app)
CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    allocation_id VARCHAR(36) REFERENCES allocations(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for quick lookup
CREATE INDEX IF NOT EXISTS idx_allocations_assignee ON allocations(assignee_id, status);
CREATE INDEX IF NOT EXISTS idx_allocations_allocator ON allocations(allocator_id, status);

-- BSC / Strategic Alignment columns (added for Hoshin Kanri feature)
ALTER TABLE allocations ADD COLUMN IF NOT EXISTS bsc_category VARCHAR(50) DEFAULT 'Internal Process';
ALTER TABLE allocations ADD COLUMN IF NOT EXISTS estimated_hours NUMERIC(5,2) DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_allocation_timeslots_alloc ON allocation_timeslots(allocation_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);


-- 11. Courses / Training Programmes (SLITA's core business)
CREATE TABLE IF NOT EXISTS courses (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  coordinator_id VARCHAR(36) NOT NULL,
  department_id VARCHAR(36) NOT NULL,
  course_type VARCHAR(50) DEFAULT 'PROFESSIONAL_DIPLOMA',
  level VARCHAR(50) DEFAULT 'INTERMEDIATE',
  duration_hours INTEGER DEFAULT 120,
  max_participants INTEGER DEFAULT 30,
  enrolled_participants INTEGER DEFAULT 0,
  fee_per_participant NUMERIC(10,2) DEFAULT 0.00,
  total_revenue NUMERIC(14,2) DEFAULT 0.00,
  status VARCHAR(20) DEFAULT 'PLANNED',
  start_date DATE,
  end_date DATE,
  venue VARCHAR(150),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_course_coordinator FOREIGN KEY (coordinator_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_course_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
);

-- 12. Course Sessions / Progress Logs (Coordinator marks progress)
CREATE TABLE IF NOT EXISTS course_sessions (
  id VARCHAR(36) PRIMARY KEY,
  course_id VARCHAR(36) NOT NULL,
  session_date DATE NOT NULL,
  session_number INTEGER NOT NULL,
  topic VARCHAR(255) NOT NULL,
  hours_delivered NUMERIC(5,2) DEFAULT 0.00,
  attendance_count INTEGER DEFAULT 0,
  notes TEXT,
  marked_by_id VARCHAR(36),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_session_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_session_marker FOREIGN KEY (marked_by_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 13. Official Salary Codes (SLITA Cadres & Scales managed by Super Admin)
CREATE TABLE IF NOT EXISTS salary_codes (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(50) DEFAULT 'OPERATIONAL_SUPPORT',
  salary_scale TEXT,
  minimum_basic NUMERIC(12,2) DEFAULT 0.00,
  maximum_basic NUMERIC(12,2) DEFAULT 0.00,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 14. System Content & Front Page Management (CMS managed by Super Admin)
CREATE TABLE IF NOT EXISTS system_content (
  id VARCHAR(36) PRIMARY KEY,
  section_key VARCHAR(50) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  subtitle TEXT,
  content_text TEXT,
  image_urls TEXT,
  meta_data TEXT,
  is_published BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 15. Classrooms & Specialized Laboratories
CREATE TABLE IF NOT EXISTS classrooms (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  building VARCHAR(100) DEFAULT 'Main Academic Complex',
  floor VARCHAR(50) DEFAULT 'Ground Floor',
  capacity INTEGER DEFAULT 30,
  room_type VARCHAR(50) DEFAULT 'LECTURE_HALL',
  facilities TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 16. Course Timetables & Resource Allocation (Weekday & Weekend slots with Lecturer, Technologist, Coordinator)
CREATE TABLE IF NOT EXISTS course_timetables (
  id VARCHAR(36) PRIMARY KEY,
  course_id VARCHAR(36) NOT NULL,
  schedule_type VARCHAR(20) DEFAULT 'WEEKDAY',
  day_of_week VARCHAR(20) NOT NULL,
  start_time VARCHAR(10) NOT NULL,
  end_time VARCHAR(10) NOT NULL,
  classroom_id VARCHAR(36),
  lecturer_id VARCHAR(36),
  technologist_id VARCHAR(36),
  coordinator_id VARCHAR(36),
  topic VARCHAR(255),
  batch_number VARCHAR(50) DEFAULT 'Batch 01',
  recurring BOOLEAN DEFAULT TRUE,
  status VARCHAR(20) DEFAULT 'SCHEDULED',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tt_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_tt_classroom FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE SET NULL,
  CONSTRAINT fk_tt_lecturer FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_tt_technologist FOREIGN KEY (technologist_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_tt_coordinator FOREIGN KEY (coordinator_id) REFERENCES users(id) ON DELETE SET NULL
);

