import { useSyncExternalStore } from 'react';

export const eventCategories = ['Hackathon', 'Seminar', 'Talk', 'Workshop', 'Coding night', 'Meetup'] as const;
export const eventFormats = ['Indoor', 'Outdoor'] as const;

export type EventCategory = typeof eventCategories[number];
export type EventFormat = typeof eventFormats[number];
export type ClubEvent = {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  format: EventFormat;
  date: string;
  time: string;
  location: string;
  status: 'Scheduled' | 'Updated' | 'Cancelled';
  registered: boolean;
  registrations: number;
};

type EventDraft = Omit<ClubEvent, 'id' | 'status' | 'registered' | 'registrations'>;

let events: ClubEvent[] = [
  { id: 'event-1', title: 'Build Weekend: Campus Hackathon', description: 'A team challenge to build practical solutions for campus and community needs.', category: 'Hackathon', format: 'Indoor', date: '2027-03-13', time: '09:00', location: 'Engineering Lab', status: 'Scheduled', registered: false, registrations: 24 },
  { id: 'event-2', title: 'Responsible AI on Campus', description: 'A seminar on useful, responsible ways to apply AI in learning and student projects.', category: 'Seminar', format: 'Indoor', date: '2027-03-20', time: '14:00', location: 'Main Auditorium', status: 'Scheduled', registered: false, registrations: 38 },
  { id: 'event-3', title: 'Tech Careers: From Campus to Industry', description: 'A conversation about internships, interviews and finding your path in technology.', category: 'Talk', format: 'Indoor', date: '2027-03-27', time: '15:00', location: 'Main Auditorium', status: 'Updated', registered: false, registrations: 19 },
  { id: 'event-4', title: 'Getting Started with Git & GitHub', description: 'Learn version control and collaborative workflows through guided practice.', category: 'Workshop', format: 'Indoor', date: '2027-04-03', time: '10:00', location: 'Computing Lab 2', status: 'Scheduled', registered: false, registrations: 17 },
  { id: 'event-5', title: 'Campus Coding Night', description: 'Bring a laptop, work on a small project and pair up with other student developers.', category: 'Coding night', format: 'Indoor', date: '2027-04-10', time: '18:00', location: 'Computing Lab 1', status: 'Scheduled', registered: false, registrations: 12 },
  { id: 'event-6', title: 'Open Air Code & Connect', description: 'An outdoor coding meetup with short demos, conversation and peer networking.', category: 'Meetup', format: 'Outdoor', date: '2027-04-17', time: '10:00', location: 'Student Centre Courtyard', status: 'Scheduled', registered: false, registrations: 21 },
];

const listeners = new Set<() => void>();
let nextEventId = events.length + 1;

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useClubEvents() {
  return useSyncExternalStore(subscribe, () => events, () => events);
}

export function createClubEvent(draft: EventDraft) {
  events = [{
    ...draft,
    id: `event-${nextEventId++}`,
    status: 'Scheduled',
    registered: false,
    registrations: 0,
  }, ...events];
  notify();
}

export function updateClubEvent(id: string, draft: EventDraft) {
  const current = events.find((event) => event.id === id);
  if (!current) return;
  events = events.map((event) => event.id === id ? {
    ...event,
    ...draft,
    status: event.status === 'Cancelled' ? 'Cancelled' : 'Updated',
  } : event);
  notify();
}

export function cancelClubEvent(id: string) {
  const event = events.find((item) => item.id === id);
  if (!event || event.status === 'Cancelled') return;
  events = events.map((item) => item.id === id ? { ...item, status: 'Cancelled' } : item);
  notify();
}

export function toggleClubEventRegistration(id: string) {
  const event = events.find((item) => item.id === id);
  if (!event || (event.status === 'Cancelled' && !event.registered)) return;
  events = events.map((item) => item.id === id ? {
    ...item,
    registered: !item.registered,
    registrations: Math.max(0, item.registrations + (item.registered ? -1 : 1)),
  } : item);
  notify();
}

export function registerClubEvent(id: string) {
  const event = events.find((item) => item.id === id);
  if (!event || event.status === 'Cancelled' || event.registered) return false;
  events = events.map((item) => item.id === id
    ? { ...item, registered: true, registrations: item.registrations + 1 }
    : item);
  notify();
  return true;
}
