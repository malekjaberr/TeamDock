import { createBrowserRouter } from 'react-router-dom';
import { GuestOnly, RequireAuth } from './auth/RouteGuards';
import AppLayout from './layouts/AppLayout';
import AuthLayout from './layouts/AuthLayout';
import PublicLayout from './layouts/PublicLayout';
import CalendarPage from './pages/CalendarPage';
import ConfirmEmailPage from './pages/ConfirmEmailPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import InvitationsPage from './pages/InvitationsPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import MyTasksPage from './pages/MyTasksPage';
import NotFoundPage from './pages/NotFoundPage';
import NotificationsPage from './pages/NotificationsPage';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import RouteErrorPage from './pages/RouteErrorPage';
import SettingsPage from './pages/SettingsPage';
import WorkspaceDetailsPage from './pages/WorkspaceDetailsPage';
import WorkspacesPage from './pages/WorkspacesPage';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <AuthLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
          { path: '/forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
      // Links from emails: they work signed in or out.
      { path: '/reset-password', element: <ResetPasswordPage /> },
      { path: '/confirm-email', element: <ConfirmEmailPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: '/app',
        element: <AppLayout />,
        children: [
          { index: true, element: <WorkspacesPage /> },
          { path: 'workspaces/:workspaceId', element: <WorkspaceDetailsPage /> },
          { path: 'projects/:projectId', element: <ProjectDetailsPage /> },
          { path: 'tasks', element: <MyTasksPage /> },
          { path: 'calendar', element: <CalendarPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          { path: 'invitations', element: <InvitationsPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
