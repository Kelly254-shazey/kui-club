import { apiDelete, apiDownload, apiGet, apiPatch, apiPost, apiPut, apiUpload } from './client';

export type UserRole = 'Guest' | 'Student' | 'Trusted' | 'Leader' | 'Admin' | 'Super Admin';

export interface KuiUser {
  id: number | string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  membership_status?: 'active' | 'inactive' | 'pending' | 'expired';
  permissions?: string[];
}

export interface AuthResponse {
  access?: string;
  access_token?: string;
  user?: KuiUser;
  data?: { access_token?: string; token_type?: string; user?: Record<string, unknown> };
}

export interface ApiRecord {
  id: number | string;
  title?: string;
  name?: string;
  description?: string;
  category?: string;
  status?: string;
  author?: string;
  created_at?: string;
  tags?: string[];
  [key: string]: unknown;
}




export type CollectionResponse<T> = T[] | { results: T[]; count?: number; next?: string | null } | { data: T[] | { data: T[]; total?: number; next_page_url?: string | null } };

export function collectionItems<T>(response: CollectionResponse<T>): T[] {
  if (Array.isArray(response)) return response;
  if ('results' in response) return response.results;
  if (Array.isArray(response.data)) return response.data;
  return response.data.data;
}

export interface ResourceRecord extends ApiRecord {
  category?: string;
  course?: string;
  file_name?: string;
  file_size?: number;
  file_type?: string;
  external_url?: string;
  status?: string;
  owner_id?: number | string;
  attachment_id?: number | string;
}

export interface ProjectRecord extends ApiRecord {
  technologies?: string[];
  code_url?: string;
  demo_url?: string;
  screenshot_url?: string;
  user_rating?: number;
  average_rating?: number;
  rating_count?: number;
  owner_id?: number | string;
}

export interface ProjectComment extends ApiRecord {
  body?: string;
  author_name?: string;
}

export interface ProjectIdea extends ApiRecord {
  problem?: string;
  solution?: string;
  required_skills?: string[];
  invited_emails?: string[];
  owner_id?: number | string;
}

export interface CollaborationRequest extends ApiRecord {
  requester_name?: string;
  message?: string;
  status?: string;
}

function collectionUrl(path: string, search: string, page: number) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  params.set('page', String(page));
  return `${path}?${params.toString()}`;
}

export interface ApiCollection {
  list: string;
  create?: string;
  upload?: string;
  itemAction?: (id: number | string, action: string) => string;
}

export const authApi = {
  login: (registrationNo: string, password: string) =>
    apiPost<AuthResponse>('/auth/login', { registration_no: registrationNo, password }),
  register: (data: {
    registration_no: string;
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    password_confirmation: string;
    department_id: string;
  }) => apiPost<AuthResponse>('/auth/register', data),
  me: () => apiGet<{ data: { user: Record<string, unknown>; department: unknown } }>('/users/profile'),
  myAccess: () => apiGet<{ data: { roles: Array<{ role_name?: string; role_key?: string }>; permissions: Array<{ permission_key?: string }> } }>('/rbac/my-access'),
  logout: () => apiPost<void>('/auth/logout'),
  approvedDepartments: () => apiGet<{ data: Array<{ department_id: number | string; department_name: string }> }>('/departments'),
  requestPasswordReset: (email: string) => apiPost<void>('/auth/forgot-password', { email }),
  verifyEmail: (token: string) =>
    apiPost<void>('/auth/verify-email', { token }),
  resendEmailVerification: (email: string) =>
    apiPost<void>('/auth/resend-verification', { email }),
  confirmPasswordReset: (token: string, password: string, passwordConfirmation: string) =>
    apiPost<void>('/auth/reset-password', { token, password, password_confirmation: passwordConfirmation }),
};

