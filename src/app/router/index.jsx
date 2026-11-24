import { createBrowserRouter } from 'react-router-dom';
import DefaultLayout from '../../layouts/DefaultLayout';
import AuthLayout from '../../layouts/AuthLayout';
import ProtectedRoute from '../../components/navigation/ProtectedRoute';
import Home from '../../pages/Home';
import About from '../../pages/About';
import NotFound from '../../pages/NotFound';
import QuestionListing from '../../features/questions/QuestionListing';
import QuestionDetails from '../../features/questions/QuestionDetails';
import AskQuestion from '../../features/questions/AskQuestion';
import GroupsListing from '../../features/groups/GroupsListing';
import GroupDetails from '../../features/groups/GroupDetails';
import GroupCreate from '../../features/groups/GroupCreate';
import EventListing from '../../features/events/EventListing';
import EventDetails from '../../features/events/EventDetails';
import EventForm from '../../features/events/EventForm';
import NotificationListing from '../../features/notifications/NotificationListing';
import MembershipListing from '../../features/membership/MembershipListing';
import MembershipStatus from '../../features/membership/MembershipStatus';
import PaymentInitiation from '../../features/membership/PaymentInitiation';
import Contact from '../../pages/Contact';
import AdminDashboard from '../../features/admin/AdminDashboard';
import AdminUsers from '../../features/admin/AdminUsers';
import AdminRoles from '../../features/admin/AdminRoles';
import AdminReports from '../../features/admin/AdminReports';
import AdminSettings from '../../features/admin/AdminSettings';
import Login from '../../pages/auth/Login';
import Register from '../../pages/auth/Register';
import VerifyEmail from '../../features/authentication/VerifyEmail';
import ForgotPassword from '../../features/authentication/ForgotPassword';
import ResetPassword from '../../features/authentication/ResetPassword';
import Dashboard from '../../features/dashboard/Dashboard';
import ProfileView from '../../features/profiles/ProfileView';
import ProfileEdit from '../../features/profiles/ProfileEdit';
import ResourceListing from '../../features/resources/ResourceListing';
import ResourceDetails from '../../features/resources/ResourceDetails';
import ResourceUpload from '../../features/resources/ResourceUpload';
import ProjectListing from '../../features/projects/ProjectListing';
import ProjectDetails from '../../features/projects/ProjectDetails';
import ProjectForm from '../../features/projects/ProjectForm';
import IdeaListing from '../../features/collaboration/IdeaListing';
import IdeaDetails from '../../features/collaboration/IdeaDetails';
import IdeaForm from '../../features/collaboration/IdeaForm';

const router = createBrowserRouter([
  {
    path: '/',
    Component: DefaultLayout,
    children: [
      { path: '', element: <Home /> },
      { path: 'about', element: <About /> },
      { path: 'projects', element: <ProjectListing /> },
      { path: 'projects/create', element: <ProtectedRoute><ProjectForm /></ProtectedRoute> },
      { path: 'projects/:id', element: <ProjectDetails /> },
      { path: 'projects/:id/edit', element: <ProtectedRoute><ProjectForm /></ProtectedRoute> },
      { path: 'ideas', element: <IdeaListing /> },
      { path: 'ideas/create', element: <ProtectedRoute><IdeaForm /></ProtectedRoute> },
      { path: 'ideas/:id', element: <IdeaDetails /> },
      { path: 'ideas/:id/edit', element: <ProtectedRoute><IdeaForm /></ProtectedRoute> },
      { path: 'resources', element: <ResourceListing /> },
      { path: 'resources/:id', element: <ResourceDetails /> },
      { path: 'resources/upload', element: <ProtectedRoute><ResourceUpload /></ProtectedRoute> },
      { path: 'questions', element: <QuestionListing /> },
      { path: 'questions/ask', element: <ProtectedRoute><AskQuestion /></ProtectedRoute> },
      { path: 'questions/:id', element: <QuestionDetails /> },
      { path: 'events', element: <EventListing /> },
      { path: 'events/create', element: <ProtectedRoute><EventForm /></ProtectedRoute> },
      { path: 'events/:id', element: <EventDetails /> },
      { path: 'events/:id/edit', element: <ProtectedRoute><EventForm /></ProtectedRoute> },
      { path: 'notifications', element: <ProtectedRoute><NotificationListing /></ProtectedRoute> },
      { path: 'admin', element: <ProtectedRoute roles={['administrator']}><AdminDashboard /></ProtectedRoute> },
      { path: 'admin/users', element: <ProtectedRoute roles={['administrator']}><AdminUsers /></ProtectedRoute> },
      { path: 'admin/roles', element: <ProtectedRoute roles={['administrator']}><AdminRoles /></ProtectedRoute> },
      { path: 'admin/reports', element: <ProtectedRoute roles={['administrator']}><AdminReports /></ProtectedRoute> },
      { path: 'admin/settings', element: <ProtectedRoute roles={['administrator']}><AdminSettings /></ProtectedRoute> },
      { path: 'groups', element: <GroupsListing /> },
      { path: 'groups/create', element: <ProtectedRoute><GroupCreate /></ProtectedRoute> },
      { path: 'groups/:id', element: <GroupDetails /> },
      { path: 'groups/:id/edit', element: <ProtectedRoute><GroupCreate /></ProtectedRoute> },
      { path: 'membership', element: <MembershipListing /> },
      { path: 'membership/status', element: <MembershipStatus /> },
      { path: 'membership/pay', element: <PaymentInitiation /> },
      { path: 'contact', element: <Contact /> },
      { path: 'dashboard', element: <ProtectedRoute><Dashboard /></ProtectedRoute> },
      { path: 'profile/:id', element: <ProfileView /> },
      { path: 'profile', element: <ProtectedRoute><ProfileView /></ProtectedRoute> },
      { path: 'profile/edit', element: <ProtectedRoute><ProfileEdit /></ProtectedRoute> },
      { path: 'resources/:id/edit', element: <ProtectedRoute><ResourceUpload /></ProtectedRoute> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/',
    Component: AuthLayout,
    children: [
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { path: 'verify-email', element: <VerifyEmail /> },
      { path: 'forgot-password', element: <ForgotPassword /> },
      { path: 'reset-password', element: <ResetPassword /> },
    ],
  },
]);

export default router;
