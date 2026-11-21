# KUI Club Platform - Frontend

Kibabii University Computing and Informatics Club (KUI Club) Platform frontend — a React 19 single-page application built with Vite, integrating with a Laravel REST API at `/api/v1/`.

## Overview

The KUI Club Platform is a web application that enables students, members, and administrators of the Kibabii University Computing & Informatics Club to collaborate, share resources, organize events, and manage club membership.

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19.3.1 | UI framework |
| Vite | 8.3.6 | Build tool & dev server |
| React Router DOM | 7.18.6 | Client-side routing |
| Axios | 1.21.1 | HTTP client |
| Lucide React | 1.76.0 | Icon library |
| Oxlint | 1.90.0 | Linting |

## Project Structure

```
src/
├── app/
│   ├── config/          # API config, app config, endpoint definitions
│   ├── providers/       # Auth context & provider
│   └── router/          # React Router configuration
├── components/
│   ├── common/          # Shared UI components (Loading, Badge, etc.)
│   ├── navigation/      # ProtectedRoute, Navbar, etc.
│   ├── cards/           # Card components
│   ├── forms/           # Form components
│   ├── modals/          # Modal components
│   └── tables/          # Table components
├── features/
│   ├── admin/           # Admin dashboard, users, roles, reports, settings
│   ├── authentication/  # Email verification, forgot/reset password
│   ├── collaboration/   # Project ideas & collaboration requests
│   ├── dashboard/       # User dashboard
│   ├── events/          # Event listing, details, RSVP
│   ├── groups/          # Interest groups (join/leave)
│   ├── membership/      # Membership plans, status, payments
│   ├── notifications/   # Notification listing & management
│   ├── profiles/        # User profile view & edit
│   ├── projects/        # Project listing & details
│   ├── questions/       # Q&A: questions, answers, accept answer
│   └── resources/       # Academic resources (upload, download, versions)
├── hooks/               # Custom React hooks (useAuth)
├── layouts/             # DefaultLayout, AuthLayout, AdminLayout
├── pages/               # Public page components
├── services/
│   ├── api/             # Axios instance with auth interceptor
│   └── authentication/  # Auth service (register, login, logout, etc.)
├── App.jsx              # App entry component
├── index.css            # Design system (brand colors, breakpoints)
└── main.jsx             # React entry point
```

## Brand & Design

- **Primary color:** `#123B78` (KUI blue)
- **Gold accent:** `#D6A52B`
- **Background:** `#F4F6FA`
- **Text:** `#202B3C`
- **Logo:** `public/kibabii-logo.jpg` (Kibabii University logo)
- **Responsive breakpoints:** Mobile, tablet, desktop

## User Roles

| Role | Description |
|------|-------------|
| Guest | Unauthenticated user, public pages only |
| Registered Student | Enrolled student, can join groups, RSVP to events |
| KUI Member | Active member, can upload resources, create events |
| Trusted Contributor | Can publish resources without review |
| Group Leader | Leads interest groups |
| Administrator | Full access to admin panel |

## Features

### Public Website
- Home page with club info, featured events, and announcements
- About page with club history and mission
- Contact page

### Authentication
- Register / Login
- Email verification
- Forgot password / Password reset
- Protected routes with role-based access control

### Dashboard
- Personalized welcome view
- Membership status
- Quick actions (upload resource, create project, ask question, etc.)
- Recent activities

### Profiles
- View own profile or other users' public profiles
- Edit profile (name, email, student ID, department, course, bio, avatar)
- Membership status display

### Academic Resources
- Browse resource library with search and category filtering
- Upload resources (PDF, DOC, DOCX, TXT, JPG, PNG up to 10MB)
- View resource details with version history
- Download published resources
- Edit/archive own resources (owner only)

### Projects
- Browse club projects
- Create/edit projects (authenticated users)
- View project details with comments and ratings

### Project Ideas & Collaboration
- Browse project ideas with search and technology filtering
- Create/edit project ideas
- View idea details with required skills and technologies
- Send collaboration requests
- Accept/reject collaboration requests (owner only)

### Q&A (Questions & Answers)
- Browse questions with search and category filtering
- Ask questions (authenticated users)
- View question details with answers
- Post answers
- Accept answers (question owner only)
- Edit/delete own answers

### Interest Groups
- Browse groups with search
- Join/leave groups
- View group details with member list
- Create groups (authenticated users)

### Events
- Browse events with upcoming/past and type filtering
- RSVP to events (authenticated users)
- View event details
- Create/edit events (member+ roles)
- Delete events (owner only)

### Notifications
- View notifications with all/unread/read filtering
- Mark individual notifications as read
- Mark all as read

