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

interface BackendUser {
  user_id: number | string;
  registration_no?: string;
  name?: string;
  display_name?: string;
  first_name?: string;
  last_name?: string;
  email: string;
  role?: UserRole;
  department?: string;
  account_status?: string;
}

function mapBackendUser(user: BackendUser): KuiUser {
  return {
    id: user.user_id,
    name: user.display_name || user.name || [user.first_name, user.last_name].filter(Boolean).join(' '),
    email: user.email,
    role: user.role || 'Student',
    department: user.department,
    membership_status: user.account_status === 'active' ? 'active' : 'pending',
  };
}

export interface AuthResponse {
  access_token?: string;
  user?: KuiUser;
}

async function normalizeAuthResponse(response: AuthResponse): Promise<AuthResponse> {
  const backendUser = response.user as unknown as BackendUser | undefined;
  return {
    ...response,
    user: backendUser?.user_id !== undefined ? mapBackendUser(backendUser) : undefined,
  };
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
  login: async (registrationNumber: string, password: string) => normalizeAuthResponse(
    await apiPost<AuthResponse>('/auth/login', { identifier: registrationNumber, password }),
  ),
  register: (data: {
    name: string;
    first_name: string;
    second_name: string;
    registration_number: string;
    email: string;
    password: string;
    department: string;
  }) => apiPost<AuthResponse>('/auth/register', {
    registration_no: data.registration_number,
    email: data.email,
    password: data.password,
    password_confirmation: data.password,
    first_name: data.first_name,
    last_name: data.second_name,
    display_name: data.name,
    department_id: data.department,
  }),
  registerContributor: (data: {
    first_name: string;
    last_name: string;
    display_name: string;
    email: string;
    password: string;
  }) => apiPost<AuthResponse>('/auth/register/contributor', {
    ...data,
    password_confirmation: data.password,
  }),
  me: async () => {
    const [profile, access] = await Promise.all([
      apiGet<{ user: BackendUser; department?: { department_name: string } | null }>('/users/profile'),
      apiGet<{ roles: Array<{ role_key?: string; role_name?: string }>; permissions: Array<{ permission_key: string }> }>('/rbac/my-access'),
    ]);
    const roleKeys = access.roles.map((role) => `${role.role_key || ''} ${role.role_name || ''}`.toLowerCase());
    const role: UserRole = roleKeys.some((value) => value.includes('super')) ? 'Super Admin'
      : roleKeys.some((value) => value.includes('admin')) ? 'Admin'
        : roleKeys.some((value) => value.includes('leader')) ? 'Leader'
          : roleKeys.some((value) => value.includes('trusted')) ? 'Trusted' : 'Student';
    return {
      ...mapBackendUser(profile.user),
      role,
      department: profile.department?.department_name,
      permissions: access.permissions.map((permission) => permission.permission_key),
    };
  },
  approvedDepartments: async () => {
    const departments = await apiGet<Array<{ department_id: number | string; department_code: string; department_name: string }>>('/departments');
    return departments.map(({ department_id, department_code, department_name }) => ({ id: department_id, name: department_name, code: department_code }));
  },
  requestPasswordReset: (email: string) => apiPost<void>('/auth/forgot-password', { email }),
  verifyEmail: (token: string) =>
    apiPost<void>('/auth/verify-email', { token }),
  resendEmailVerification: (email: string) =>
    apiPost<void>('/auth/resend-verification', { email }),
  confirmPasswordReset: (token: string, password: string) =>
    apiPost<void>('/auth/reset-password', { token, password, password_confirmation: password }),
};

export const collections = {
  resources: {
    list: '/resources/',
    create: '/resources/',
    itemAction: (id, action) => `/resources/${id}/${action}`,
  },
  projects: {
    list: '/projects/',
    create: '/projects/',
    itemAction: (id, action) => `/projects/${id}/${action}`,
  },
  ideas: { list: '/ideas', create: '/ideas', itemAction: (id, action) => `/ideas/${id}/${action}` },
  forums: { list: '/discussions/forum', create: '/discussions/threads', itemAction: (id, action) => `/discussions/threads/${id}/${action}` },
  groups: { list: '/groups', create: '/groups', itemAction: (id, action) => `/groups/${id}/${action}` },
  events: { list: '/events', create: '/events', itemAction: (id, action) => `/events/${id}/${action}` },
  notifications: {
    list: '/notifications',
    itemAction: (id, action) => `/notifications/${id}/${action}/`,
  },
  reports: { list: '/moderation/reports', create: '/moderation/content-reports' },
} satisfies Record<string, ApiCollection>;

export const membershipApi = {
  plans: async () => {
    const plans = await apiGet<Array<{ membership_plan_id: number | string; plan_name: string; description?: string; price_amount?: number; currency?: string }>>('/membership/plans');
    return plans.map((plan) => ({ ...plan, id: plan.membership_plan_id, name: plan.plan_name, price: plan.price_amount }));
  },
  checkout: (planId: string | number, phoneNumber: string) =>
    apiPost<{ checkout_url?: string }>('/membership/checkout', { membership_plan_id: planId, idempotency_key: crypto.randomUUID(), phone_number: phoneNumber }),
};

