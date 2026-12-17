import { Complaint, COMPLAINT_PRIORITIES, COMPLAINT_STATUSES } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  cleanString,
  createHttpError,
  escapeRegex,
  isValidObjectId,
} from '../utils/validators.js';

async function generateTicketNumber() {
  const year = new Date().getFullYear();
  const latest = await Complaint.findOne({ ticketNumber: new RegExp(`^CC-${year}-`) })
    .sort({ ticketNumber: -1 })
    .select('ticketNumber')
    .lean();

  let seq = 1;
  if (latest?.ticketNumber) {
    const parts = latest.ticketNumber.split('-');
    const parsed = Number.parseInt(parts[2], 10);
    if (!Number.isNaN(parsed)) {
      seq = parsed + 1;
    }
  }
  return `CC-${year}-${String(seq).padStart(4, '0')}`;
}

function buildComplaintScope(user) {
  if (user.role === 'student') {
    return { student: user._id };
  }
  if (user.role === 'staff') {
    return { assignedTo: user._id };
  }
  return {};
}

export const getComplaints = asyncHandler(async (req, res) => {
  const filter = buildComplaintScope(req.user);

  const search = cleanString(req.query.search, 100);
  const status = cleanString(req.query.status, 40);
  const category = cleanString(req.query.category, 60);
  const priority = cleanString(req.query.priority, 20);
  const assignedTo = cleanString(req.query.assignedTo, 40);

  if (status && status !== 'All' && COMPLAINT_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (category && category !== 'All') {
    filter.category = category;
  }
  if (priority && priority !== 'All' && COMPLAINT_PRIORITIES.includes(priority)) {
    filter.priority = priority;
  }
  if (req.user.role === 'admin' && assignedTo) {
    if (assignedTo === 'unassigned') {
      filter.assignedTo = null;
    } else if (isValidObjectId(assignedTo)) {
      filter.assignedTo = assignedTo;
    }
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { ticketNumber: regex },
      { location: regex },
      { category: regex },
    ];
  }

  const sortParam = cleanString(req.query.sort, 30);
  let sortObj = { createdAt: -1 };
  if (sortParam === 'oldest') sortObj = { createdAt: 1 };
  if (sortParam === 'updated') sortObj = { updatedAt: -1 };
  if (sortParam === 'priority') sortObj = { priority: 1, createdAt: -1 };

  const complaints = await Complaint.find(filter)
    .populate('student', 'name email studentId hostelBlock roomNumber departmentName')
    .populate('assignedTo', 'name email departmentName phone')
    .populate('department', 'name code categoryName slaHours')
    .sort(sortObj)
    .lean();

  res.json({
    complaints,
    total: complaints.length,
  });
});

export const getComplaintById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid complaint identifier.');
  }

  const complaint = await Complaint.findById(id)
    .populate('student', 'name email studentId hostelBlock roomNumber departmentName phone')
    .populate('assignedTo', 'name email departmentName phone')
    .populate('department', 'name code categoryName slaHours headName');

  if (!complaint) {
    throw createHttpError(404, 'Complaint not found.');
  }

  const isOwner = complaint.student?._id?.toString() === req.user._id.toString();
  const isAssignee = complaint.assignedTo?._id?.toString() === req.user._id.toString();

  if (req.user.role === 'student' && !isOwner) {
    throw createHttpError(403, 'You can only view complaints that you submitted.');
  }
  if (req.user.role === 'staff' && !isAssignee) {
    throw createHttpError(403, 'You can only view complaints assigned to you.');
  }

  res.json({ complaint });
});

