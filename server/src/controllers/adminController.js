import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../constants/campusConstants.js';
import { Complaint } from '../models/Complaint.js';
import { asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getAdminAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalComplaints,
    statusCounts,
    priorityCounts,
    categoryCounts,
    departmentCounts,
    monthlyTrendRaw,
    resolutionStatsRaw,
  ] = await Promise.all([
    Complaint.countDocuments(),
    Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Complaint.aggregate([
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
          open: {
            $sum: { $cond: [{ $ne: ['$status', 'Resolved'] }, 1, 0] },
          },
        },
      },
      { $sort: { total: -1 } },
    ]),
    Complaint.aggregate([
      {
        $group: {
          _id: '$assignedDepartment',
          total: { $sum: 1 },
          active: {
            $sum: { $cond: [{ $ne: ['$status', 'Resolved'] }, 1, 0] },
          },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
        },
      },
      { $sort: { total: -1 } },
    ]),
    Complaint.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$createdAt' },
          },
          reported: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Complaint.aggregate([
      { $match: { status: 'Resolved' } },
      {
        $project: {
          resolutionMs: {
            $max: [0, { $subtract: ['$updatedAt', '$createdAt'] }],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionMs: { $avg: '$resolutionMs' },
          resolvedCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const toMap = (rows) =>
    rows.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

  const byStatusMap = toMap(statusCounts);
  const byPriorityMap = toMap(priorityCounts);

  const resolvedCount = byStatusMap.Resolved || 0;
  const unresolvedCount = Math.max(0, totalComplaints - resolvedCount);
  const resolutionPercentage =
    totalComplaints > 0
      ? Math.round((resolvedCount / totalComplaints) * 1000) / 10
      : 0;

  const avgResolutionMs = resolutionStatsRaw[0]?.avgResolutionMs || 0;
  const averageResolutionHours =
    resolvedCount > 0 ? Math.round((avgResolutionMs / 3_600_000) * 10) / 10 : 0;

  const byCategory = categoryCounts.map((item) => ({
    category: item._id,
    total: item.total,
    open: item.open,
    resolved: item.resolved,
  }));

  const mostFrequentCategory = byCategory[0]?.category || 'N/A';

  const byStatus = COMPLAINT_STATUSES.map((status) => ({
    status,
    count: byStatusMap[status] || 0,
  }));

  const byPriority = COMPLAINT_PRIORITIES.map((priority) => ({
    priority,
    count: byPriorityMap[priority] || 0,
  }));

  const byDepartment = departmentCounts.map((item) => ({
    department: item._id || 'General Administration',
    total: item.total,
    active: item.active,
    resolved: item.resolved,
  }));

  const monthlyTrends = monthlyTrendRaw.map((item) => ({
    month: item._id,
    reported: item.reported,
    resolved: item.resolved,
  }));

  return sendSuccess(res, {
    analytics: {
      summary: {
        totalComplaints,
        pending: byStatusMap.Pending || 0,
        assigned: byStatusMap.Assigned || 0,
        inProgress: byStatusMap['In Progress'] || 0,
        resolved: resolvedCount,
        critical: byPriorityMap.Critical || 0,
        urgentOrHigh: (byPriorityMap.Critical || 0) + (byPriorityMap.High || 0),
      },
      performance: {
        averageResolutionHours,
        unresolvedCount,
        mostFrequentCategory,
        resolutionPercentage,
        departmentCount: byDepartment.length,
      },
      byStatus,
      byPriority,
      byCategory,
      byDepartment,
      monthlyTrends,
    },
  });
});
