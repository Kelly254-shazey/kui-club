import { useSyncExternalStore } from 'react';

export type CollaborationRequest = {
  id: string;
  requesterId: string;
  requesterName: string;
  message: string;
  status: 'Pending' | 'Approved' | 'Declined';
};

export type ProjectInvitation = {
  email: string;
  status: 'Invited' | 'Accepted' | 'Declined';
};

export type LocalProjectIdea = {
  id: string;
  title: string;
  problem: string;
  solution: string;
  skills: string[];
  ownerId: string;
  ownerName: string;
  invitations: ProjectInvitation[];
  requests: CollaborationRequest[];
};

export type NewProjectIdea = Pick<LocalProjectIdea, 'title' | 'problem' | 'solution' | 'skills'> & {
  inviteEmails: string[];
};

export type ProjectNotice = {
  id: string;
  recipient: string;
  message: string;
  read: boolean;
};

let ideas: LocalProjectIdea[] = [
  {
    id: 'idea-campus-connect',
    title: 'CampusConnect',
    problem: 'Students often miss useful campus updates, events and learning resources because they are spread across different channels.',
    solution: 'Create one simple student hub for finding campus information, events and shared resources.',
    skills: ['React', 'TypeScript', 'UI design'],
    ownerId: 'starter-owner',
    ownerName: 'KUI student',
    invitations: [{ email: 'design@students.kibu.ac.ke', status: 'Invited' }],
    requests: [{ id: 'request-starter', requesterId: 'sample-collaborator', requesterName: 'Daniel Beru', message: 'I can help build the React interface and test it with students.', status: 'Pending' }],
  },
  {
    id: 'idea-study-spot',
    title: 'StudySpot',
    problem: 'It is difficult to find available, quiet places for group study around campus.',
    solution: 'Build a shared map where students can discover and recommend study spaces.',
    skills: ['Figma', 'React', 'Mapping'],
    ownerId: 'student-amina',
    ownerName: 'Amina Wanjiku',
    invitations: [],
    requests: [],
  },
  {
    id: 'idea-shamba-smart',
    title: 'ShambaSmart',
    problem: 'Smallholder farmers need clear, locally useful information to make crop decisions.',
    solution: 'Prototype a lightweight service that presents seasonal crop guidance and local updates.',
    skills: ['Python', 'Data analysis', 'UX research'],
    ownerId: 'student-juma',
    ownerName: 'Juma Barasa',
    invitations: [],
    requests: [],
  },
];

let notices: ProjectNotice[] = [];
let nextIdeaId = ideas.length + 1;
let nextRequestId = 1;
let nextNoticeId = 1;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function addNotice(recipient: string, message: string) {
  notices = [{ id: `notice-${nextNoticeId++}`, recipient, message, read: false }, ...notices];
}

export function useProjectIdeas() {
  return useSyncExternalStore(subscribe, () => ideas, () => ideas);
}

export function useProjectNotices(userId: string, email: string) {
  const allNotices = useSyncExternalStore(subscribe, () => notices, () => notices);
  const normalizedEmail = email.toLowerCase();
  return allNotices.filter((notice) => notice.recipient === userId || notice.recipient === normalizedEmail);
}

export function claimStarterIdea(userId: string, ownerName: string) {
  const starter = ideas.find((idea) => idea.id === 'idea-campus-connect');
  if (!starter || starter.ownerId !== 'starter-owner') return;
  ideas = ideas.map((idea) => idea.id === starter.id ? { ...idea, ownerId: userId, ownerName } : idea);
  notify();
}

export function createProjectIdea(draft: NewProjectIdea, owner: { id: string; name: string; email: string }) {
  const idea: LocalProjectIdea = {
    ...draft,
    id: `idea-${nextIdeaId++}`,
    ownerId: owner.id,
    ownerName: owner.name,
    invitations: draft.inviteEmails.map((email) => ({ email, status: 'Invited' })),
    requests: [],
  };
  ideas = [idea, ...ideas];
  idea.invitations.forEach((invitation) => addNotice(invitation.email, `You are invited to collaborate on “${idea.title}”.`));
  addNotice(owner.id, `Your project idea “${idea.title}” is now in the preview.`);
  notify();
}

export function requestProjectCollaboration(ideaId: string, requester: { id: string; name: string; email: string }, message: string) {
  const idea = ideas.find((item) => item.id === ideaId);
  if (!idea || idea.ownerId === requester.id) return false;
  if (idea.requests.some((request) => request.requesterId === requester.id && request.status === 'Pending')) return false;
  const request: CollaborationRequest = {
    id: `request-${nextRequestId++}`,
    requesterId: requester.id,
    requesterName: requester.name,
    message,
    status: 'Pending',
  };
  ideas = ideas.map((item) => item.id === ideaId ? { ...item, requests: [...item.requests, request] } : item);
  addNotice(idea.ownerId, `${requester.name} requested to collaborate on “${idea.title}”.`);
  notify();
  return true;
}

export function decideProjectRequest(ideaId: string, requestId: string, decision: 'Approved' | 'Declined') {
  const idea = ideas.find((item) => item.id === ideaId);
  const request = idea?.requests.find((item) => item.id === requestId);
  if (!idea || !request || request.status !== 'Pending') return false;
  ideas = ideas.map((item) => item.id === ideaId ? {
    ...item,
    requests: item.requests.map((current) => current.id === requestId ? { ...current, status: decision } : current),
  } : item);
  const decisionText = decision.toLowerCase();
  addNotice(request.requesterId, `Your collaboration request for “${idea.title}” was ${decisionText}.`);
  idea.invitations.forEach((invitation) => addNotice(invitation.email, `The owner ${decisionText} a collaboration request for “${idea.title}”.`));
  addNotice(idea.ownerId, `You ${decisionText} ${request.requesterName}'s request. The requester and invited collaborators were notified in this preview.`);
  notify();
  return true;
}