export const createComplaint = asyncHandler(async (req, res) => {
  const title = cleanString(req.body.title, 140);
  const description = cleanString(req.body.description, 2000);
  const category = cleanString(req.body.category, 60);
  const location = cleanString(req.body.location, 140);
  const priorityInput = cleanString(req.body.priority, 20) || 'Medium';

  if (title.length < 5) {
    throw createHttpError(400, 'Complaint title must be at least 5 characters.');
  }
  if (description.length < 12) {
    throw createHttpError(400, 'Please provide a detailed description (at least 12 characters).');
  }
  if (!category) {
    throw createHttpError(400, 'Please select a complaint category.');
  }
  if (location.length < 3) {
    throw createHttpError(400, 'Please specify the campus location (building, hall, or room).');
  }

  const priority = COMPLAINT_PRIORITIES.includes(priorityInput) ? priorityInput : 'Medium';
  const department = await Department.findOne({ categoryName: category });

  const uploadedImages = Array.isArray(req.files)
    ? req.files.map((file) => ({
        url: `/uploads/${file.filename}`,
        filename: file.originalname,
        uploadedAt: new Date(),
      }))
    : [];

  const ticketNumber = await generateTicketNumber();

  const complaint = await Complaint.create({
    ticketNumber,
    title,
    description,
    category,
    location,
    priority,
    status: 'Submitted',
    images: uploadedImages,
    student: req.user._id,
    department: department?._id || null,
    timeline: [
      {
        status: 'Submitted',
        note: uploadedImages.length
          ? `Complaint submitted with ${uploadedImages.length} photo attachment${uploadedImages.length > 1 ? 's' : ''}.`
          : 'Complaint submitted via Student Portal.',
        actorName: req.user.name,
        actorRole: req.user.role,
        timestamp: new Date(),
      },
    ],
  });

  // Notify admins of the new submission
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
  if (admins.length > 0) {
    await Notification.insertMany(
      admins.map((admin) => ({
        recipient: admin._id,
        title: `New ${priority} Complaint`,
        message: `${req.user.name} submitted ${ticketNumber}: ${title}`,
        type: 'complaint',
        complaint: complaint._id,
      }))
    );
  }

  const populated = await Complaint.findById(complaint._id)
    .populate('student', 'name email studentId hostelBlock roomNumber departmentName')
    .populate('assignedTo', 'name email departmentName phone')
    .populate('department', 'name code categoryName slaHours');

  res.status(201).json({
    message: `Complaint ${ticketNumber} submitted successfully.`,
    complaint: populated,
  });
});

export const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid complaint identifier.');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw createHttpError(404, 'Complaint not found.');
  }

  if (
    req.user.role === 'staff' &&
    complaint.assignedTo?.toString() !== req.user._id.toString()
  ) {
    throw createHttpError(403, 'You can only update complaints assigned to you.');
  }

  const nextStatus = cleanString(req.body.status, 40);
  const resolutionNotes = cleanString(req.body.resolutionNotes, 1500);

  if (!COMPLAINT_STATUSES.includes(nextStatus)) {
    throw createHttpError(400, 'Invalid complaint status selected.');
  }

  const proofImages = Array.isArray(req.files)
    ? req.files.map((file) => ({
        url: `/uploads/${file.filename}`,
        filename: file.originalname,
        uploadedAt: new Date(),
      }))
    : [];

  complaint.status = nextStatus;
  if (resolutionNotes) {
    complaint.resolutionNotes = resolutionNotes;
  }
  if (proofImages.length > 0) {
    complaint.resolutionProof.push(...proofImages);
  }
  if (nextStatus === 'Resolved') {
    complaint.resolvedAt = new Date();
  }

  complaint.timeline.push({
    status: nextStatus,
    note:
      resolutionNotes ||
      (proofImages.length
        ? `Status updated to ${nextStatus} with ${proofImages.length} resolution proof image(s).`
        : `Status updated to ${nextStatus}.`),
    actorName: req.user.name,
    actorRole: req.user.role,
    timestamp: new Date(),
  });

  await complaint.save();

  // Notify student
  await Notification.create({
    recipient: complaint.student,
    title: `Complaint ${nextStatus}`,
    message: `${complaint.ticketNumber} (${complaint.title}) is now marked as ${nextStatus}.`,
    type: 'status',
    complaint: complaint._id,
  });

  const populated = await Complaint.findById(complaint._id)
    .populate('student', 'name email studentId hostelBlock roomNumber departmentName phone')
    .populate('assignedTo', 'name email departmentName phone')
    .populate('department', 'name code categoryName slaHours headName');

  res.json({
    message: `Complaint status updated to ${nextStatus}.`,
    complaint: populated,
  });
});