export const profileApi = {
  update: (data: Partial<KuiUser>) => apiPatch<KuiUser>('/users/profile', {
    first_name: data.name?.trim().split(/\s+/, 2)[0],
    last_name: data.name?.trim().split(/\s+/, 2)[1],
  }),
};

export const adminApi = {
  dashboard: () => apiGet<ApiRecord>('/admin/dashboard'),
  users: async () => {
    const users = await apiGet<Array<Record<string, unknown>>>('/users');
    return users.map((user) => ({
      ...user,
      id: (user.user_id || user.id) as string | number,
      name: String(user.display_name || [user.first_name, user.last_name].filter(Boolean).join(' ')),
    } as ApiRecord));
  },
  grantRole: (userId: string | number, roleKey: string) =>
    apiPost<void>('/rbac/assign-role', { user_id: userId, role_key: roleKey }),
  approveDepartment: (departmentId: string | number) =>
    apiPatch<void>(`/admin/departments/${departmentId}/status`, { is_active: true }),
  departments: async () => {
    const departments = await apiGet<Array<Record<string, unknown>>>('/admin/departments');
    return departments.map((department) => ({
      ...department,
      id: (department.department_id || department.id) as string | number,
      name: String(department.department_name || department.name || ''),
      status: department.is_active ? 'Active' : 'Inactive',
    } as ApiRecord));
  },
  reports: () => apiGet<CollectionResponse<ApiRecord>>('/moderation/reports'),
  moderate: (contentId: string | number, reportId: string | number, decision: 'restrict' | 'remove' | 'restore') =>
    apiPost<void>('/moderation/actions', { content_id: contentId, report_id: reportId, action: decision }),
};