export const collections = {
  resources: {
    list: '/resources/',
    create: '/resources/',
    upload: '/resources/',
    itemAction: (id, action) => `/resources/${id}/${action}/`,
  },
  projects: {
    list: '/projects/',
    create: '/projects/',
    itemAction: (id, action) => `/projects/${id}/${action}/`,
  },
  ideas: { list: '/ideas/', create: '/ideas/', itemAction: (id, action) => `/ideas/${id}/${action}/` },
  forums: { list: '/discussions/forum', create: '/discussions/threads', itemAction: (id, action) => `/discussions/threads/${id}/posts` },
  groups: { list: '/groups/', create: '/groups/', itemAction: (id, action) => `/groups/${id}/${action}/` },
  events: { list: '/events/', create: '/events/', itemAction: (id, action) => `/events/${id}/${action}/` },
  reports: { list: '/moderation/reports', create: '/moderation/content-reports' },
} satisfies Record<string, ApiCollection>;

export const membershipApi = {
  plans: () => apiGet<{ data: ApiRecord[] }>('/membership/plans'),
  checkout: (planId: string | number, phoneNumber: string, idempotencyKey: string) =>
    apiPost<{ data: { checkout_url: string } }>('/membership/checkout', { membership_plan_id: planId, phone_number: phoneNumber, idempotency_key: idempotencyKey }),
};

export const profileApi = {
  update: (data: Record<string, unknown>) => apiPatch<{ data: Record<string, unknown> }>('/users/profile', data),
};

export const adminApi = {
  dashboard: () => apiGet<ApiRecord>('/admin/dashboard'),
  settings: () => apiGet<{ data: ApiRecord[] }>('/admin/settings'),
  featureFlags: () => apiGet<{ data: ApiRecord[] }>('/admin/feature-flags'),
};

export const moderationApi = {
  reports: () => apiGet<CollectionResponse<ApiRecord>>('/moderation/reports'),
  act: (contentId: number, reportId: number, action: 'approve' | 'restrict' | 'remove' | 'restore' | 'reject' | 'hide' | 'unhide') =>
    apiPost<void>('/moderation/actions', { content_id: contentId, report_id: reportId, action }),
  appeal: (reportId: number, reason: string) => apiPost<void>('/moderation/appeals', { report_id: reportId, reason }),
};

export const communityApi = {
  forums: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(`/discussions/forum?search=${encodeURIComponent(search)}&page=${page}`),
    create: (data: { title: string; body: string; category: string }) =>
      apiPost<ApiRecord>('/discussions/threads', { thread_title: data.title, thread_description: data.body, thread_type: 'forum' }),
    replies: (id: number | string) =>
      apiGet<CollectionResponse<ApiRecord>>(`/discussions/threads/${id}/posts`),
    addReply: (id: number | string, body: string) =>
      apiPost<ApiRecord>(`/discussions/threads/${id}/posts`, { post_body: body }),
  },
  groups: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(collectionUrl('/groups/', search, page)),
    create: (data: { title: string; description: string; technologies: string[]; capacity: number }) =>
      apiPost<ApiRecord>('/groups/', { group_name: data.title, slug: data.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''), objective: data.description, description: data.description, team_size_limit: data.capacity, visibility: 'public' }),
    join: (id: number | string, message: string) =>
      apiPost<ApiRecord>(`/groups/${id}/join-requests`, { message }),
  },
  events: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(collectionUrl('/events/', search, page)),
    create: (data: Record<string, unknown>) => apiPost<ApiRecord>('/events/', data),
    publish: (id: number | string) => apiPatch<ApiRecord>(`/events/${id}/publish`, {}),
    update: (id: number | string, data: Record<string, unknown>) => apiPut<ApiRecord>(`/events/${id}`, data),
    register: (id: number | string) =>
      apiPost<ApiRecord>(`/events/${id}/register/`, {}),
    cancelRegistration: (id: number | string) =>
      apiPatch<ApiRecord>(`/events/${id}/cancel-registrations`, {}),
  },
  reports: {
    list: (search: string, page: number) => apiGet<CollectionResponse<ApiRecord>>(`/moderation/reports?search=${encodeURIComponent(search)}&page=${page}`),
    create: (data: { content_id: number; reason_code: string; details: string }) => apiPost<ApiRecord>('/moderation/content-reports', data),
    appeal: (reportId: number, reason: string) => apiPost<ApiRecord>('/moderation/appeals', { report_id: reportId, reason }),
  },
};

export const leaderApi = {
  joinRequests: (groupId: number | string) => apiGet<CollectionResponse<ApiRecord>>(`/groups/${groupId}/join-requests`),
  reviewJoinRequest: (requestId: string | number, decision: 'approve' | 'reject') =>
    apiPatch<void>(`/groups/join-requests/${requestId}/review`, { decision }),
};

