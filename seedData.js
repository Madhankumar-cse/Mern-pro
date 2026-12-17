import { Department } from '../models/Department.js';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Notification } from '../models/Notification.js';

function daysAgo(days, hoursOffset = 0) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(date.getHours() - hoursOffset);
  return date;
}

export async function seedDatabaseIfEmpty() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return;
  }

  console.log('[Seed] Initializing MongoDB with CampusCare campus departments, users, and complaints...');

  const departments = await Department.insertMany([
    {
      name: 'Campus Infrastructure & Civil Works',
      code: 'INFRA',
      categoryName: 'Infrastructure',
      description: 'Academic buildings, classrooms, seating, doors, walkways, and structural maintenance.',
      headName: 'Robert Chen',
      contactEmail: 'infra@campuscare.edu',
      slaHours: 48,
    },
    {
      name: 'Residential Life & Hostel Facilities',
      code: 'HOSTEL',
      categoryName: 'Hostel',
      description: 'Residence hall rooms, common lounges, laundry areas, locks, and dorm furnishings.',
      headName: 'Priya Nair',
      contactEmail: 'hostel@campuscare.edu',
      slaHours: 24,
    },
    {
      name: 'Electrical & Power Systems',
      code: 'ELEC',
      categoryName: 'Electricity',
      description: 'Lighting panels, power outlets, backup generators, HVAC electrical controls, and elevators.',
      headName: 'Marcus Vance',
      contactEmail: 'electrical@campuscare.edu',
      slaHours: 12,
    },
    {
      name: 'Water Supply & Plumbing Operations',
      code: 'WATER',
      categoryName: 'Water',
      description: 'Drinking water coolers, restroom plumbing, drainage lines, and overhead tank systems.',
      headName: 'Elena Rostova',
      contactEmail: 'water@campuscare.edu',
      slaHours: 16,
    },
    {
      name: 'Campus Network & IT Infrastructure',
      code: 'WIFI',
      categoryName: 'Wi-Fi',
      description: 'Campus wireless access points, eduroam authentication, ethernet ports, and lab connectivity.',
      headName: 'David Park',
      contactEmail: 'network@campuscare.edu',
      slaHours: 8,
    },
    {
      name: 'Sanitation & Environmental Services',
      code: 'CLEAN',
      categoryName: 'Cleanliness',
      description: 'Housekeeping, waste collection, cafeteria hygiene, and campus grounds upkeep.',
      headName: 'Sofia Alvarez',
      contactEmail: 'sanitation@campuscare.edu',
      slaHours: 12,
    },
    {
      name: 'General Campus Administration',
      code: 'OTHER',
      categoryName: 'Other',
      description: 'Campus accessibility, signage, parking, security lighting, and miscellaneous requests.',
      headName: 'Hannah Brooks',
      contactEmail: 'campus-ops@campuscare.edu',
      slaHours: 72,
    },
  ]);

  const deptByCategory = new Map(departments.map((d) => [d.categoryName, d]));

  const adminUser = await User.create({
    name: 'Dr. Claire Sterling',
    email: 'admin@campuscare.edu',
    password: 'Password@123',
    role: 'admin',
    departmentName: 'Office of Campus Operations',
    phone: '+1 (555) 201-4400',
    bio: 'Director of Smart Campus Operations overseeing SLA compliance and facilities dispatch.',
    lastLoginAt: daysAgo(0, 1),
  });

  const staffWifi = await User.create({
    name: 'David Park',
    email: 'staff@campuscare.edu',
    password: 'Password@123',
    role: 'staff',
    department: deptByCategory.get('Wi-Fi')._id,
    departmentName: 'Campus Network & IT Infrastructure',
    phone: '+1 (555) 201-4412',
    bio: 'Senior Network Engineer handling wireless access points and residence hall bandwidth.',
    lastLoginAt: daysAgo(0, 2),
  });

  const staffElec = await User.create({
    name: 'Marcus Vance',
    email: 'marcus.vance@campuscare.edu',
    password: 'Password@123',
    role: 'staff',
    department: deptByCategory.get('Electricity')._id,
    departmentName: 'Electrical & Power Systems',
    phone: '+1 (555) 201-4418',
    bio: 'Lead Electrical Technician for academic halls and laboratory lighting systems.',
    lastLoginAt: daysAgo(1, 3),
  });

  const staffWater = await User.create({
    name: 'Elena Rostova',
    email: 'elena.rostova@campuscare.edu',
    password: 'Password@123',
    role: 'staff',
    department: deptByCategory.get('Water')._id,
    departmentName: 'Water Supply & Plumbing Operations',
    phone: '+1 (555) 201-4425',
    bio: 'Facilities Plumbing Supervisor covering residence blocks and central filtration units.',
    lastLoginAt: daysAgo(0, 5),
  });

  const staffHostel = await User.create({
    name: 'Priya Nair',
    email: 'priya.nair@campuscare.edu',
    password: 'Password@123',
    role: 'staff',
    department: deptByCategory.get('Hostel')._id,
    departmentName: 'Residential Life & Hostel Facilities',
    phone: '+1 (555) 201-4431',
    bio: 'Hostel Facilities Coordinator for Maple, Oak, and Innovation residential blocks.',
    lastLoginAt: daysAgo(1, 1),
  });

  const studentAarav = await User.create({
    name: 'Aarav Mehta',
    email: 'student@campuscare.edu',
    password: 'Password@123',
    role: 'student',
    studentId: 'CS-2024-1084',
    departmentName: 'Computer Science & Engineering',
    hostelBlock: 'Oak Residence Hall',
    roomNumber: 'B-304',
    phone: '+1 (555) 340-8812',
    bio: 'Junior B.S. Computer Science student and library study group coordinator.',
    lastLoginAt: daysAgo(0, 1),
  });

  const studentMaya = await User.create({
    name: 'Maya Lin',
    email: 'maya.lin@campuscare.edu',
    password: 'Password@123',
    role: 'student',
    studentId: 'EE-2025-2142',
    departmentName: 'Electrical Engineering',
    hostelBlock: 'Maple Hall',
    roomNumber: 'A-210',
    phone: '+1 (555) 340-9234',
    bio: 'Sophomore Electrical Engineering undergraduate.',
    lastLoginAt: daysAgo(2, 4),
  });

  const studentLiam = await User.create({
    name: 'Liam O’Connor',
    email: 'liam.oconnor@campuscare.edu',
    password: 'Password@123',
    role: 'student',
    studentId: 'ME-2023-0871',
    departmentName: 'Mechanical Engineering',
    hostelBlock: 'Cedar Block',
    roomNumber: 'C-118',
    phone: '+1 (555) 340-7765',
    bio: 'Senior Robotics Lab assistant.',
    lastLoginAt: daysAgo(1, 8),
  });

  const complaintsPayload = [
    {
      ticketNumber: 'CC-2026-0014',
      title: 'Library 2nd Floor West Wing Wi-Fi AP Dropping Connections',
      description:
        'Ceiling wireless access point above study bay W-4 is flashing amber and disconnecting laptops every 10 minutes during peak evening exam prep.',
      category: 'Wi-Fi',
      location: 'Central Library, 2nd Floor West Study Bay',
      priority: 'High',
      status: 'In Progress',
      images: [
        {
          url: '/src/assets/images/complaint_wifi_library_1797490035964.jpg',
          filename: 'library-ap-amber.jpg',
          uploadedAt: daysAgo(1, 6),
        },
      ],
      resolutionNotes: 'Diagnosed PoE switch port fluctuation; replacing Cat6A uplink cable and re-provisioning firmware.',
      student: studentAarav._id,
      assignedTo: staffWifi._id,
      department: deptByCategory.get('Wi-Fi')._id,
      createdAt: daysAgo(1, 6),
      updatedAt: daysAgo(0, 3),
      timeline: [
        {
          status: 'Submitted',
          note: 'Complaint submitted with inspection photo.',
          actorName: studentAarav.name,
          actorRole: 'student',
          timestamp: daysAgo(1, 6),
        },
        {
          status: 'Under Review',
          note: 'Verified packet loss alert on Central Library controller.',
          actorName: adminUser.name,
          actorRole: 'admin',
          timestamp: daysAgo(1, 4),
        },
        {
          status: 'Assigned',
          note: 'Assigned to David Park (Campus Network & IT Infrastructure).',
          actorName: adminUser.name,
          actorRole: 'admin',
          timestamp: daysAgo(1, 3),
        },
        {
          status: 'In Progress',
          note: 'On-site inspection underway; testing spare Cisco AP unit.',
          actorName: staffWifi.name,
          actorRole: 'staff',
          timestamp: daysAgo(0, 3),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0013',
      title: 'Water Cooler Valve Leak Outside Oak Hall Floor 3',
      description:
        'The filtered bottle-filling station near Room B-304 has a steady drip from the lower manifold. Maintenance tray is filling rapidly and creating a slip hazard.',
      category: 'Water',
      location: 'Oak Residence Hall, 3rd Floor Corridor',
      priority: 'Critical',
      status: 'Assigned',
      images: [
        {
          url: '/src/assets/images/complaint_hostel_water_1797490036300.jpg',
          filename: 'oak-hall-water-station.jpg',
          uploadedAt: daysAgo(0, 9),
        },
      ],
      student: studentAarav._id,
      assignedTo: staffWater._id,
      department: deptByCategory.get('Water')._id,
      createdAt: daysAgo(0, 9),
      updatedAt: daysAgo(0, 4),
      timeline: [
        {
          status: 'Submitted',
          note: 'Reported urgent water leak with photo evidence.',
          actorName: studentAarav.name,
          actorRole: 'student',
          timestamp: daysAgo(0, 9),
        },
        {
          status: 'Assigned',
          note: 'Escalated to Critical priority and assigned to Elena Rostova.',
          actorName: adminUser.name,
          actorRole: 'admin',
          timestamp: daysAgo(0, 4),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0012',
      title: 'Flickering Overhead LED Strip in Engineering Auditorium 204',
      description:
        'Center row linear LED fixture flickers continuously during morning lectures, causing eye strain when projector lights are dimmed.',
      category: 'Electricity',
      location: 'Turing Engineering Hall, Lecture Room 204',
      priority: 'Medium',
      status: 'Resolved',
      images: [
        {
          url: '/src/assets/images/complaint_lab_lighting_1797490034637.jpg',
          filename: 'turing-204-led.jpg',
          uploadedAt: daysAgo(4, 2),
        },
      ],
      resolutionProof: [
        {
          url: '/src/assets/images/complaint_lab_lighting_1797490034637.jpg',
          filename: 'led-driver-replaced-verified.jpg',
          uploadedAt: daysAgo(2, 5),
        },
      ],
      resolutionNotes: 'Replaced faulty 48V LED ballast driver and verified stable dimming across all three lecture lighting zones.',
      student: studentMaya._id,
      assignedTo: staffElec._id,
      department: deptByCategory.get('Electricity')._id,
      resolvedAt: daysAgo(2, 5),
      createdAt: daysAgo(4, 2),
      updatedAt: daysAgo(2, 5),
      timeline: [
        {
          status: 'Submitted',
          note: 'Student reported flickering LED ceiling strip.',
          actorName: studentMaya.name,
          actorRole: 'student',
          timestamp: daysAgo(4, 2),
        },
        {
          status: 'Assigned',
          note: 'Dispatched to Electrical & Power Systems.',
          actorName: adminUser.name,
          actorRole: 'admin',
          timestamp: daysAgo(3, 18),
        },
        {
          status: 'In Progress',
          note: 'Ordered replacement driver and scheduled between classes.',
          actorName: staffElec.name,
          actorRole: 'staff',
          timestamp: daysAgo(3, 4),
        },
        {
          status: 'Resolved',
          note: 'Replaced LED driver and completed full lighting check.',
          actorName: staffElec.name,
          actorRole: 'staff',
          timestamp: daysAgo(2, 5),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0011',
      title: 'Broken Study Desk Hinge in Oak Hall Quiet Lounge',
      description:
        'Corner collaborative table near the north window has a loose bracket and tilts noticeably when leaning on it.',
      category: 'Hostel',
      location: 'Oak Residence Hall, 2nd Floor Quiet Lounge',
      priority: 'Low',
      status: 'Submitted',
      student: studentAarav._id,
      department: deptByCategory.get('Hostel')._id,
      createdAt: daysAgo(0, 3),
      updatedAt: daysAgo(0, 3),
      timeline: [
        {
          status: 'Submitted',
          note: 'Submitted via Student Portal.',
          actorName: studentAarav.name,
          actorRole: 'student',
          timestamp: daysAgo(0, 3),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0010',
      title: 'Overflowing Recycling Bins Outside Science Courtyard',
      description:
        'Three dual-stream waste bins near the outdoor cafe seating have been full since yesterday afternoon.',
      category: 'Cleanliness',
      location: 'Science Quad Courtyard, East Entrance',
      priority: 'Medium',
      status: 'Under Review',
      student: studentLiam._id,
      department: deptByCategory.get('Cleanliness')._id,
      createdAt: daysAgo(1, 14),
      updatedAt: daysAgo(1, 2),
      timeline: [
        {
          status: 'Submitted',
          note: 'Reported sanitation pickup backlog.',
          actorName: studentLiam.name,
          actorRole: 'student',
          timestamp: daysAgo(1, 14),
        },
        {
          status: 'Under Review',
          note: 'Checking afternoon sanitation shift schedule.',
          actorName: adminUser.name,
          actorRole: 'admin',
          timestamp: daysAgo(1, 2),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0009',
      title: 'Dormitory Keycard Reader Delay on Maple Hall Entrance',
      description:
        'Main RFID door reader requires 4-5 taps to unlock after 9 PM, causing queues at the entrance.',
      category: 'Hostel',
      location: 'Maple Residence Hall, South Entry',
      priority: 'High',
      status: 'In Progress',
      resolutionNotes: 'Cleaning RFID coil contacts and syncing controller clock with central access server.',
      student: studentMaya._id,
      assignedTo: staffHostel._id,
      department: deptByCategory.get('Hostel')._id,
      createdAt: daysAgo(3, 5),
      updatedAt: daysAgo(1, 1),
      timeline: [
        {
          status: 'Submitted',
          note: 'Reported intermittent RFID door latch.',
          actorName: studentMaya.name,
          actorRole: 'student',
          timestamp: daysAgo(3, 5),
        },
        {
          status: 'Assigned',
          note: 'Assigned to Priya Nair (Residential Life).',
          actorName: adminUser.name,
          actorRole: 'admin',
          timestamp: daysAgo(2, 16),
        },
        {
          status: 'In Progress',
          note: 'Technician inspecting reader module and strike plate.',
          actorName: staffHostel.name,
          actorRole: 'staff',
          timestamp: daysAgo(1, 1),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0008',
      title: 'Ethernet Wall Jacks Inactive in Robotics Lab Bench 6',
      description:
        'All four gigabit ethernet ports on Bench 6 show no link signal, blocking ROS telemetry testing.',
      category: 'Wi-Fi',
      location: 'Innovation Pavilion, Robotics Lab 112',
      priority: 'High',
      status: 'Assigned',
      student: studentLiam._id,
      assignedTo: staffWifi._id,
      department: deptByCategory.get('Wi-Fi')._id,
      createdAt: daysAgo(2, 10),
      updatedAt: daysAgo(1, 9),
      timeline: [
        {
          status: 'Submitted',
          note: 'Lab ethernet ports offline.',
          actorName: studentLiam.name,
          actorRole: 'student',
          timestamp: daysAgo(2, 10),
        },
        {
          status: 'Assigned',
          note: 'Assigned to David Park for patch panel trace.',
          actorName: adminUser.name,
          actorRole: 'admin',
          timestamp: daysAgo(1, 9),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0007',
      title: 'Cracked Concrete Step on North Walkway Ramp',
      description:
        'Corner step leading to the Student Union patio has chipped along the edge and needs patching.',
      category: 'Infrastructure',
      location: 'North Walkway, Student Union Patio',
      priority: 'High',
      status: 'Resolved',
      resolutionNotes: 'Patched step with high-strength masonry mortar and applied anti-slip edge strip.',
      student: studentAarav._id,
      assignedTo: staffHostel._id,
      department: deptByCategory.get('Infrastructure')._id,
      resolvedAt: daysAgo(8, 2),
      createdAt: daysAgo(12, 4),
      updatedAt: daysAgo(8, 2),
      timeline: [
        {
          status: 'Submitted',
          note: 'Reported masonry crack near patio stairs.',
          actorName: studentAarav.name,
          actorRole: 'student',
          timestamp: daysAgo(12, 4),
        },
        {
          status: 'Assigned',
          note: 'Dispatched civil works crew.',
          actorName: adminUser.name,
          actorRole: 'admin',
          timestamp: daysAgo(11, 2),
        },
        {
          status: 'Resolved',
          note: 'Concrete repair cured and safety barrier removed.',
          actorName: staffHostel.name,
          actorRole: 'staff',
          timestamp: daysAgo(8, 2),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0006',
      title: 'Request to Extend Gym Opening Hours to 2 AM',
      description:
        'Would like the fitness center to remain open overnight during regular mid-semester weeks.',
      category: 'Other',
      location: 'Campus Recreation Center',
      priority: 'Low',
      status: 'Rejected',
      resolutionNotes:
        'Operating hours are set by Student Athletics Policy (6 AM – 11 PM). Please submit policy proposals via the Student Senate portal.',
      student: studentLiam._id,
      department: deptByCategory.get('Other')._id,
      createdAt: daysAgo(18, 6),
      updatedAt: daysAgo(16, 4),
      timeline: [
        {
          status: 'Submitted',
          note: 'General facility policy request submitted.',
          actorName: studentLiam.name,
          actorRole: 'student',
          timestamp: daysAgo(18, 6),
        },
        {
          status: 'Rejected',
          note: 'Outside maintenance scope; redirected to Student Senate.',
          actorName: adminUser.name,
          actorRole: 'admin',
          timestamp: daysAgo(16, 4),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0005',
      title: 'Low Water Pressure in Cedar Block 1st Floor Showers',
      description:
        'Morning shower pressure drops significantly between 7 AM and 8:30 AM across the east wing.',
      category: 'Water',
      location: 'Cedar Block, 1st Floor East Wing',
      priority: 'High',
      status: 'Resolved',
      resolutionNotes: 'Cleared sediment screen on booster pump and recalibrated pressure valve to 55 PSI.',
      student: studentLiam._id,
      assignedTo: staffWater._id,
      department: deptByCategory.get('Water')._id,
      resolvedAt: daysAgo(24, 3),
      createdAt: daysAgo(27, 5),
      updatedAt: daysAgo(24, 3),
      timeline: [
        {
          status: 'Submitted',
          note: 'Reported low morning water pressure.',
          actorName: studentLiam.name,
          actorRole: 'student',
          timestamp: daysAgo(27, 5),
        },
        {
          status: 'Resolved',
          note: 'Booster pump filter cleaned and verified.',
          actorName: staffWater.name,
          actorRole: 'staff',
          timestamp: daysAgo(24, 3),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0004',
      title: 'Projector HDMI Wall Plate Loose in Seminar Room 108',
      description:
        'Wall HDMI coupler disconnects whenever a laptop cable moves slightly.',
      category: 'Infrastructure',
      location: 'Humanities Building, Room 108',
      priority: 'Medium',
      status: 'Resolved',
      resolutionNotes: 'Installed recessed locking HDMI keystone plate and tested with 4K output.',
      student: studentMaya._id,
      assignedTo: staffWifi._id,
      department: deptByCategory.get('Infrastructure')._id,
      resolvedAt: daysAgo(41, 2),
      createdAt: daysAgo(45, 7),
      updatedAt: daysAgo(41, 2),
      timeline: [
        {
          status: 'Submitted',
          note: 'Reported faulty AV wall plate.',
          actorName: studentMaya.name,
          actorRole: 'student',
          timestamp: daysAgo(45, 7),
        },
        {
          status: 'Resolved',
          note: 'Replaced keystone module and tested display output.',
          actorName: staffWifi.name,
          actorRole: 'staff',
          timestamp: daysAgo(41, 2),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0003',
      title: 'Power Outlets Tripping in Design Studio Row B',
      description:
        'Under-desk surge strip trips circuit breaker when more than four workstations are plugged in.',
      category: 'Electricity',
      location: 'Architecture Pavilion, Studio B',
      priority: 'High',
      status: 'Resolved',
      resolutionNotes: 'Rebalanced studio bench load across two dedicated 20A circuits and replaced worn breaker.',
      student: studentAarav._id,
      assignedTo: staffElec._id,
      department: deptByCategory.get('Electricity')._id,
      resolvedAt: daysAgo(68, 4),
      createdAt: daysAgo(72, 2),
      updatedAt: daysAgo(68, 4),
      timeline: [
        {
          status: 'Submitted',
          note: 'Reported recurring breaker trip.',
          actorName: studentAarav.name,
          actorRole: 'student',
          timestamp: daysAgo(72, 2),
        },
        {
          status: 'Resolved',
          note: 'Circuits balanced and load-tested.',
          actorName: staffElec.name,
          actorRole: 'staff',
          timestamp: daysAgo(68, 4),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0002',
      title: 'Cafeteria Mezzanine Restroom Exhaust Fan Noise',
      description:
        'Exhaust blower emits a loud metallic rattle whenever lights are turned on.',
      category: 'Cleanliness',
      location: 'Student Dining Commons, Mezzanine',
      priority: 'Medium',
      status: 'Resolved',
      resolutionNotes: 'Replaced worn fan bearing assembly and sanitized ventilation grille.',
      student: studentMaya._id,
      assignedTo: staffElec._id,
      department: deptByCategory.get('Cleanliness')._id,
      resolvedAt: daysAgo(95, 6),
      createdAt: daysAgo(100, 3),
      updatedAt: daysAgo(95, 6),
      timeline: [
        {
          status: 'Submitted',
          note: 'Reported exhaust fan bearing rattle.',
          actorName: studentMaya.name,
          actorRole: 'student',
          timestamp: daysAgo(100, 3),
        },
        {
          status: 'Resolved',
          note: 'Bearing assembly replaced and tested quietly.',
          actorName: staffElec.name,
          actorRole: 'staff',
          timestamp: daysAgo(95, 6),
        },
      ],
    },
    {
      ticketNumber: 'CC-2026-0001',
      title: 'Eduroam Roaming Drop Between Engineering and Library Bridge',
      description:
        'Devices lose DHCP lease while walking across the skybridge between buildings.',
      category: 'Wi-Fi',
      location: 'Engineering–Library Skybridge',
      priority: 'Medium',
      status: 'Resolved',
      resolutionNotes: 'Enabled 802.11r fast BSS transition across bridge AP group and verified seamless handoff.',
      student: studentAarav._id,
      assignedTo: staffWifi._id,
      department: deptByCategory.get('Wi-Fi')._id,
      resolvedAt: daysAgo(125, 4),
      createdAt: daysAgo(130, 8),
      updatedAt: daysAgo(125, 4),
      timeline: [
        {
          status: 'Submitted',
          note: 'Reported Wi-Fi roaming drop on skybridge.',
          actorName: studentAarav.name,
          actorRole: 'student',
          timestamp: daysAgo(130, 8),
        },
        {
          status: 'Resolved',
          note: '802.11r fast roaming configured and verified.',
          actorName: staffWifi.name,
          actorRole: 'staff',
          timestamp: daysAgo(125, 4),
        },
      ],
    },
  ];

  const createdComplaints = await Complaint.insertMany(complaintsPayload);

  await Notification.insertMany([
    {
      recipient: studentAarav._id,
      title: 'Complaint In Progress',
      message: 'David Park started working on CC-2026-0014 (Library 2nd Floor West Wing Wi-Fi AP).',
      type: 'status',
      complaint: createdComplaints[0]._id,
      isRead: false,
      createdAt: daysAgo(0, 3),
    },
    {
      recipient: studentAarav._id,
      title: 'Escalated to Critical Priority',
      message: 'CC-2026-0013 (Water Cooler Valve Leak) was assigned to Elena Rostova for immediate repair.',
      type: 'assignment',
      complaint: createdComplaints[1]._id,
      isRead: false,
      createdAt: daysAgo(0, 4),
    },
    {
      recipient: studentAarav._id,
      title: 'Complaint Resolved',
      message: 'CC-2026-0007 (Cracked Concrete Step) has been marked Resolved with completion notes.',
      type: 'status',
      complaint: createdComplaints[7]._id,
      isRead: true,
      createdAt: daysAgo(8, 2),
    },
    {
      recipient: staffWifi._id,
      title: 'New High-Priority Assignment',
      message: 'You were assigned CC-2026-0014: Library 2nd Floor West Wing Wi-Fi AP Dropping Connections.',
      type: 'assignment',
      complaint: createdComplaints[0]._id,
      isRead: false,
      createdAt: daysAgo(1, 3),
    },
    {
      recipient: staffWifi._id,
      title: 'New Task Assigned',
      message: 'You were assigned CC-2026-0008: Ethernet Wall Jacks Inactive in Robotics Lab Bench 6.',
      type: 'assignment',
      complaint: createdComplaints[6]._id,
      isRead: false,
      createdAt: daysAgo(1, 9),
    },
    {
      recipient: adminUser._id,
      title: 'New Complaint Submitted',
      message: 'Aarav Mehta submitted CC-2026-0011: Broken Study Desk Hinge in Oak Hall Quiet Lounge.',
      type: 'complaint',
      complaint: createdComplaints[3]._id,
      isRead: false,
      createdAt: daysAgo(0, 3),
    },
    {
      recipient: adminUser._id,
      title: 'Critical Complaint Active',
      message: 'CC-2026-0013 (Water Cooler Valve Leak) is awaiting field arrival from Water Operations.',
      type: 'system',
      complaint: createdComplaints[1]._id,
      isRead: false,
      createdAt: daysAgo(0, 4),
    },
  ]);

  console.log(`[Seed] Seeded ${departments.length} departments, 8 users, ${createdComplaints.length} complaints.`);
}
