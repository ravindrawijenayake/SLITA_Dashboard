const { query } = require('../config/db');

async function seedNewModules() {
  console.log('--- Checking & Seeding New Modules (Salary Codes, CMS, Classrooms, Timetables, Supervisors) ---');

  // 1. Seed Salary Codes
  try {
    const scCheck = await query('SELECT count(*) as count FROM salary_codes');
    if (parseInt(scCheck.rows[0]?.count || 0, 10) === 0) {
      console.log('Seeding SLITA Salary Cadres & Codes...');
      const salaryCodes = [
        {
          id: 'sc-hm1-3',
          code: 'HM 1-3',
          title: 'Executive Management (CEO / Director General)',
          category: 'EXECUTIVE',
          salary_scale: 'Rs. 86,550 - 2,420 x 15 - 122,850',
          min_basic: 86550,
          max_basic: 122850,
          description: 'Director General / CEO institutional apex executive cadre.'
        },
        {
          id: 'sc-hm1-1',
          code: 'HM 1-1',
          title: 'Senior Executive / Wing Director (DO / DTT / Dean)',
          category: 'EXECUTIVE',
          salary_scale: 'Rs. 80,295 - 2,270 x 15 - 114,345',
          min_basic: 80295,
          max_basic: 114345,
          description: 'Directors of Operations, Training & Technical, and Academic Dean.'
        },
        {
          id: 'sc-mm1-2',
          code: 'MM 1-2',
          title: 'Senior Management / Chief Technologist (HoD)',
          category: 'SENIOR_MANAGEMENT',
          salary_scale: 'Rs. 64,595 - 1,630 x 15 - 89,045',
          min_basic: 64595,
          max_basic: 89045,
          description: 'Chief Technologists, Chief Engineers, Assistant Directors.'
        },
        {
          id: 'sc-mm1-1',
          code: 'MM 1-1',
          title: 'Management / Senior Officer / Senior Lecturer',
          category: 'SENIOR_MANAGEMENT',
          salary_scale: 'Rs. 53,175 - 1,375 x 10 - 66,925',
          min_basic: 53175,
          max_basic: 66925,
          description: 'Administrative Officers, Senior Lecturers, Senior Testing Officers.'
        },
        {
          id: 'sc-jm1-2',
          code: 'JM 1-2',
          title: 'Junior Management / Technologist / Lecturer',
          category: 'ACADEMIC_TECHNICAL',
          salary_scale: 'Rs. 42,600 - 755 x 10 - 50,150',
          min_basic: 42600,
          max_basic: 50150,
          description: 'Technical Specialists, Engineers, Lecturers in Textile/Clothing.'
        },
        {
          id: 'sc-jm1-1',
          code: 'JM 1-1',
          title: 'Junior Technical Executive / Assistant Lecturer',
          category: 'ACADEMIC_TECHNICAL',
          salary_scale: 'Rs. 38,490 - 755 x 10 - 46,040',
          min_basic: 38490,
          max_basic: 46040,
          description: 'Assistant Technologists, Lab Demonstrators, Asst. IT Officers.'
        },
        {
          id: 'sc-ma1-3',
          code: 'MA 1-3',
          title: 'Management Assistant (HR / Admin / Accounts)',
          category: 'SUPPORT',
          salary_scale: 'Rs. 27,910 - 300 x 10 - 30,910',
          min_basic: 27910,
          max_basic: 30910,
          description: 'Operational Management Assistants and Secretarial Officers.'
        },
        {
          id: 'sc-ma1-2',
          code: 'MA 1-2',
          title: 'Technical Support / CAD Operator / Lab Assistant',
          category: 'SUPPORT',
          salary_scale: 'Rs. 25,520 - 300 x 10 - 28,520',
          min_basic: 25520,
          max_basic: 28520,
          description: 'CAD/CAM Operators, Textile Testing Lab Assistants, Storekeepers.'
        },
        {
          id: 'sc-pl1-3',
          code: 'PL 1-3',
          title: 'Primary Skilled / Machine Operator / Driver',
          category: 'PRIMARY',
          salary_scale: 'Rs. 24,250 - 250 x 10 - 26,750',
          min_basic: 24250,
          max_basic: 26750,
          description: 'Drivers, Maintenance Mechanics, Workshop Machine Operators.'
        }
      ];

      for (const sc of salaryCodes) {
        await query(
          `INSERT INTO salary_codes (id, code, title, category, salary_scale, minimum_basic, maximum_basic, description, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
           ON CONFLICT (code) DO NOTHING`,
          [sc.id, sc.code, sc.title, sc.category, sc.salary_scale, sc.min_basic, sc.max_basic, sc.description]
        );
      }
    }
  } catch (err) {
    console.error('Error seeding salary_codes:', err.message);
  }

  // 2. Seed Classrooms & Specialized Laboratories
  try {
    const crCheck = await query('SELECT count(*) as count FROM classrooms');
    if (parseInt(crCheck.rows[0]?.count || 0, 10) === 0) {
      console.log('Seeding SLITA Classrooms & Specialized Labs...');
      const rooms = [
        {
          id: 'cr-cad',
          code: 'CR-CAD',
          name: 'CAD/CAM Computer Laboratory',
          building: 'Textile Technology Complex',
          floor: '1st Floor',
          capacity: 30,
          room_type: 'COMPUTER_LAB',
          facilities: JSON.stringify(['Lectra Modaris Workstations', 'Gerber Digitizer Table', 'A0 Large Format Plotter', 'Multimedia Projector', 'Central AC', 'Gigabit LAN'])
        },
        {
          id: 'cr-test',
          code: 'CR-TEST',
          name: 'Physical & Chemical Textile Testing Lab',
          building: 'Testing & Conformity Wing',
          floor: 'Ground Floor',
          capacity: 25,
          room_type: 'TEXTILE_TESTING_LAB',
          facilities: JSON.stringify(['Instron Tensile Strength Tester', 'Datacolor Spectrophotometer', 'Rotawash Colorfastness Rig', 'Standard VeriVide Light Box', 'Fume Extraction Hoods'])
        },
        {
          id: 'cr-pilot',
          code: 'CR-PILOT',
          name: 'Garment Manufacturing Pilot Plant & Workshop',
          building: 'Industrial Workshop Complex',
          floor: 'Ground Floor',
          capacity: 40,
          room_type: 'PILOT_PLANT',
          facilities: JSON.stringify(['High-Speed Juki Single Needle Machines', '5-Thread Pegasus Overlock Stations', 'Brother Automated Buttonholer', 'Veit Steam Pressing Station'])
        },
        {
          id: 'cr-lh01',
          code: 'CR-LH01',
          name: 'Executive Lecture Hall 01',
          building: 'Main Academic Block',
          floor: '2nd Floor',
          capacity: 55,
          room_type: 'LECTURE_HALL',
          facilities: JSON.stringify(['Interactive Smart Board', 'Dolby PA System', 'Tiered Amphitheater Seating', 'High-Speed Wi-Fi', 'Central AC'])
        },
        {
          id: 'cr-lh02',
          code: 'CR-LH02',
          name: 'Lecture Hall 02',
          building: 'Main Academic Block',
          floor: '2nd Floor',
          capacity: 45,
          room_type: 'LECTURE_HALL',
          facilities: JSON.stringify(['Laser Projector', 'Motorized Screen', 'Wireless Microphone', 'Whiteboard', 'AC'])
        },
        {
          id: 'cr-aud',
          code: 'CR-AUD',
          name: 'Dr. Lakshman Ratnapala Memorial Auditorium',
          building: 'Administration & Governance Complex',
          floor: '1st Floor',
          capacity: 250,
          room_type: 'AUDITORIUM',
          facilities: JSON.stringify(['Stage Lighting Truss', 'Digital Audio Mixer & Array Speakers', 'Dual 4K Projectors', 'Live HD Webcast Equipment'])
        }
      ];

      for (const r of rooms) {
        await query(
          `INSERT INTO classrooms (id, code, name, building, floor, capacity, room_type, facilities, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
           ON CONFLICT (code) DO NOTHING`,
          [r.id, r.code, r.name, r.building, r.floor, r.capacity, r.room_type, r.facilities]
        );
      }
    }
  } catch (err) {
    console.error('Error seeding classrooms:', err.message);
  }

  // 3. Seed System Content (CMS)
  try {
    const scmsCheck = await query('SELECT count(*) as count FROM system_content');
    if (parseInt(scmsCheck.rows[0]?.count || 0, 10) === 0) {
      console.log('Seeding Front Page CMS & Institutional Content...');
      const contents = [
        {
          id: 'cms-hero',
          section_key: 'hero_banner',
          title: 'Empowering the Future of Textile & Apparel Excellence',
          subtitle: 'Sri Lanka Institute of Textile & Apparel — Premier National Technical Education, Testing & Consultancy Institute under the Ministry of Industry',
          content_text: 'SLITA provides world-class technical education, laboratory testing, industrial research, and corporate training to propel Sri Lanka apparel manufacturing to global leadership.',
          image_urls: JSON.stringify([
            'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&w=1600&q=80'
          ]),
          meta_data: JSON.stringify({
            badge: 'Ministry of Industry • Sri Lanka',
            announcementTicker: 'Admissions Open: National Diploma in Textile Technology (NVQ Level 5) & Advanced CAD/CAM Sampling 2026/2027!',
            callToActionText: 'Explore Academic Catalog',
            academicYear: '2026/2027'
          })
        },
        {
          id: 'cms-vision',
          section_key: 'institutional_vision',
          title: 'Vision & Strategic Mandate',
          subtitle: 'Center of Excellence in South Asia',
          content_text: 'To be the premier center of technical excellence in South Asia for textile, apparel, and footwear technology, industrial testing, research innovation, and high-caliber human resource development.',
          image_urls: JSON.stringify([]),
          meta_data: JSON.stringify({ establishedYear: '2009', legalAct: 'Act No. 40 of 2009' })
        },
        {
          id: 'cms-mission',
          section_key: 'institutional_mission',
          title: 'Institutional Mission',
          subtitle: 'Propelling National Industrial Competitiveness',
          content_text: 'To advance industrial competitiveness by producing industry-ready technical leaders, providing accredited laboratory conformity assessments, offering specialized engineering consultancy, and fostering sustainable innovation across the value chain.',
          image_urls: JSON.stringify([]),
          meta_data: JSON.stringify({})
        }
      ];

      for (const c of contents) {
        await query(
          `INSERT INTO system_content (id, section_key, title, subtitle, content_text, image_urls, meta_data, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
           ON CONFLICT (section_key) DO NOTHING`,
          [c.id, c.section_key, c.title, c.subtitle, c.content_text, c.image_urls, c.meta_data]
        );
      }
    }
  } catch (err) {
    console.error('Error seeding system_content:', err.message);
  }

  // 4. Seed Immediate Supervisors in users table
  try {
    console.log('Synchronizing staff immediate supervisors (reporting hierarchy)...');
    const supervisorMappings = [
      { userId: 'usr-dean', supervisorId: 'usr-dg' },
      { userId: 'usr-dtt', supervisorId: 'usr-dg' },
      { userId: 'usr-do', supervisorId: 'usr-dg' },
      { userId: 'usr-engineer-it', supervisorId: 'usr-dg' },
      { userId: 'usr-auditor', supervisorId: 'usr-chairman' },
      { userId: 'usr-ad-admin', supervisorId: 'usr-do' },
      { userId: 'usr-ao-admin', supervisorId: 'usr-ad-admin' },
      { userId: 'usr-ma-hr', supervisorId: 'usr-ao-admin' },
      { userId: 'usr-ct-testing', supervisorId: 'usr-dtt' },
      { userId: 'usr-ct-clothing', supervisorId: 'usr-dtt' },
      { userId: 'usr-ct-textile', supervisorId: 'usr-dtt' },
      { userId: 'usr-ct-qa', supervisorId: 'usr-dtt' },
      { userId: 'usr-ct-planning', supervisorId: 'usr-do' },
      { userId: 'usr-lecturer', supervisorId: 'usr-dean' }
    ];

    for (const m of supervisorMappings) {
      await query(
        'UPDATE users SET reports_to_id = $1 WHERE id = $2',
        [m.supervisorId, m.userId]
      );
    }
  } catch (err) {
    console.error('Error updating supervisors:', err.message);
  }

  // 5. Seed Course Timetables (Weekly Weekday & Weekend Allocations)
  try {
    const ttCheck = await query('SELECT count(*) as count FROM course_timetables');
    if (parseInt(ttCheck.rows[0]?.count || 0, 10) === 0) {
      console.log('Seeding Weekly Weekday & Weekend Class Timetables...');
      const timetables = [
        {
          id: 'tt-001',
          course_id: 'crs-001',
          schedule_type: 'WEEKDAY',
          day_of_week: 'MONDAY',
          start_time: '08:30',
          end_time: '12:30',
          classroom_id: 'cr-lh01',
          lecturer_id: 'usr-ct-textile',
          technologist_id: 'usr-lecturer',
          coordinator_id: 'usr-ct-textile',
          topic: 'Module 1: Fiber Science & Advanced Yarn Geometry',
          batch_number: 'Batch 2026-A',
          recurring: true
        },
        {
          id: 'tt-002',
          course_id: 'crs-001',
          schedule_type: 'WEEKDAY',
          day_of_week: 'WEDNESDAY',
          start_time: '13:00',
          end_time: '17:00',
          classroom_id: 'cr-test',
          lecturer_id: 'usr-ct-testing',
          technologist_id: 'usr-lecturer',
          coordinator_id: 'usr-ct-textile',
          topic: 'Lab Practicals: Tensile, Tear & Bursting Strength Standards',
          batch_number: 'Batch 2026-A',
          recurring: true
        },
        {
          id: 'tt-003',
          course_id: 'crs-002',
          schedule_type: 'WEEKDAY',
          day_of_week: 'TUESDAY',
          start_time: '09:00',
          end_time: '13:00',
          classroom_id: 'cr-pilot',
          lecturer_id: 'usr-ct-clothing',
          technologist_id: 'usr-ao-admin',
          coordinator_id: 'usr-ct-clothing',
          topic: 'SAM Calculation, Progressive Bundle System & Line Ergonomics',
          batch_number: 'Batch 2026-I',
          recurring: true
        },
        {
          id: 'tt-004',
          course_id: 'crs-002',
          schedule_type: 'WEEKDAY',
          day_of_week: 'THURSDAY',
          start_time: '13:30',
          end_time: '17:00',
          classroom_id: 'cr-pilot',
          lecturer_id: 'usr-ct-clothing',
          technologist_id: 'usr-ao-admin',
          coordinator_id: 'usr-ct-clothing',
          topic: 'Automated Overlock & Interlock Stitch Tuning Practical',
          batch_number: 'Batch 2026-I',
          recurring: true
        },
        {
          id: 'tt-005',
          course_id: 'crs-3eb2d47d',
          schedule_type: 'WEEKEND',
          day_of_week: 'SATURDAY',
          start_time: '08:30',
          end_time: '16:30',
          classroom_id: 'cr-cad',
          lecturer_id: 'usr-lecturer',
          technologist_id: 'usr-engineer-it',
          coordinator_id: 'usr-lecturer',
          topic: 'Weekend Executive Batch: 3D Virtual Pattern Draping & Avatar Scaling',
          batch_number: 'Weekend CAD Batch 04',
          recurring: true
        },
        {
          id: 'tt-006',
          course_id: 'crs-3eb2d47d',
          schedule_type: 'WEEKEND',
          day_of_week: 'SUNDAY',
          start_time: '09:00',
          end_time: '15:00',
          classroom_id: 'cr-cad',
          lecturer_id: 'usr-lecturer',
          technologist_id: 'usr-engineer-it',
          coordinator_id: 'usr-lecturer',
          topic: 'Automated Marker Optimization, Fabric Utilization & CNC Cutting',
          batch_number: 'Weekend CAD Batch 04',
          recurring: true
        }
      ];

      for (const t of timetables) {
        await query(
          `INSERT INTO course_timetables (id, course_id, schedule_type, day_of_week, start_time, end_time, classroom_id, lecturer_id, technologist_id, coordinator_id, topic, batch_number, recurring, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'SCHEDULED')
           ON CONFLICT (id) DO NOTHING`,
          [t.id, t.course_id, t.schedule_type, t.day_of_week, t.start_time, t.end_time, t.classroom_id, t.lecturer_id, t.technologist_id, t.coordinator_id, t.topic, t.batch_number, t.recurring]
        );
      }
    }
  // 5. Seed Initial Task Allocations & Notifications
  try {
    const allocCheck = await query('SELECT count(*) as count FROM allocations');
    if (parseInt(allocCheck.rows[0]?.count || 0, 10) === 0) {
      console.log('Seeding SLITA Task Allocations, Timeslots, and Notifications...');
      const sampleAllocations = [
        {
          id: 'alloc-001',
          allocator_id: 'usr-dean',
          assignee_id: 'usr-lecturer',
          type: 'Class',
          status: 'Pending',
          title: 'Specialized CAD Pattern Grading Module for Industry Batch',
          description: 'Deliver 12-hour advanced Gerber Accumark grading practical sessions with automated marker scaling.',
          timeslots: [
            { start_ts: '2026-11-02T09:00:00Z', end_ts: '2026-11-02T13:00:00Z' },
            { start_ts: '2026-11-04T09:00:00Z', end_ts: '2026-11-04T13:00:00Z' },
            { start_ts: '2026-11-06T09:00:00Z', end_ts: '2026-11-06T13:00:00Z' }
          ]
        },
        {
          id: 'alloc-002',
          allocator_id: 'usr-dtt',
          assignee_id: 'usr-ct-textile',
          type: 'Procurement',
          status: 'Accepted',
          title: 'Technical Specification Review for High-Speed Tensile Tester',
          description: 'Prepare tender evaluation technical criterion, calibrate load-cell precision standards, and review ISO 13934 conformity.',
          timeslots: [
            { start_ts: '2026-11-03T10:00:00Z', end_ts: '2026-11-03T16:00:00Z' }
          ]
        },
        {
          id: 'alloc-003',
          allocator_id: 'usr-dtt',
          assignee_id: 'usr-ct-clothing',
          type: 'Project',
          status: 'Refused',
          title: 'Factory Technical Diagnostic Audit: MAS Line Efficiency',
          description: 'On-site technical audit of robotic sewing attachments and steam press boiler steam loss.',
          refusal_reason: 'Prior commitment: Scheduled conducting NVQ Level 6 National Assessor Evaluation on these dates.',
          timeslots: [
            { start_ts: '2026-11-05T08:30:00Z', end_ts: '2026-11-05T17:00:00Z' }
          ],
          alternatives: [
            { start_ts: '2026-11-09T08:30:00Z', end_ts: '2026-11-09T17:00:00Z' },
            { start_ts: '2026-11-10T08:30:00Z', end_ts: '2026-11-10T17:00:00Z' }
          ]
        },
        {
          id: 'alloc-004',
          allocator_id: 'usr-dg',
          assignee_id: 'usr-engineer-it',
          type: 'SpecialAssignment',
          status: 'Completed',
          title: 'Campus Fiber Network Switch Overhaul & Security Patching',
          description: 'Deploy firmware updates across all 10 academic and testing lab switches; isolate public Wi-Fi VLAN.',
          timeslots: [
            { start_ts: '2026-10-20T18:00:00Z', end_ts: '2026-10-20T23:00:00Z' }
          ]
        }
      ];

      for (const a of sampleAllocations) {
        await query(
          `INSERT INTO allocations (id, allocator_id, assignee_id, type, status, title, description, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           ON CONFLICT (id) DO NOTHING`,
          [a.id, a.allocator_id, a.assignee_id, a.type, a.status, a.title, a.description]
        );

        if (a.timeslots) {
          for (const ts of a.timeslots) {
            const slotId = `slot-${Math.random().toString(36).substr(2, 9)}`;
            await query(
              `INSERT INTO allocation_timeslots (id, allocation_id, start_ts, end_ts)
               VALUES ($1, $2, $3, $4)`,
              [slotId, a.id, ts.start_ts, ts.end_ts]
            );
          }
        }

        if (a.refusal_reason) {
          await query(
            `INSERT INTO allocation_refusals (allocation_id, reason, created_at)
             VALUES ($1, $2, CURRENT_TIMESTAMP)
             ON CONFLICT (allocation_id) DO UPDATE SET reason = EXCLUDED.reason`,
            [a.id, a.refusal_reason]
          );
        }

        if (a.alternatives) {
          for (const alt of a.alternatives) {
            const altId = `alt-${Math.random().toString(36).substr(2, 9)}`;
            await query(
              `INSERT INTO allocation_alternatives (id, allocation_id, start_ts, end_ts, selected)
               VALUES ($1, $2, $3, $4, FALSE)`,
              [altId, a.id, alt.start_ts, alt.end_ts]
            );
          }
        }

        // Seed notification for assignee
        const notifId = `notif-${Math.random().toString(36).substr(2, 9)}`;
        await query(
          `INSERT INTO notifications (id, user_id, allocation_id, title, message, is_read, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)`,
          [
            notifId,
            a.assignee_id,
            a.id,
            `Allocation Update: ${a.title}`,
            `Status: ${a.status}. Task: "${a.title}" (${a.type}).`,
            a.status === 'Completed'
          ]
        );
      }
    }
  } catch (err) {
    console.error('Error seeding allocations & notifications:', err.message);
  }

  console.log('--- New Modules Seed & Sync Completed Successfully ---');
}

module.exports = { seedNewModules };
