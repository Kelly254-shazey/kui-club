/* ============================================================
   Domain types — aligned to the KUI frontend blueprint.
   These are frontend contracts; the backend may extend them.
   ============================================================ */

export type Role =
  | 'student'
  | 'trusted_contributor'
  | 'group_leader'
  | 'moderator'
  | 'admin'
  | 'super_admin'

export type AccountStatus =
  | 'active'
  | 'unverified'
  | 'pending_approval'
  | 'suspended'
  | 'ineligible'

export type MembershipState = 'none' | 'payment_pending' | 'active' | 'expiring' | 'expired'

export interface User {
  id: string
  name: string
  email: string
  regNo: string
  department: string
  year: string
  roles: Role[]
  accountStatus: AccountStatus
  membership: MembershipState
  membershipStart?: string
  membershipEnd?: string
  skills: string[]
  bio: string
  joinedAt: string
  avatarTone?: string
  phone?: string
  notificationsRead?: boolean
}

export type Capability =
  | 'publish_resource'
  | 'review_resource'
  | 'manage_groups'
  | 'moderate'
  | 'admin'
  | 'premium_content'
  | 'edit_own_project'
  | 'comment'
  | 'rate'
  | 'upload_resource'

/* ---------------- Resources ---------------- */
export type ResourceType =
  | 'Lecture Notes'
  | 'Past Paper'
  | 'Tutorial'
  | 'Practical'
  | 'Journal'
  | 'Video'
  | 'Template'

export type ResourceStatus = 'published' | 'in_review' | 'rejected' | 'draft'

export interface Contributor {
  name: string
  trusted: boolean
  role?: string
}

export interface Resource {
  id: string
  title: string
  type: ResourceType
  course: string
  courseCode: string
  unit: string
  year: string
  description: string
  format: 'pdf' | 'docx' | 'pptx' | 'mp4' | 'link'
  size: string
  pages?: number
  downloads: number
  rating: number
  ratingCount: number
  contributor: Contributor
  uploadedAt: string
  status: ResourceStatus
  premium: boolean
  tags: string[]
  cover?: string
  bookmarks?: number
}

/* ---------------- Projects ---------------- */
export interface Comment {
  id: string
  author: string
  avatarTone: string
  body: string
  createdAt: string
}

export interface Project {
  id: string
  title: string
  tagline: string
  description: string
  owner: Contributor
  collaborators: { name: string; role: string }[]
  technologies: string[]
  category: string
  academicYear: string
  teamSize: number
  status: 'published' | 'draft' | 'in_review'
  rating: number
  ratingCount: number
  views: number
  cover: string
  gallery: string[]
  repoUrl?: string
  demoUrl?: string
  publishedAt: string
  comments: Comment[]
  userRating?: number
}

/* ---------------- Ideas ---------------- */
export type RequestStatus = 'pending' | 'accepted' | 'declined'

export interface CollaborationRequest {
  id: string
  requester: string
  avatarTone: string
  message: string
  status: RequestStatus
  createdAt: string
}

export interface Idea {
  id: string
  title: string
  problem: string
  solution: string
  skills: string[]
  technologies: string[]
  author: Contributor
  createdAt: string
  collaboratorsNeeded: number
  requests: CollaborationRequest[]
  status: 'open' | 'matched' | 'closed'
}

/* ---------------- Q&A ---------------- */
export interface AnswerComment {
  id: string
  author: string
  body: string
  createdAt: string
}

export interface Answer {
  id: string
  body: string
  author: Contributor
  answeredAt: string
  votes: number
  accepted: boolean
  comments: AnswerComment[]
}

export interface Question {
  id: string
  title: string
  body: string
  author: Contributor
  askedAt: string
  votes: number
  views: number
  tags: string[]
  course: string
  answered: boolean
  category: string
  answers: Answer[]
}

/* ---------------- Groups ---------------- */
export interface GroupMember {
  name: string
  role: string
  avatarTone: string
}

export interface Group {
  id: string
  name: string
  description: string
  leader: Contributor
  technologies: string[]
  capacity: number
  members: GroupMember[]
  meeting: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  cover: string
  status: 'recruiting' | 'full' | 'closed'
  upcoming: string
  tags: string[]
  joined?: boolean
  requestStatus?: RequestStatus
  createdAt: string
}

/* ---------------- Events ---------------- */
export type EventStatus = 'scheduled' | 'updated' | 'cancelled'

export interface ClubEvent {
  id: string
  title: string
  description: string
  type: string
  date: string
  startTime: string
  endTime: string
  venue: string
  mode: 'In person' | 'Online' | 'Hybrid'
  capacity: number
  registered: number
  status: EventStatus
  cover: string
  host: string
  tags: string[]
  registrationRequired: boolean
  registeredByMe?: boolean
}

/* ---------------- Discord recordings ---------------- */
export interface Recording {
  id: string
  title: string
  topic: string
  presenter: string
  date: string
  duration: string
  description: string
  thumbnail: string
  videoUrl: string
  platform: 'YouTube' | 'Google Drive' | 'Discord' | 'Vimeo'
  tags: string[]
  views: number
  resources: string[]
  published: boolean
}

/* ---------------- Notifications ---------------- */
export interface Notification {
  id: string
  type: 'event' | 'join' | 'collaboration' | 'payment' | 'system' | 'moderation'
  title: string
  message: string
  createdAt: string
  read: boolean
  href?: string
}

/* ---------------- Forums ---------------- */
export interface ThreadReply {
  id: string
  author: string
  avatarTone: string
  body: string
  createdAt: string
  quote?: string
}

export interface Thread {
  id: string
  title: string
  author: string
  avatarTone: string
  category: string
  createdAt: string
  replies: number
  views: number
  lastActivity: string
  pinned?: boolean
  locked?: boolean
  body: string
  posts: ThreadReply[]
  tags: string[]
}

/* ---------------- Membership ---------------- */
export interface Plan {
  id: string
  name: string
  price: number
  period: string
  description: string
  features: string[]
  recommended?: boolean
}

export interface PaymentRecord {
  id: string
  reference: string
  plan: string
  amount: number
  date: string
  status: 'completed' | 'pending' | 'failed' | 'refunded'
  method: string
}

/* ---------------- Admin ---------------- */
export interface AdminUser {
  id: string
  name: string
  email: string
  department: string
  year: string
  roles: Role[]
  status: AccountStatus
  membership: MembershipState
  joined: string
}

export interface ReportItem {
  id: string
  type: 'resource' | 'project' | 'question' | 'comment' | 'thread' | 'user'
  title: string
  reporter: string
  reason: string
  createdAt: string
  status: 'open' | 'under_review' | 'upheld' | 'restored' | 'appealed'
  severity: 'low' | 'medium' | 'high'
}

export interface AuditEntry {
  id: string
  actor: string
  action: string
  target: string
  detail: string
  createdAt: string
  ip: string
}

export interface Announcement {
  id: string
  title: string
  body: string
  date: string
  pinned: boolean
}
