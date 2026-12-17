import { Complaint, COMPLAINT_STATUSES } from '../models/Complaint.js';
import { User } from '../models/User.js';
import { Department } from '../models/Department.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { cleanString } from '../utils/validators.js';

function getRoleMatch(user) {
  if (user.role === 'student') return { student: user._id };
  if (user.role === 'staff') return { assignedTo: user._id };
  return {};
}

function getLastSixMonths() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      label: d.toLocaleString('en-US', { month: 'short' }),
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
    });
  }
  return months;
}

export const getDashboardOverview = asyncHandler(async (req, res) => {
  const match = getRoleMatch(req.user);

  const [
    statusAggregation,
    categoryAggregation,
    priorityAggregation,
    monthlyAggregation,
    recentComplaints,
    totalStudents,
    totalStaff,
    totalDepartments,
    avgResolutionAgg,
  ] = await Promise.all([
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          submitted: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
        },
      },
    ]),
    Complaint.find(match)
      .populate('student', 'name email studentId hostelBlock')
      .populate('assignedTo', 'name email departmentName')
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
    req.user.role === 'admin' ? User.countDocuments({ role: 'student' }) : Promise.resolve(0),
    req.user.role === 'admin' ? User.countDocuments({ role: 'staff' }) : Promise.resolve(0),
    Department.countDocuments({ isActive: true }),
    Complaint.aggregate([
      { $match: { ...match, status: 'Resolved', resolvedAt: { $ne: null } } },
      {
        $project: {
          hours: {
            $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
          },
        },
      },
      { $group: { _id: null, avgHours: { $avg: '$hours' } } },
    ]),
  ]);

  const statusMap = Object.fromEntries(COMPLAINT_STATUSES.map((s) => [s, 0]));
  statusAggregation.forEach((item) => {
    statusMap[item._id] = item.count;
  });

  const totalComplaints = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
  const pendingComplaints =
    (statusMap['Submitted'] || 0) +
    (statusMap['Under Review'] || 0) +
    (statusMap['Assigned'] || 0);
  const inProgressComplaints = statusMap['In Progress'] || 0;
  const resolvedComplaints = statusMap['Resolved'] || 0;
  const rejectedComplaints = statusMap['Rejected'] || 0;
  const resolutionRate =
    totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : 0;

  const monthlyLookup = new Map(
    monthlyAggregation.map((m) => [
      `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
      { submitted: m.submitted, resolved: m.resolved },
    ])
  );

  const monthlyTrend = getLastSixMonths().map((m) => {
    const found = monthlyLookup.get(m.key);
    return {
      month: m.label,
      submitted: found?.submitted || 0,
      resolved: found?.resolved || 0,
    };
  });

  // Build recent activity timeline from latest complaint timeline entries
  const activityEvents = [];
  for (const c of recentComplaints) {
    const entries = Array.isArray(c.timeline) ? c.timeline : [];
    for (const entry of entries.slice(-2)) {
      activityEvents.push({
        id: `${c._id}-${entry._id || entry.timestamp}`,
        complaintId: c._id,
        ticketNumber: c.ticketNumber,
        complaintTitle: c.title,
        category: c.category,
        status: entry.status,
        note: entry.note,
        actorName: entry.actorName,
        actorRole: entry.actorRole,
        timestamp: entry.timestamp,
      });
    }
  }
  activityEvents.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  res.json({
    stats: {
      totalComplaints,
      pendingComplaints,
      inProgressComplaints,
      resolvedComplaints,
      rejectedComplaints,
      resolutionRate,
      avgResolutionHours: avgResolutionAgg[0]?.avgHours
        ? Math.round(avgResolutionAgg[0].avgHours)
        : 0,
      totalStudents,
      totalStaff,
      totalDepartments,
    },
    statusBreakdown: COMPLAINT_STATUSES.map((status) => ({
      status,
      count: statusMap[status] || 0,
    })),
    categoryBreakdown: categoryAggregation.map((item) => ({
      category: item._id,
      count: item.count,
    })),
    priorityBreakdown: ['Critical', 'High', 'Medium', 'Low'].map((priority) => ({
      priority,
      count: priorityAggregation.find((p) => p._id === priority)?.count || 0,
    })),
    monthlyTrend,
    recentComplaints,
    recentActivity: activityEvents.slice(0, 8),
  });
});

export const getReportData = asyncHandler(async (req, res) => {
  const category = cleanString(req.query.category, 60);
  const status = cleanString(req.query.status, 40);
  const dateFrom = cleanString(req.query.dateFrom, 30);
  const dateTo = cleanString(req.query.dateTo, 30);

  const filter = {};
  if (category && category !== 'All') filter.category = category;
  if (status && status !== 'All' && COMPLAINT_STATUSES.includes(status)) filter.status = status;

  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) {
      const from = new Date(dateFrom);
      if (!Number.isNaN(from.getTime())) filter.createdAt.$gte = from;
    }
    if (dateTo) {
      const to = new Date(dateTo);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = to;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  const complaints = await Complaint.find(filter)
    .populate('student', 'name email studentId')
    .populate('assignedTo', 'name email departmentName')
    .sort({ createdAt: -1 })
    .lean();

  const summary = {
    total: complaints.length,
    resolved: complaints.filter((c) => c.status === 'Resolved').length,
    inProgress: complaints.filter((c) => c.status === 'In Progress').length,
    pending: complaints.filter((c) =>
      ['Submitted', 'Under Review', 'Assigned'].includes(c.status)
    ).length,
    rejected: complaints.filter((c) => c.status === 'Rejected').length,
    generatedAt: new Date().toISOString(),
  };

  const categoryStatsMap = new Map();
  for (const c of complaints) {
    const entry = categoryStatsMap.get(c.category) || {
      category: c.category,
      total: 0,
      resolved: 0,
      pending: 0,
    };
    entry.total += 1;
    if (c.status === 'Resolved') entry.resolved += 1;
    else if (c.status !== 'Rejected') entry.pending += 1;
    categoryStatsMap.set(c.category, entry);
  }

  res.json({
    summary,
    categorySummary: Array.from(categoryStatsMap.values()).sort((a, b) => b.total - a.total),
    complaints,
  });
});
