import { User } from '../models/User.js';
import { Department } from '../models/Department.js';
import { Complaint } from '../models/Complaint.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  cleanString,
  createHttpError,
  escapeRegex,
  isValidEmail,
  isValidObjectId,
  validatePassword,
} from '../utils/validators.js';

export const getUsers = asyncHandler(async (req, res) => {
  const role = cleanString(req.query.role, 20);
  const search = cleanString(req.query.search, 100);
  const status = cleanString(req.query.status, 20);

  const filter = {};
  if (['student', 'staff', 'admin'].includes(role)) {
    filter.role = role;
  }
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { name: regex },
      { email: regex },
      { studentId: regex },
      { departmentName: regex },
      { hostelBlock: regex },
    ];
  }

  const users = await User.find(filter)
    .populate('department', 'name code categoryName')
    .sort({ createdAt: -1 })
    .lean();

  // Compute complaint counts via MongoDB aggregation
  const [studentCounts, staffCounts] = await Promise.all([
    Complaint.aggregate([{ $group: { _id: '$student', count: { $sum: 1 } } }]),
    Complaint.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          assigned: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const studentMap = new Map(studentCounts.map((c) => [String(c._id), c.count]));
  const staffMap = new Map(staffCounts.map((c) => [String(c._id), c]));

  const enriched = users.map((u) => {
    const idStr = String(u._id);
    const staffStats = staffMap.get(idStr);
    return {
      ...u,
      complaintsSubmitted: studentMap.get(idStr) || 0,
      complaintsAssigned: staffStats?.assigned || 0,
      complaintsResolved: staffStats?.resolved || 0,
    };
  });

  res.json({ users: enriched, total: enriched.length });
});

export const createUser = asyncHandler(async (req, res) => {
  const name = cleanString(req.body.name, 80);
  const email = cleanString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const roleInput = cleanString(req.body.role, 20) || 'staff';
  const role = ['student', 'staff', 'admin'].includes(roleInput) ? roleInput : 'staff';
  const departmentId = cleanString(req.body.departmentId, 40);
  const phone = cleanString(req.body.phone, 24);
  const studentId = cleanString(req.body.studentId, 32);
  const hostelBlock = cleanString(req.body.hostelBlock, 60);
  const roomNumber = cleanString(req.body.roomNumber, 24);

  if (name.length < 2) {
    throw createHttpError(400, 'Full name must be at least 2 characters.');
  }
  if (!isValidEmail(email)) {
    throw createHttpError(400, 'Please enter a valid email address.');
  }
  const passwordError = validatePassword(password);
  if (passwordError) {
    throw createHttpError(400, passwordError);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw createHttpError(409, 'A user with this email address already exists.');
  }

  let department = null;
  let departmentName = cleanString(req.body.departmentName, 80);
  if (departmentId && isValidObjectId(departmentId)) {
    department = await Department.findById(departmentId);
    if (department) {
      departmentName = department.name;
    }
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    department: department?._id || null,
    departmentName,
    phone,
    studentId,
    hostelBlock,
    roomNumber,
  });

  const populated = await User.findById(user._id).populate('department', 'name code categoryName');

  res.status(201).json({
    message: `${role === 'staff' ? 'Department Staff' : role === 'admin' ? 'Administrator' : 'Student'} account created.`,
    user: populated.toSafeObject(),
  });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid user identifier.');
  }

  const user = await User.findById(id);
  if (!user) {
    throw createHttpError(404, 'User not found.');
  }

  const name = cleanString(req.body.name, 80);
  if (name && name.length >= 2) user.name = name;
  if (typeof req.body.phone === 'string') user.phone = cleanString(req.body.phone, 24);
  if (typeof req.body.isActive === 'boolean') {
    if (user._id.toString() === req.user._id.toString() && !req.body.isActive) {
      throw createHttpError(400, 'You cannot deactivate your own active admin account.');
    }
    user.isActive = req.body.isActive;
  }

  if (typeof req.body.departmentId === 'string') {
    if (req.body.departmentId && isValidObjectId(req.body.departmentId)) {
      const dept = await Department.findById(req.body.departmentId);
      if (dept) {
        user.department = dept._id;
        user.departmentName = dept.name;
      }
    } else if (req.body.departmentId === '') {
      user.department = null;
    }
  }

  if (typeof req.body.departmentName === 'string' && !req.body.departmentId) {
    user.departmentName = cleanString(req.body.departmentName, 80);
  }
  if (typeof req.body.hostelBlock === 'string') {
    user.hostelBlock = cleanString(req.body.hostelBlock, 60);
  }
  if (typeof req.body.roomNumber === 'string') {
    user.roomNumber = cleanString(req.body.roomNumber, 24);
  }

  await user.save();
  const populated = await User.findById(user._id).populate('department', 'name code categoryName');

  res.json({
    message: 'User account updated successfully.',
    user: populated.toSafeObject(),
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid user identifier.');
  }

  if (id === req.user._id.toString()) {
    throw createHttpError(400, 'You cannot delete your own active account.');
  }

  const user = await User.findById(id);
  if (!user) {
    throw createHttpError(404, 'User not found.');
  }

  // Unassign any complaints previously assigned to deleted staff member
  if (user.role === 'staff') {
    await Complaint.updateMany({ assignedTo: user._id }, { $set: { assignedTo: null } });
  }

  await user.deleteOne();
  res.json({ message: `${user.name} has been removed.` });
});
