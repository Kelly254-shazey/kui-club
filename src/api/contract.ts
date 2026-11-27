import type { Paginated } from './types';
import type { AdminUser, Announcement, AuditEntry, ClubEvent, Group, Idea, Notification, PaymentRecord, Plan, Project, Question, Recording, ReportItem, Resource, Thread, User } from '@/data/types';
/** UI method types; not a claim that the backend implements each operation. */
export interface ApiClient {
    dashboard(user?: User | null): Promise<{
        stats: {
            resources: number;
            projects: number;
            questions: number;
            events: number;
            members: number;
            downloads: number;
        };
        recentActivity: {
            id: string;
            text: string;
            time: string;
            href: string;
        }[];
        myResources: Resource[];
        myProjects: Project[];
        myGroups: Group[];
        announcements: Announcement[];
        collaborationRequests: number;
        registeredEvents: ClubEvent[];
        isAdmin: boolean | undefined;
    }>;
    resources: {
        list(params?: {
            q?: string;
            type?: string;
            year?: string;
            course?: string;
            sort?: string;
            page?: number;
            pageSize?: number;
        }): Promise<Paginated<Resource>>;
        /**
         * Facet counts for the filter panel. The list endpoint is paginated, so a
         * page cannot tell you how many "Past Paper" resources exist in total —
         * only the server can. This is the shape the backend needs to provide.
         */
        facets(): Promise<{
            type: Record<string, number>;
            year: Record<string, number>;
            course: Record<string, number>;
        }>;
        get(id: string): Promise<Resource>;
        related(id: string): Promise<Resource[]>;
        upload(_payload: {
            title: string;
            type: string;
            course: string;
            description: string;
            files: number;
        }): Promise<{
            id: string;
            status: string;
        }>;
    };
    projects: {
        list(params?: {
            q?: string;
            tech?: string;
            sort?: string;
        }): Promise<Project[]>;
        get(id: string): Promise<Project>;
        rate(id: string, rating: number): Promise<{
            rating: number;
            ratingCount: number;
        }>;
        addComment(_id: string, body: string): Promise<{
            id: string;
            author: string;
            body: string;
            createdAt: string;
        }>;
    };
    questions: {
        list(params?: {
            q?: string;
            tag?: string;
            filter?: string;
            sort?: string;
        }): Promise<Question[]>;
        get(id: string): Promise<Question>;
        ask(_payload: {
            title: string;
            body: string;
            tags: string[];
        }): Promise<{
            id: string;
        }>;
        answer(_id: string, _body: string): Promise<{
            ok: boolean;
        }>;
    };
    groups: {
        list(params?: {
            q?: string;
            tech?: string;
            level?: string;
        }): Promise<Group[]>;
        get(id: string): Promise<Group>;
        join(id: string, _message?: string): Promise<{
            ok: boolean;
        }>;
    };
    events: {
        list(params?: {
            q?: string;
            type?: string;
            status?: string;
        }): Promise<ClubEvent[]>;
        get(id: string): Promise<ClubEvent>;
        register(id: string): Promise<{
            registered: number;
        }>;
        unregister(id: string): Promise<{
            registered: number;
        }>;
    };
    ideas: {
        list(params?: {
            q?: string;
            skill?: string;
        }): Promise<Idea[]>;
        request(_id: string, _message: string): Promise<{
            ok: boolean;
        }>;
    };
    threads: {
        list(params?: {
            q?: string;
            category?: string;
        }): Promise<Thread[]>;
        get(id: string): Promise<Thread>;
        reply(_id: string, _body: string): Promise<{
            ok: boolean;
        }>;
    };
    recordings: {
        list(params?: {
            q?: string;
            topic?: string;
            sort?: string;
            page?: number;
            pageSize?: number;
        }): Promise<Paginated<Recording>>;
        /** Topic chips for the filter row. Paginated list, so facets come from here. */
        facets(): Promise<{
            topics: string[];
        }>;
        get(id: string): Promise<Recording>;
    };
    notifications(): Promise<Notification[]>;
    markNotificationRead(id: string): Promise<{
        ok: boolean;
    }>;
    markAllNotificationsRead(): Promise<{
        ok: boolean;
    }>;
    plans(): Promise<Plan[]>;
    payments(): Promise<PaymentRecord[]>;
    admin: {
        users(): Promise<AdminUser[]>;
        reports(): Promise<ReportItem[]>;
        audit(): Promise<AuditEntry[]>;
        announcements(): Promise<Announcement[]>;
        stats(): Promise<{
            users: number;
            activeMembers: number;
            pendingReviews: number;
            openReports: number;
            revenue: number;
            weeklySignups: number;
        }>;
    };
    search(q: string): Promise<{
        resources: Resource[];
        projects: Project[];
        questions: Question[];
        groups: Group[];
        events: ClubEvent[];
        recordings: Recording[];
    }>;
};
