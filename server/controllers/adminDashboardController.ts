import type { Request, Response } from "express";
import * as adminDashboardModel from "../models/adminDashboardModel.ts";

// GET /api/v1/admin/dashboard: everything on the admin Dashboard.
export async function getAdminDashboard(_req: Request, res: Response) {
  // Promise.all runs the queries at the same time instead of one by one.
  const [
    overview,
    newestStudents,
    mostActive,
    popularSets,
    strugglingSets,
    mostMissed,
    cardsByAdmin,
    times,
  ] = await Promise.all([
    adminDashboardModel.getOverview(),
    adminDashboardModel.getNewestStudents(),
    adminDashboardModel.getMostActiveStudents(),
    adminDashboardModel.getPopularSets(),
    adminDashboardModel.getStrugglingSets(),
    adminDashboardModel.getMostMissedCards(),
    adminDashboardModel.getCardsByAdmin(),
    adminDashboardModel.getActivityTimes(),
  ]);

  const dashboard = {
    overview,
    ...times,
    newestStudents,
    mostActive,
    popularSets,
    strugglingSets,
    mostMissed,
    cardsByAdmin,
  };
  res.status(200).json({ status: "success", data: { data: dashboard } });
}