export const recordApi = {
  list: (collection: ApiCollection) => apiGet<CollectionResponse<ApiRecord>>(collection.list),
  create: (collection: ApiCollection, body: unknown) => {
    if (!collection.create) throw new Error('Creating records is not available for this section.');
    return apiPost<ApiRecord>(collection.create, body);
  },
  upload: (collection: ApiCollection, form: FormData) => {
    if (!collection.upload) throw new Error('File uploads are not available for this section.');
    return apiUpload<ApiRecord>(collection.upload, form);
  },
  action: (collection: ApiCollection, id: number | string, action: string, body?: unknown) => {
    if (!collection.itemAction) throw new Error(`The ${action} action is not available for this section.`);
    return apiPost<ApiRecord>(collection.itemAction(id, action), body);
  },
  markAllRead: () => Promise.reject(new Error('Notifications are not available in the current API.')),
  markRead: (_id: number | string) => Promise.reject(new Error('Notifications are not available in the current API.')),
  delete: (path: string) => apiDelete(path),
};

export const domainAApi = {
  resources: {
    categories: () => apiGet<{ data: Array<{ category_id: number; category_name: string; category_key: string }> }>('/resources/categories'),
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ResourceRecord>>(collectionUrl('/resources/', search, page)),
    create: (data: Record<string, unknown>) => apiPost<ResourceRecord>('/resources/', data),
    upload: (data: FormData) => apiUpload<ResourceRecord>('/resources/', data),
    download: async (id: number | string) => {
      const details = await apiGet<{ data: { versions: Array<{ attachment: { attachment_id: number } | null }> } }>(`/resources/${id}`);
      const attachmentId = details.data.versions.find((version) => version.attachment)?.attachment?.attachment_id;
      if (!attachmentId) throw new Error('No available clean attachment was returned for this resource.');
      return apiDownload(`/resources/${id}/download/${attachmentId}`);
    },
    report: (id: number | string, reasonCode: string, details: string) =>
      apiPost<void>('/moderation/content-reports', { content_id: id, reason_code: reasonCode, details }),
  },
  projects: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ProjectRecord>>(collectionUrl('/projects/', search, page)),
    create: (data: {
      project_title: string;
      short_description: string;
      full_description: string;
      technologies: string[];
      code_url: string;
      demo_url: string;
    }, screenshot?: File) => {
      void screenshot;
      return apiPost<ProjectRecord>('/projects/', data);
    },
    update: (id: number | string, data: {
      title: string;
      description: string;
      technologies: string[];
      code_url: string;
      demo_url: string;
    }) => apiPut<ProjectRecord>(`/projects/${id}`, { project_title: data.title, short_description: data.description, technologies: data.technologies, source_code_url: data.code_url, demonstration_url: data.demo_url }),
    rate: (id: number | string, value: number) =>
      apiPost<ProjectRecord>(`/projects/${id}/ratings`, { score: value }),
    comments: (id: number | string) =>
      apiGet<CollectionResponse<ProjectComment>>(`/projects/${id}/comments/`),
    addComment: (id: number | string, body: string) =>
      apiPost<ProjectComment>(`/projects/${id}/comments/`, { body }),
  },
  ideas: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ProjectIdea>>(collectionUrl('/ideas/', search, page)),
    create: (data: { title: string; problem: string; solution: string; required_skills: string[]; invited_emails: string[] }) => apiPost<ProjectIdea>('/ideas/', { idea_title: data.title, problem_statement: data.problem, proposed_solution: data.solution, skills: data.required_skills.map((skill_name) => ({ skill_name })), technologies: [] }),
    requestCollaboration: (id: number | string, message: string) =>
      apiPost<CollaborationRequest>(`/ideas/${id}/request-collaboration`, { request_message: message }),
    requests: (id: number | string) =>
      apiGet<CollectionResponse<CollaborationRequest>>(`/ideas/${id}/collaboration-requests/`),
    decideRequest: (ideaId: number | string, requestId: number | string, decision: 'approve' | 'reject') =>
      apiPut<void>(`/ideas/collaboration-requests/${requestId}`, { decision }),
  },
};
