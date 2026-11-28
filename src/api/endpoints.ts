import { apiDelete, apiGet, apiPatch, apiPost, apiUpload } from './client';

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
  refresh?: string;
  refresh_token?: string;
  user?: KuiUser;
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




export type CollectionResponse<T> = T[] | { results: T[]; count?: number; next?: string | null };

export interface ResourceRecord extends ApiRecord {
  category?: string;
  course?: string;
  file_name?: string;
  file_size?: number;
  file_type?: string;
  external_url?: string;
  status?: string;
  owner_id?: number | string;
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
  login: (email: string, password: string) =>
    apiPost<AuthResponse>('/auth/login/', { email, password }),
  register: (data: {
    name: string;
    first_name: string;
    second_name: string;
    email: string;
    password: string;
    department: string;
  }) => apiPost<AuthResponse>('/auth/register/', data),
  me: () => apiGet<KuiUser>('/auth/me/'),
  approvedDepartments: () => apiGet<Array<{ id: number | string; name: string }>>('/auth/departments/'),
  requestPasswordReset: (email: string) => apiPost<void>('/auth/password/reset/', { email }),
  verifyEmail: (token: string) =>
    apiPost<void>('/auth/email/verify/', { token }),
  resendEmailVerification: (email: string) =>
    apiPost<void>('/auth/email/verify/resend/', { email }),
  confirmPasswordReset: (token: string, password: string) =>
    apiPost<void>('/auth/password/reset/confirm/', { token, password }),
};

export const collections = {
  resources: {
    list: '/resources/',
    create: '/resources/',
    upload: '/resources/upload/',
    itemAction: (id, action) => `/resources/${id}/${action}/`,
  },
  projects: {
    list: '/projects/',
    create: '/projects/',
    itemAction: (id, action) => `/projects/${id}/${action}/`,
  },
  ideas: { list: '/ideas/', create: '/ideas/', itemAction: (id, action) => `/ideas/${id}/${action}/` },
  questions: { list: '/questions/', create: '/questions/', itemAction: (id, action) => `/questions/${id}/${action}/` },
  forums: { list: '/forums/threads/', create: '/forums/threads/', itemAction: (id, action) => `/forums/threads/${id}/${action}/` },
  groups: { list: '/groups/', create: '/groups/', itemAction: (id, action) => `/groups/${id}/${action}/` },
  events: { list: '/events/', create: '/events/', itemAction: (id, action) => `/events/${id}/${action}/` },
  notifications: {
    list: '/notifications/',
    itemAction: (id, action) => `/notifications/${id}/${action}/`,
  },
  reports: { list: '/reports/', create: '/reports/' },
} satisfies Record<string, ApiCollection>;

export const membershipApi = {
  plans: () => apiGet<ApiRecord[]>('/membership/plans/'),
  status: () => apiGet<ApiRecord>('/membership/status/'),
  checkout: (planId: string | number) =>
    apiPost<{ checkout_url: string }>('/payments/checkout/', { plan_id: planId }),
  verify: (reference: string) =>
    apiGet<ApiRecord>(`/payments/verify/?reference=${encodeURIComponent(reference)}`),
};

export const profileApi = {
  update: (data: Partial<KuiUser>) => apiPatch<KuiUser>('/profile/', data),
};

export const adminApi = {
  dashboard: () => apiGet<ApiRecord>('/admin/dashboard/'),
  users: () => apiGet<CollectionResponse<ApiRecord>>('/admin/users/'),
  grantRole: (userId: string | number, role: UserRole) =>
    apiPost<void>(`/admin/users/${userId}/roles/`, { role }),
  approveDepartment: (departmentId: string | number) =>
    apiPost<void>(`/admin/departments/${departmentId}/approve/`),
  departments: () => apiGet<CollectionResponse<ApiRecord>>('/admin/departments/'),
  reports: () => apiGet<CollectionResponse<ApiRecord>>('/admin/reports/'),
  auditLogs: () => apiGet<CollectionResponse<ApiRecord>>('/admin/audit-logs/'),
  moderate: (reportId: string | number, decision: string) =>
    apiPost<void>(`/admin/reports/${reportId}/decision/`, { decision }),
  reconcilePayments: () =>
    apiPost<void>('/admin/payments/reconcile/', {}),
};

