import { Navigate, type RouteObject } from "react-router";
import Page from "./Page";
import NotFoundPage from "./NotFoundPage";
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
    element: (
      <Page title="Dashboard">
        <AdminDashboard />
      </Page>
    ),
  },
  // Content management, named "Subjects" in the nav. URLs name subjects
  // and sets by slug. "new" and "edit" are matched before :subjectSlug and
  // :setSlug (a fixed segment beats a param), and the content API never
  // gives anything those slugs.
  {
    path: "content",
    children: [
      {
        index: true,
        loader: subjectsLoader,
        element: (
          <Page title="Subjects">
            <SubjectsPage />
          </Page>
        ),
      },
      {
        path: "new",
        element: (
          <Page title="New Subject">
            <NewSubjectPage />
          </Page>
        ),
      },
      {
        path: ":subjectSlug",
        loader: subjectLoader,
        element: (
          <Page title="Subject">
            <SubjectPage />
          </Page>
        ),
      },
      {
        path: ":subjectSlug/edit",
        loader: subjectLoader,
        element: (
          <Page title="Edit Subject">
            <EditSubjectPage />
          </Page>
        ),
      },
      {
        path: ":subjectSlug/new",
        loader: subjectLoader,
        element: (
          <Page title="New Set">
            <NewSetPage />
          </Page>
        ),
      },
      {
        path: ":subjectSlug/:setSlug",
        loader: setLoader,
        element: (
          <Page title="Set">
            <SetPage />
          </Page>
        ),
      },
      {
        path: ":subjectSlug/:setSlug/edit",
        loader: setLoader,
        element: (
          <Page title="Edit Set">
            <EditSetPage />
          </Page>
        ),
      },
      {
        path: ":subjectSlug/:setSlug/cards/new",
        loader: setLoader,
        element: (
          <Page title="New Card">
            <NewCardPage />
          </Page>
        ),
      },
      {
        path: ":subjectSlug/:setSlug/cards/:cardId/edit",
        loader: cardLoader,
        element: (
          <Page title="Edit Card">
            <EditCardPage />
          </Page>
        ),
      },
    ],
  },
  {
    path: "users",
    children: [
      {
        index: true,
        loader: usersLoader,
        element: (
          <Page title="Users">
            <UsersPage />
          </Page>
        ),
      },
      {
        path: ":userId",
        loader: userLoader,
        element: (
          <Page title="User Profile">
            <UserProfilePage />
          </Page>
        ),
      },
    ],
  },
  {
    path: "account",
    element: (
      <Page title="Account Settings">
        <AccountSettings />
      </Page>
    ),
  },
  // 404 for unknown /admin/* URLs, rendered inside AdminLayout.
  {
    path: "*",
    element: <NotFoundPage />,
  },
];

export default AdminRoutes;
