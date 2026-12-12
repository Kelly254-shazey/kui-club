import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { AppLayout } from '@/components/layout/AppLayout'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { SystemLayout } from '@/components/layout/SystemLayout'
import { RouteFallback } from './RouteFallback'
import { Directory, DirectoryDetail } from '@/features/live/Directory'
import Account from '@/features/live/Account'
import Notifications from '@/features/live/Notifications'
import Settings from '@/features/live/Settings'
import { ForumList, ForumDetail } from '@/features/live/Forums'
import { Profile, Membership, AdminDashboard, Dashboard } from '@/features/live/LivePages'
import {
  DiscordUnavailable,
  RecordingsUnavailable,
  SearchUnavailable,
  AdminPaymentsUnavailable,
  AdminAuditUnavailable,
  PendingApproval,
} from '@/features/live/Unsupported'
import { RequireAdmin, RequireAuth, RequireLeader, RequireModerator, GuestOnly } from './guards'

/* ---------------- Pages (lazy, route-level code splitting) ---------------- */
const Landing = lazy(() => import('@/features/home/Landing'))
const SignIn = lazy(() => import('@/features/auth/SignIn'))
const NotFound = lazy(() => import('@/features/errors/NotFound'))
const Forbidden = lazy(() => import('@/features/errors/Forbidden'))
const OfflinePage = lazy(() => import('@/features/errors/OfflinePage'))
const ResourceUpload = lazy(() => import('@/features/live/ResourceUpload'))
const ProjectForm = lazy(() => import('@/features/live/ProjectForm'))
const GroupManage = lazy(() => import('@/features/live/GroupManage'))
const Moderation = lazy(() => import('@/features/live/Moderation'))
const MyReports = lazy(() => import('@/features/live/MyReports'))
const AdminUsers = lazy(() => import('@/features/live/AdminUsers'))
const AdminEvents = lazy(() => import('@/features/live/AdminEvents'))
const AdminSettings = lazy(() => import('@/features/live/AdminSettings'))

function page(node: ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{node}</Suspense>
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

export function AppRouter() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* ---------------- Public ---------------- */}
        <Route element={<PublicLayout />}>
          <Route index element={page(<Landing />)} />
          <Route path="resources" element={page(<Directory kind="resources" />)} />
          <Route path="resources/:id" element={page(<DirectoryDetail kind="resources" />)} />
          <Route path="projects" element={page(<Directory kind="projects" />)} />
          <Route path="projects/:id" element={page(<DirectoryDetail kind="projects" />)} />
          <Route path="groups" element={page(<Directory kind="groups" />)} />
          <Route path="groups/:id" element={page(<DirectoryDetail kind="groups" />)} />
          <Route path="events" element={page(<Directory kind="events" />)} />
          <Route path="events/:id" element={page(<DirectoryDetail kind="events" />)} />
          <Route path="ideas" element={page(<Directory kind="ideas" />)} />
          <Route path="ideas/:id" element={page(<DirectoryDetail kind="ideas" />)} />
          <Route path="forums" element={page(<ForumList />)} />
          <Route path="forums/:id" element={page(<ForumDetail />)} />
          <Route path="discord" element={page(<DiscordUnavailable />)} />
          <Route path="discord/recordings" element={page(<RecordingsUnavailable />)} />
          <Route path="search" element={page(<SearchUnavailable />)} />
        </Route>

        {/* ---------------- Auth ---------------- */}
        <Route element={<GuestOnly><AuthLayout /></GuestOnly>}>
          <Route path="signin" element={page(<SignIn />)} />
          <Route path="signup" element={page(<Account key="register" mode="register" />)} />
          <Route path="verify-email" element={page(<Account key="verify" mode="verify" />)} />
          <Route path="resend-verification" element={page(<Account key="resend" mode="resend" />)} />
          <Route path="forgot-password" element={page(<Account key="forgot" mode="forgot" />)} />
          <Route path="reset-password" element={page(<Account key="reset" mode="reset" />)} />
          <Route path="pending-approval" element={page(<PendingApproval />)} />
        </Route>

        {/* ---------------- Student app ---------------- */}
        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path="dashboard" element={page(<Dashboard />)} />
          <Route path="resources/upload" element={page(<ResourceUpload />)} />
          <Route path="projects/new" element={page(<ProjectForm />)} />
          <Route path="projects/:id/edit" element={page(<ProjectForm />)} />
          <Route path="notifications" element={page(<Notifications />)} />
          <Route path="membership" element={page(<Membership />)} />
          <Route path="profile" element={page(<Profile />)} />
          <Route path="settings" element={page(<Settings />)} />
          <Route
            path="moderation"
            element={<RequireModerator>{page(<Moderation variant="queue" />)}</RequireModerator>}
          />
          <Route path="my/reports" element={page(<MyReports />)} />
          <Route
            path="groups/:id/manage"
            element={<RequireLeader>{page(<GroupManage />)}</RequireLeader>}
          />
        </Route>

        {/* ---------------- Admin ---------------- */}
        <Route element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route path="admin" element={page(<AdminDashboard />)} />
          <Route path="admin/users" element={page(<AdminUsers />)} />
          <Route path="admin/payments" element={page(<AdminPaymentsUnavailable />)} />
          <Route path="admin/reports" element={page(<Moderation variant="admin" />)} />
          <Route path="admin/events" element={page(<AdminEvents />)} />
          <Route path="admin/audit" element={page(<AdminAuditUnavailable />)} />
          <Route path="admin/settings" element={page(<AdminSettings />)} />
        </Route>

        {/* ---------------- Blueprint path aliases ---------------- */}
        <Route path="sign-up" element={<Navigate to="/signup" replace />} />
        <Route path="sign-in" element={<Navigate to="/signin" replace />} />
        <Route path="library/upload" element={<Navigate to="/resources/upload" replace />} />
        <Route path="admin/roles" element={<Navigate to="/admin/users" replace />} />
        <Route path="moderation/queue" element={<Navigate to="/moderation" replace />} />
        <Route path="moderation/appeals" element={<Navigate to="/moderation?tab=appeals" replace />} />

        {/* ---------------- System ---------------- */}
        <Route element={<SystemLayout />}>
          <Route path="403" element={page(<Forbidden />)} />
          <Route path="offline" element={page(<OfflinePage />)} />
          <Route path="*" element={page(<NotFound />)} />
        </Route>
      </Routes>
    </>
  )
}
