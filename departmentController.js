import { Department } from '../models/Department.js';
import { Complaint } from '../models/Complaint.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { cleanString, createHttpError, isValidObjectId } from '../utils/validators.js';

export const getDepartments = asyncHandler(async (req, res) => {
  const onlyActive = req.query.active === 'true' || req.user.role !== 'admin';
  const filter = onlyActive ? { isActive: true } : {};

  const departments = await Department.find(filter).sort({ categoryName: 1 }).lean();

  const [complaintCounts, staffCounts] = await Promise.all([
    Complaint.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    User.aggregate([
      { $match: { role: 'staff', department: { $ne: null } } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]),
  ]);

  const complaintMap = new Map(complaintCounts.map((c) => [c._id, c.count]));
  const staffMap = new Map(staffCounts.map((s) => [String(s._id), s.count]));

  const enriched = departments.map((dept) => ({
    ...dept,
    complaintCount: complaintMap.get(dept.categoryName) || 0,
    staffCount: staffMap.get(String(dept._id)) || 0,
  }));

  res.json({ departments: enriched });
});

export const createDepartment = asyncHandler(async (req, res) => {
  const name = cleanString(req.body.name, 80);
  const code = cleanString(req.body.code, 16).toUpperCase();
  const categoryName = cleanString(req.body.categoryName, 50);
  const description = cleanString(req.body.description, 300);
  const headName = cleanString(req.body.headName, 80) || 'Unassigned';
  const contactEmail = cleanString(req.body.contactEmail, 120).toLowerCase();
  const slaHours = Number(req.body.slaHours) || 24;

  if (name.length < 3) {
    throw createHttpError(400, 'Department name must be at least 3 characters.');
  }
  if (code.length < 2) {
    throw createHttpError(400, 'Department code must be at least 2 characters.');
  }
  if (categoryName.length < 2) {
    throw createHttpError(400, 'Category name must be at least 2 characters.');
  }

  const department = await Department.create({
    name,
    code,
    categoryName,
    description,
    headName,
    contactEmail,
    slaHours: Math.max(1, Math.min(720, slaHours)),
  });

  res.status(201).json({
    message: `Category "${categoryName}" created successfully.`,
    department,
  });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid department identifier.');
  }

  const department = await Department.findById(id);
  if (!department) {
    throw createHttpError(404, 'Department not found.');
  }

  const previousCategory = department.categoryName;

  if (typeof req.body.name === 'string' && req.body.name.trim().length >= 3) {
    department.name = cleanString(req.body.name, 80);
  }
  if (typeof req.body.code === 'string' && req.body.code.trim().length >= 2) {
    department.code = cleanString(req.body.code, 16).toUpperCase();
  }
  if (typeof req.body.categoryName === 'string' && req.body.categoryName.trim().length >= 2) {
    department.categoryName = cleanString(req.body.categoryName, 50);
  }
  if (typeof req.body.description === 'string') {
    department.description = cleanString(req.body.description, 300);
  }
  if (typeof req.body.headName === 'string') {
    department.headName = cleanString(req.body.headName, 80);
  }
  if (typeof req.body.contactEmail === 'string') {
    department.contactEmail = cleanString(req.body.contactEmail, 120).toLowerCase();
  }
  if (req.body.slaHours !== undefined) {
    const parsed = Number(req.body.slaHours);
    if (!Number.isNaN(parsed)) {
      department.slaHours = Math.max(1, Math.min(720, parsed));
    }
  }
  if (typeof req.body.isActive === 'boolean') {
    department.isActive = req.body.isActive;
  }

  await department.save();

  if (previousCategory !== department.categoryName) {
    await Complaint.updateMany(
      { category: previousCategory },
      { $set: { category: department.categoryName } }
    );
  }

  res.json({
    message: 'Category and department updated successfully.',
    department,
  });
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid department identifier.');
  }

  const department = await Department.findById(id);
  if (!department) {
    throw createHttpError(404, 'Department not found.');
  }

  await department.deleteOne();
  res.json({ message: `Category "${department.categoryName}" removed.` });
});