export const assignComplaint = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid complaint identifier.');
  }

  const staffId = cleanString(req.body.staffId, 40);
  if (!isValidObjectId(staffId)) {
    throw createHttpError(400, 'Please select a valid staff member.');
  }

  const [complaint, staffMember] = await Promise.all([
    Complaint.findById(id),
    User.findOne({ _id: staffId, role: 'staff', isActive: true }),
  ]);

  if (!complaint) {
    throw createHttpError(404, 'Complaint not found.');
  }
  if (!staffMember) {
    throw createHttpError(404, 'Selected staff member was not found or is inactive.');
  }

  complaint.assignedTo = staffMember._id;
  if (complaint.status === 'Submitted' || complaint.status === 'Under Review') {
    complaint.status = 'Assigned';
  }

  const note = cleanString(req.body.note, 300);
  complaint.timeline.push({
    status: complaint.status,
    note: note || `Assigned to ${staffMember.name} (${staffMember.departmentName || 'Department Staff'}).`,
    actorName: req.user.name,
    actorRole: req.user.role,
    timestamp: new Date(),
  });

  await complaint.save();

  await Notification.insertMany([
    {
      recipient: staffMember._id,
      title: 'New Complaint Assigned',
      message: `You were assigned ${complaint.ticketNumber}: ${complaint.title}`,
      type: 'assignment',
      complaint: complaint._id,
    },
    {
      recipient: complaint.student,
      title: 'Staff Assigned to Complaint',
      message: `${staffMember.name} has been assigned to resolve ${complaint.ticketNumber}.`,
      type: 'assignment',
      complaint: complaint._id,
    },
  ]);

  const populated = await Complaint.findById(complaint._id)
    .populate('student', 'name email studentId hostelBlock roomNumber departmentName phone')
    .populate('assignedTo', 'name email departmentName phone')
    .populate('department', 'name code categoryName slaHours headName');

  res.json({
    message: `Assigned ${complaint.ticketNumber} to ${staffMember.name}.`,
    complaint: populated,
  });
});

export const updateComplaintPriority = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid complaint identifier.');
  }

  const priority = cleanString(req.body.priority, 20);
  if (!COMPLAINT_PRIORITIES.includes(priority)) {
    throw createHttpError(400, 'Invalid priority level.');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw createHttpError(404, 'Complaint not found.');
  }

  const previousPriority = complaint.priority;
  complaint.priority = priority;
  complaint.timeline.push({
    status: complaint.status,
    note: `Priority changed from ${previousPriority} to ${priority}.`,
    actorName: req.user.name,
    actorRole: req.user.role,
    timestamp: new Date(),
  });

  await complaint.save();

  const populated = await Complaint.findById(complaint._id)
    .populate('student', 'name email studentId hostelBlock roomNumber departmentName phone')
    .populate('assignedTo', 'name email departmentName phone')
    .populate('department', 'name code categoryName slaHours headName');

  res.json({
    message: `Priority updated to ${priority}.`,
    complaint: populated,
  });
});

export const deleteComplaint = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid complaint identifier.');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw createHttpError(404, 'Complaint not found.');
  }

  if (req.user.role === 'student') {
    if (complaint.student.toString() !== req.user._id.toString()) {
      throw createHttpError(403, 'You can only delete your own complaints.');
    }
    if (complaint.status !== 'Submitted') {
      throw createHttpError(400, 'Only complaints in Submitted status can be withdrawn.');
    }
  }

  await Notification.deleteMany({ complaint: complaint._id });
  await complaint.deleteOne();

  res.json({ message: `Complaint ${complaint.ticketNumber} deleted.` });
});