### Membership
- View membership plans (Student Member, Premium Member, Corporate Partner)
- Subscribe to a plan
- View membership status and entitlements
- Payment initiation (M-Pesa, Card, Bank Transfer)

### Admin Panel (administrator role only)
- Admin dashboard with platform statistics
- User management with role assignment/revoke
- Roles & permissions management
- Content reports moderation (approve/reject)
- Platform settings and feature flags

## API Integration

The frontend communicates with a Laravel REST API at `/api/v1/`. The API base URL is configurable via `VITE_API_BASE_URL` environment variable (defaults to `http://localhost:8000`).

Key API modules:
- **Auth:** register, login, logout, verify-email, forgot-password, reset-password, me
- **Users:** profile, preferences, permissions, public profiles
- **Resources:** CRUD, categories, search, versions, download
- **Projects:** CRUD, comments, ratings
- **Ideas:** CRUD, collaboration requests, invitations
- **Questions:** CRUD, answers, accept answer
- **Groups:** CRUD, join, leave, members
- **Events:** CRUD, register, cancel registration
- **Membership:** plans, subscribe, status, payments, entitlements
- **Notifications:** list, mark read, preferences
- **Reports:** submit, list, review, moderate
- **Admin:** dashboard, users, roles, permissions, settings, feature flags

The Axios instance (`src/services/api/index.js`) includes:
- Automatic auth token injection from localStorage
- 401 response handling with automatic logout

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
cd kui-club-frontend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env  # or create .env manually
# Edit .env to set VITE_API_BASE_URL if needed
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Laravel API base URL |

### Development

```bash
# Start dev server
npm run dev

# The app will be available at http://localhost:5173
```

### Production Build

```bash
# Build for production
npm run build

# Output goes to dist/
```

### Preview Production Build

```bash
npm run preview
```

### Linting

```bash
# Run oxlint
npm run lint
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Vite development server |
| `npm run build` | Build for production |
| `npm run lint` | Run oxlint |
| `npm run preview` | Preview production build locally |

## Routes

### Public Routes
| Path | Component |
|------|-----------|
| `/` | Home |
| `/about` | About |
| `/contact` | Contact |
| `/login` | Login |
| `/register` | Register |
| `/verify-email` | Email Verification |
| `/forgot-password` | Forgot Password |
| `/reset-password` | Reset Password |

### Authenticated Routes
| Path | Component | Role Required |
|------|-----------|---------------|
| `/dashboard` | Dashboard | Any authenticated |
| `/profile` | ProfileView | Any authenticated |
| `/profile/:id` | ProfileView (public) | Any |
| `/profile/edit` | ProfileEdit | Any authenticated |
| `/resources` | ResourceListing | Any |
| `/resources/:id` | ResourceDetails | Any |
| `/resources/upload` | ResourceUpload | Student+ |
| `/resources/:id/edit` | ResourceUpload (edit) | Owner |
| `/projects` | ProjectListing | Any |
| `/projects/create` | ProjectForm | Student+ |
| `/projects/:id` | ProjectDetails | Any |
| `/ideas` | IdeaListing | Any |
| `/ideas/create` | IdeaForm | Student+ |
| `/ideas/:id` | IdeaDetails | Any |
| `/questions` | QuestionListing | Any |
| `/questions/ask` | AskQuestion | Student+ |
| `/questions/:id` | QuestionDetails | Any |
| `/groups` | GroupsListing | Any |
| `/groups/create` | GroupCreate | Student+ |
| `/groups/:id` | GroupDetails | Any |
| `/events` | EventListing | Any |
| `/events/create` | EventForm | Member+ |
| `/events/:id` | EventDetails | Any |
| `/notifications` | NotificationListing | Any authenticated |
| `/membership` | MembershipListing | Any |
| `/membership/status` | MembershipStatus | Any authenticated |
| `/membership/pay` | PaymentInitiation | Any authenticated |

### Admin Routes (administrator only)
| Path | Component |
|------|-----------|
| `/admin` | AdminDashboard |
| `/admin/users` | AdminUsers |
| `/admin/roles` | AdminRoles |
| `/admin/reports` | AdminReports |
| `/admin/settings` | AdminSettings |

## Development Phases

The platform was built in 16 phases:

1. Frontend Foundation
2. Public Website
3. Authentication
4. Dashboard
5. Profiles
6. Resources
7. Project Ideas & Collaboration
8. Questions & Answers
9. Groups
10. Events
11. Notifications
12. Membership
13. Admin
14. Testing
15. Production Optimization
16. Deployment Preparation

## License

MIT

---

**Kibabii University Computing & Informatics Club** — Learn. Build. Innovate.