import { data } from "react-router";

// What a loader sends along with a 404, so RouteError can say what's missing
// and offer the most useful way back.
export interface NotFoundDetails {
  message: string;
  back: { to: string; label: string };
}

// Loaders `throw notFound({...})` when the URL names something that doesn't
// exist. React Router stops rendering that route and shows the nearest
// errorElement (RouteError) instead.
export function notFound(details: NotFoundDetails) {
  return data(details, { status: 404 });
}