export const communityApi = {
  questions: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(collectionUrl('/questions/', search, page)),
    create: (data: { title: string; body: string; category: string; tags: string[] }) =>
      apiPost<ApiRecord>('/questions/', data),
    answers: (id: number | string) =>
      apiGet<CollectionResponse<ApiRecord>>(`/questions/${id}/answers/`),
    addAnswer: (id: number | string, body: string) =>
      apiPost<ApiRecord>(`/questions/${id}/answers/`, { body }),
  },
  forums: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(collectionUrl('/forums/threads/', search, page)),
    create: (data: { title: string; body: string; category: string }) =>
      apiPost<ApiRecord>('/forums/threads/', data),
    replies: (id: number | string) =>
      apiGet<CollectionResponse<ApiRecord>>(`/forums/threads/${id}/replies/`),
    addReply: (id: number | string, body: string) =>
      apiPost<ApiRecord>(`/forums/threads/${id}/replies/`, { body }),
  },
  groups: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(collectionUrl('/groups/', search, page)),
    create: (data: { title: string; description: string; technologies: string[]; capacity: number }) =>
      apiPost<ApiRecord>('/groups/', data),
    join: (id: number | string, message: string) =>
      apiPost<ApiRecord>(`/groups/${id}/join/`, { message }),
  },
  events: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(collectionUrl('/events/', search, page)),
    create: (data: { title: string; description: string; category: string; date: string; time: string; location: string }) =>
      apiPost<ApiRecord>('/events/', data),
    update: (id: number | string, data: Partial<{ title: string; description: string; category: string; date: string; time: string; location: string; status: string }>) =>
      apiPatch<ApiRecord>(`/events/${id}/`, data),
    register: (id: number | string) =>
      apiPost<ApiRecord>(`/events/${id}/register/`, {}),
    cancelRegistration: (id: number | string) =>
      apiPost<ApiRecord>(`/events/${id}/registration/cancel/`, {}),
  },
  reports: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(collectionUrl('/reports/', search, page)),
    create: (data: { title: string; description: string; target_type: string; target_id: string | number }) =>
      apiPost<ApiRecord>('/reports/', data),
    appeals: (reportId: number | string) =>
      apiGet<CollectionResponse<ApiRecord>>(`/reports/${reportId}/appeals/`),
    appeal: (reportId: number | string, reason: string) =>
      apiPost<ApiRecord>(`/reports/${reportId}/appeals/`, { reason }),
  },
};

export const leaderApi = {
  joinRequests: () => apiGet<CollectionResponse<ApiRecord>>('/groups/join-requests/'),
  reviewJoinRequest: (requestId: string | number, decision: 'approve' | 'reject') =>
    apiPost<void>(`/groups/join-requests/${requestId}/${decision}/`),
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
  markAllRead: () => apiPost<void>('/notifications/read-all/'),
  markRead: (id: number | string) => apiPatch<void>(`/notifications/${id}/`, { is_read: true }),
  delete: (path: string) => apiDelete(path),
};

export const domainAApi = {
  resources: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ResourceRecord>>(collectionUrl('/resources/', search, page)),
    create: (data: {
      title: string;
      description: string;
      category: string;
      course: string;
      external_url: string;
    }) => apiPost<ResourceRecord>('/resources/', data),
    upload: (data: FormData) => apiUpload<ResourceRecord>('/resources/upload/', data),
    download: (id: number | string) =>
      apiGet<{ download_url: string }>(`/resources/${id}/download/`),
    report: (id: number | string, reason: string, details: string) =>
      apiPost<void>(`/resources/${id}/report/`, { reason, details }),
  },
  projects: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ProjectRecord>>(collectionUrl('/projects/', search, page)),
    create: (data: {
      title: string;
      description: string;
      technologies: string[];
      code_url: string;
      demo_url: string;
    }, screenshot?: File) => {
      if (!screenshot) return apiPost<ProjectRecord>('/projects/', data);
      const form = new FormData();
      form.append('title', data.title);
      form.append('description', data.description);
      form.append('technologies', JSON.stringify(data.technologies));
      form.append('code_url', data.code_url);
      form.append('demo_url', data.demo_url);
      form.append('screenshot', screenshot);
      return apiUpload<ProjectRecord>('/projects/', form);
    },
    update: (id: number | string, data: {
      title: string;
      description: string;
      technologies: string[];
      code_url: string;
      demo_url: string;
    }) => apiPatch<ProjectRecord>(`/projects/${id}/`, data),
    rate: (id: number | string, value: number) =>
      apiPost<ProjectRecord>(`/projects/${id}/rate/`, { value }),
    comments: (id: number | string) =>
      apiGet<CollectionResponse<ProjectComment>>(`/projects/${id}/comments/`),
    addComment: (id: number | string, body: string) =>
      apiPost<ProjectComment>(`/projects/${id}/comments/`, { body }),
  },
  ideas: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ProjectIdea>>(collectionUrl('/ideas/', search, page)),
    create: (data: {
      title: string;
      problem: string;
      solution: string;
      required_skills: string[];
      invited_emails: string[];
    }) => apiPost<ProjectIdea>('/ideas/', data),
    requestCollaboration: (id: number | string, message: string) =>
      apiPost<CollaborationRequest>(`/ideas/${id}/collaborate/`, { message }),
    requests: (id: number | string) =>
      apiGet<CollectionResponse<CollaborationRequest>>(`/ideas/${id}/collaboration-requests/`),
    decideRequest: (ideaId: number | string, requestId: number | string, decision: 'approve' | 'reject') =>
      apiPost<void>(`/ideas/${ideaId}/collaboration-requests/${requestId}/decision/`, { decision }),
  },
};
