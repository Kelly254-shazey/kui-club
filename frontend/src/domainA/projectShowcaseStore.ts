import { useSyncExternalStore } from 'react';

export type LocalProjectComment = {
  id: string;
  author: string;
  body: string;
};

export type LocalShowcaseProject = {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  codeUrl: string;
  demoUrl: string;
  screenshotUrl: string;
  ownerId: string;
  ownerName: string;
  ratings: Record<string, number>;
  comments: LocalProjectComment[];
};

export type ProjectDraft = Pick<LocalShowcaseProject, 'title' | 'description' | 'technologies' | 'codeUrl' | 'demoUrl' | 'screenshotUrl'>;

let projects: LocalShowcaseProject[] = [
  { id: 'showcase-campus-connect', title: 'CampusConnect', description: 'A student hub concept for finding campus updates, events and learning resources in one place.', technologies: ['React', 'TypeScript', 'UI design'], codeUrl: '', demoUrl: '', screenshotUrl: '', ownerId: 'starter-owner', ownerName: 'KUI student', ratings: { 'preview-reviewer': 5 }, comments: [{ id: 'comment-1', author: 'KUI member', body: 'A useful idea for keeping campus information together.' }] },
  { id: 'showcase-study-spot', title: 'StudySpot', description: 'A student-built concept for discovering quiet places to study and collaborate.', technologies: ['Figma', 'React', 'Mapping'], codeUrl: '', demoUrl: '', screenshotUrl: '', ownerId: 'student-amina', ownerName: 'Amina Wanjiku', ratings: { 'preview-reviewer': 4 }, comments: [] },
  { id: 'showcase-shamba-smart', title: 'ShambaSmart', description: 'A lightweight concept for sharing seasonal crop guidance and local updates.', technologies: ['Python', 'Data analysis', 'UX research'], codeUrl: '', demoUrl: '', screenshotUrl: '', ownerId: 'student-juma', ownerName: 'Juma Barasa', ratings: {}, comments: [] },
];

let nextProjectId = projects.length + 1;
let nextCommentId = 2;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useShowcaseProjects() {
  return useSyncExternalStore(subscribe, () => projects, () => projects);
}

export function claimStarterProject(userId: string, ownerName: string) {
  const starter = projects.find((project) => project.id === 'showcase-campus-connect');
  if (!starter || starter.ownerId !== 'starter-owner') return;
  projects = projects.map((project) => project.id === starter.id ? { ...project, ownerId: userId, ownerName } : project);
  notify();
}

export function createShowcaseProject(draft: ProjectDraft, owner: { id: string; name: string }) {
  projects = [{
    ...draft,
    id: `showcase-${nextProjectId++}`,
    ownerId: owner.id,
    ownerName: owner.name,
    ratings: {},
    comments: [],
  }, ...projects];
  notify();
}

export function updateShowcaseProject(id: string, ownerId: string, draft: ProjectDraft) {
  const project = projects.find((item) => item.id === id);
  if (!project) throw new Error('Project not found.');
  if (project.ownerId !== ownerId) return false;
  projects = projects.map((project) => project.id === id && project.ownerId === ownerId
    ? { ...project, ...draft }
    : project);
  notify();
  return true;
}

export function rateShowcaseProject(id: string, userId: string, rating: number) {
  if (!projects.some((project) => project.id === id)) throw new Error('Project not found.');
  if (!userId.trim() || !Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('Choose a rating from 1 to 5.');
  projects = projects.map((project) => project.id === id
    ? { ...project, ratings: { ...project.ratings, [userId]: rating } }
    : project);
  notify();
}

export function addShowcaseComment(id: string, author: string, body: string) {
  if (!projects.some((project) => project.id === id)) throw new Error('Project not found.');
  const trimmedBody = body.trim();
  if (!trimmedBody) throw new Error('Write a comment before posting.');
  projects = projects.map((project) => project.id === id
    ? { ...project, comments: [...project.comments, { id: `comment-${nextCommentId++}`, author, body: trimmedBody }] }
    : project);
  notify();
}
