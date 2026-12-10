import { Navigate, type RouteObject } from "react-router";
import NotFoundPage from "./NotFoundPage";
import { homePathFor } from "../features/auth/homePath";
import AccountSettings from "../features/account/page/AccountSettings";
import { adminDashboardLoader } from "../features/admin/dashboard/loader";
import AdminDashboard from "../features/admin/dashboard/page/AdminDashboard";
import {
  cardLoader,
  setLoader,
  subjectLoader,
  subjectsLoader,
} from "../features/admin/content/loaders";
import SubjectsPage from "../features/admin/content/pages/SubjectsPage";
import NewSubjectPage from "../features/admin/content/pages/NewSubjectPage";
import SubjectPage from "../features/admin/content/pages/SubjectPage";
import EditSubjectPage from "../features/admin/content/pages/EditSubjectPage";
import NewSetPage from "../features/admin/content/pages/NewSetPage";
import SetPage from "../features/admin/content/pages/SetPage";
import EditSetPage from "../features/admin/content/pages/EditSetPage";
import NewCardPage from "../features/admin/content/pages/NewCardPage";
import EditCardPage from "../features/admin/content/pages/EditCardPage";
import { userLoader, usersLoader } from "../features/admin/users/loaders";
import UsersPage from "../features/admin/users/pages/UsersPage";
import UserProfilePage from "../features/admin/users/pages/UserProfilePage";

// Children of "/admin". The admin role check wraps these in AppRouter.
const AdminRoutes: RouteObject[] = [
  { index: true, element: <Navigate to="dashboard" replace /> },
  {
    path: "dashboard",
    loader: adminDashboardLoader,
    element: <AdminDashboard />,
  },
  // Content management, named "Subjects" in the nav. URLs name subjects
  // and sets by slug. "new" and "edit" are matched before :subjectSlug and
  // :setSlug (a fixed segment beats a param), and the content API never
  // gives anything those slugs.
  {
    path: "content",
    children: [
      { index: true, loader: subjectsLoader, element: <SubjectsPage /> },
      { path: "new", element: <NewSubjectPage /> },
      { path: ":subjectSlug", loader: subjectLoader, element: <SubjectPage /> },
      {
        path: ":subjectSlug/edit",
        loader: subjectLoader,
        element: <EditSubjectPage />,
      },
      {
        path: ":subjectSlug/new",
        loader: subjectLoader,
        element: <NewSetPage />,
      },
      {
        path: ":subjectSlug/:setSlug",
        loader: setLoader,
        element: <SetPage />,
      },
      {
        path: ":subjectSlug/:setSlug/edit",
        loader: setLoader,
        element: <EditSetPage />,
      },
      {
        path: ":subjectSlug/:setSlug/cards/new",
        loader: setLoader,
        element: <NewCardPage />,
      },
      {
        path: ":subjectSlug/:setSlug/cards/:cardId/edit",
        loader: cardLoader,
        element: <EditCardPage />,
      },
    ],
  },
  {
    path: "users",
    children: [
      { index: true, loader: usersLoader, element: <UsersPage /> },
      { path: ":userId", loader: userLoader, element: <UserProfilePage /> },
    ],
  },
  { path: "account", element: <AccountSettings /> },
  // 404 for unknown /admin/* URLs, rendered inside AdminLayout.
  {
    path: "*",
    element: (
      <NotFoundPage
        back={{ to: homePathFor("admin"), label: "Back to Dashboard" }}
      />
    ),
  },
];

export default AdminRoutes;