export const communityApi = {
  forums: {
    list: async (_search: string, _page: number) => {
      const threads = await apiGet<Array<{ thread_id: number | string; thread_title: string; thread_description?: string; author?: string }>>('/discussions/forum');
      return threads.map((thread) => ({ ...thread, id: thread.thread_id, title: thread.thread_title, body: thread.thread_description }));
    },
    create: (data: { title: string; body: string; category: string }) =>
      apiPost<ApiRecord>('/discussions/threads', {
        thread_title: data.title,
        thread_description: data.body,
        thread_type: 'forum',
      }),
    replies: async (id: number | string) => {
      const posts = await apiGet<Array<{ post_id: number | string; post_body: string; author?: string }>>(`/discussions/threads/${id}/posts`);
      return posts.map((post) => ({ ...post, id: post.post_id, body: post.post_body }));
    },
    addReply: (id: number | string, body: string) =>
      apiPost<ApiRecord>(`/discussions/threads/${id}/posts`, { post_body: body }),
  },
  groups: {
    list: async (search: string, page: number) => {
      const response = await apiGet<CollectionResponse<Record<string, unknown>>>(collectionUrl('/groups', search, page));
      const map = (group: Record<string, unknown>): ApiRecord => ({
        ...group,
        id: (group.group_id || group.id) as string | number,
        title: String(group.group_name || group.name || ''),
        description: String(group.description || group.objective || ''),
      });
      return Array.isArray(response) ? response.map(map) : { ...response, results: response.results.map(map) };
    },
    create: (data: { title: string; description: string; technologies: string[]; capacity: number }) => {
      const slug = `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
      return apiPost<ApiRecord>('/groups', {
        group_name: data.title,
        slug,
        objective: data.description,
        description: data.description,
        team_size_limit: data.capacity,
        visibility: 'public',
      });
    },
    join: (id: number | string, message: string) =>
      apiPost<ApiRecord>(`/groups/${id}/join-requests`, { message }),
  },
  events: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(collectionUrl('/events', search, page)),
    create: (data: { title: string; description: string; category: string; date: string; time: string; location: string }) =>
      apiPost<ApiRecord>('/events', data),
    update: (id: number | string, data: Partial<{ title: string; description: string; category: string; date: string; time: string; location: string; status: string }>) =>
      apiPut<ApiRecord>(`/events/${id}`, data),
    register: (id: number | string) =>
      apiPost<ApiRecord>(`/events/${id}/register`, {}),
    cancelRegistration: (registrationId: number | string) =>
      apiPatch<ApiRecord>(`/events/${registrationId}/cancel-registrations`, {}),
  },
  reports: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ApiRecord>>(collectionUrl('/moderation/reports', search, page)),
    create: (data: { title?: string; description?: string; target_type?: string; target_id: string | number; content_id?: string | number; reason_code?: string; details?: string }) =>
      apiPost<ApiRecord>('/moderation/content-reports', { content_id: data.content_id ?? data.target_id, reason_code: data.reason_code ?? 'other', details: data.details ?? data.description }),
    appeals: (reportId: number | string) =>
      apiGet<CollectionResponse<ApiRecord>>(`/moderation/reports/${reportId}`),
    appeal: (reportId: number | string, reason: string) =>
      apiPost<ApiRecord>('/moderation/appeals', { report_id: reportId, reason }),
  },
};

export const leaderApi = {
  joinRequests: (groupId: string | number) => apiGet<CollectionResponse<ApiRecord>>(`/groups/${groupId}/join-requests`),
  reviewJoinRequest: (requestId: string | number, decision: 'approve' | 'reject') =>
    apiPatch<void>(`/groups/join-requests/${requestId}/review`, { decision: decision === 'approve' ? 'accept' : 'reject' }),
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
  markRead: async (_id: number | string) => { throw new Error('The API currently supports marking all notifications as read.'); },
  delete: (path: string) => apiDelete(path),
};

export const domainAApi = {
  resources: {
    categories: () => apiGet<Array<{ category_id: number; category_name: string }>>('/resources/categories'),
    list: async (search: string, page: number) => {
      const response = await apiGet<CollectionResponse<Record<string, unknown>>>(collectionUrl('/resources/', search, page));
      const map = (resource: Record<string, unknown>): ResourceRecord => {
        const category = resource.category as { category_name?: string } | null;
        const course = resource.course_unit as { unit_name?: string; course_code?: string } | null;
        const versions = resource.versions as Array<{ attachment?: { attachment_id?: number | string; original_filename?: string; byte_size?: number; mime_type?: string } | null }> | undefined;
        const attachment = versions?.find((version) => version.attachment?.attachment_id)?.attachment;
        return {
          ...resource,
          id: (resource.content_id || resource.id) as number | string,
          title: String(resource.title || ''),
          category: category?.category_name,
          course: course ? `${course.course_code || ''} ${course.unit_name || ''}`.trim() : undefined,
          file_name: attachment?.original_filename,
          file_size: attachment?.byte_size,
          file_type: attachment?.mime_type,
          attachment_id: attachment?.attachment_id,
        } as ResourceRecord;
      };
      if (Array.isArray(response)) return response.map(map);
      return { ...response, results: response.results.map(map) };
    },
    create: (data: { title: string; description: string; category: string; course: string; external_url: string; resource_type?: string }) => {
      const form = new FormData();
      form.append('title', data.title);
      form.append('description', data.description);
      form.append('category_id', data.category);
      form.append('resource_type', data.resource_type || 'other');
      form.append('sharing_policy', 'author_owned');
      form.append('external_url', data.external_url);
      return apiUpload<ResourceRecord>('/resources', form);
    },
    upload: (data: FormData) => apiUpload<ResourceRecord>('/resources', data),
  download: async (id: number | string) => {
    const resource = await apiGet<{ versions?: Array<{ attachment?: { attachment_id?: number | string } | null }> }>(`/resources/${id}`);
    const attachmentId = resource.versions?.find((version) => version.attachment?.attachment_id)?.attachment?.attachment_id;
    if (!attachmentId) throw new Error('This resource has no downloadable attachment.');
    return apiDownload(`/resources/${id}/download/${attachmentId}`);
  },
    report: (id: number | string, reason: string, details: string) =>
      apiPost<void>('/moderation/content-reports', { content_id: id, reason_code: reason, details }),
  },
  projects: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ProjectRecord>>(collectionUrl('/projects', search, page)),
    create: (data: {
      project_title: string;
      short_description?: string;
      full_description?: string;
      technologies: string[];
      source_code_url?: string;
      demonstration_url?: string;
    }, screenshot?: File) => {
      if (screenshot) throw new Error('Project media must be uploaded using the project media endpoint after creating the project.');
      return apiPost<ProjectRecord>('/projects', data);
    },
    update: (id: number | string, data: {
      project_title: string;
      short_description?: string;
      full_description?: string;
      technologies: string[];
      source_code_url?: string;
      demonstration_url?: string;
    }) => apiPut<ProjectRecord>(`/projects/${id}`, data),
    rate: (id: number | string, value: number) =>
      apiPost<ProjectRecord>(`/projects/${id}/ratings`, { score: value }),
    comments: (id: number | string) =>
      apiGet<CollectionResponse<ProjectComment>>(`/projects/${id}/comments`),
    addComment: (id: number | string, body: string) =>
      apiPost<ProjectComment>(`/projects/${id}/comments`, { body }),
  },
  ideas: {
    list: (search: string, page: number) =>
      apiGet<CollectionResponse<ProjectIdea>>(collectionUrl('/ideas', search, page)),
    create: (data: {
      idea_title: string;
      problem_statement: string;
      proposed_solution: string;
      skills?: Array<{ skill_name: string; required_level?: string }>;
    }) => apiPost<ProjectIdea>('/ideas', data),
    requestCollaboration: (id: number | string, message: string) =>
      apiPost<CollaborationRequest>(`/ideas/${id}/request-collaboration`, { request_message: message }),
    requests: (id: number | string) =>
      apiGet<CollectionResponse<CollaborationRequest>>(`/ideas/${id}/collaboration-requests`),
    decideRequest: (_ideaId: number | string, requestId: number | string, decision: 'approve' | 'reject') =>
      apiPut<void>(`/ideas/collaboration-requests/${requestId}`, { decision: decision === 'approve' ? 'accept' : 'reject' }),
  },
};
