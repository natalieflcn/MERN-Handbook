import type { Request, Response } from "express";

// GET /api/v1/health: shows that the server is running.
export function getHealth(_req: Request, res: Response) {
  res.status(200).json({
    status: "success",
    data: { data: { uptimeSeconds: Math.round(process.uptime()) } },
  });
}
