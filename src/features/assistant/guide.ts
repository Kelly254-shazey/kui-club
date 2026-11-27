/**
 * The KUI guide.
 *
 * This is deliberately NOT an LLM and does not pretend to be one. It is a
 * small, inspectable router: it matches what someone types against a fixed
 * set of intents and answers with a real link into the app. Every answer is
 * written by hand, so nothing can be hallucinated — the worst case is "I
 * didn't catch that", which is honest.
 *
 * If the club later wants a real assistant, `answer()` is the single seam to
 * replace: it takes (utterance, identity) and returns a Reply.
 */

export type GuideIdentity = {
  name: string | null
  signedIn: boolean
  isAdmin: boolean
}

export type ReplyAction = { label: string; to: string }

export type Reply = {
  text: string
  actions?: ReplyAction[]
  /** Chips offered as follow-ups. */
  suggestions?: string[]
}

type Intent = {
  id: string
  keywords: string[]
  reply: (identity: GuideIdentity) => Reply
}

const go = (label: string, to: string): ReplyAction => ({ label, to })

const INTENTS: Intent[] = [
  {
    id: 'resources',
    keywords: [
      'note', 'notes', 'lecture', 'past paper', 'paper', 'material', 'read', 'study',
      'resource', 'resources', 'library', 'download', 'textbook', 'revision',
    ],
    reply: () => ({
      text: 'Academic resources holds lecture notes, past papers, practicals and tutorials, all shared by Kibabii students. You can filter by unit and year, preview before you download.',
      actions: [go('Open academic resources', '/resources')],
      suggestions: ['How do I upload notes?', 'What is premium?'],
    }),
  },
  {
    id: 'upload',
    keywords: ['upload', 'share my', 'submit', 'publish', 'contribute', 'add a resource', 'my notes'],
    reply: (id) => ({
      text: id.signedIn
        ? 'Anyone can submit a resource. It goes to the review queue first — a moderator approves it before it is public. Trusted contributors publish instantly.'
        : 'You need an account before you can submit. Sign in with your Kibabii email and the upload page unlocks.',
      actions: id.signedIn
        ? [go('Upload a resource', '/resources/upload')]
        : [go('Sign in', '/signin')],
      suggestions: ['Who reviews uploads?', 'What is a trusted contributor?'],
    }),
  },
  {
    id: 'projects',
    keywords: ['project', 'projects', 'portfolio', 'showcase', 'build', 'demo', 'github'],
    reply: () => ({
      text: 'Projects is where members post what they have built — with a live link, a repo and the stack used. Good place to find collaborators.',
      actions: [go('Browse projects', '/projects'), go('Share a project', '/projects/new')],
      suggestions: ['How do I join a group?', 'What is on this week?'],
    }),
  },
  {
    id: 'events',
    keywords: ['event', 'events', 'calendar', 'hackathon', 'summit', 'workshop', 'night', 'when', 'date', 'register', 'ticket', 'week', 'this week', 'upcoming', 'schedule', 'agenda'],
    reply: () => ({
      text: 'Events lists summits, workshops and coding nights in East Africa Time. Every event has an “Add to calendar” button — it opens Google Calendar or downloads an .ics file.',
      actions: [go('See what is on', '/events')],
      suggestions: ['How do coding nights work?', 'Join the Discord'],
    }),
  },
  {
    id: 'discord',
    keywords: ['discord', 'server', 'channel', 'voice', 'recording', 'recordings', 'replay'],
    reply: () => ({
      text: 'Coding nights run on Discord and the recordings are archived afterwards. The invite link is set by the club admin — if it is not configured yet, the page says so rather than sending you to a dead link.',
      actions: [go('Open the Discord hub', '/discord'), go('Browse recordings', '/discord/recordings')],
      suggestions: ['What is on this week?', 'Browse projects'],
    }),
  },
  {
    id: 'groups',
    keywords: ['group', 'groups', 'team', 'join a', 'club', 'society', 'community', 'member'],
    reply: () => ({
      text: 'Coding groups are small circles that meet around a stack or a goal. Joining is one click — you can leave whenever you like.',
      actions: [go('Find a group', '/groups')],
      suggestions: ['What is on this week?', 'Browse projects'],
    }),
  },
  {
    id: 'qna',
    keywords: ['question', 'questions', 'ask', 'answer', 'stuck', 'help me', 'error', 'bug', 'q&a', 'qna'],
    reply: () => ({
      text: 'Q&A is the fastest way to get unstuck — ask with your code, and members answer. Sorting by “most answered” finds the good threads.',
      actions: [go('Ask a question', '/questions/ask'), go('Read Q&A', '/questions')],
      suggestions: ['Browse projects', 'Find a group'],
    }),
  },
  {
    id: 'membership',
    keywords: ['membership', 'member', 'premium', 'pay', 'fee', 'subscribe', 'card', 'mpesa', 'price'],
    reply: () => ({
      text: 'Membership unlocks premium packs and priority seats at events. Payment is handled by the backend — the card here only shows the state, it never charges anything.',
      actions: [go('Membership', '/membership')],
      suggestions: ['What is premium?', 'See what is on'],
    }),
  },
  {
    id: 'account',
    keywords: ['sign in', 'signin', 'login', 'log in', 'password', 'account', 'register', 'sign up', 'signup', 'verify', 'reset'],
    reply: (id) => ({
      text: id.signedIn
        ? `You are signed in${id.name ? ` as ${id.name}` : ''}. Your profile and notification settings are under the account menu.`
        : 'Sign in with your Kibabii email. New accounts wait for approval before they can post.',
      actions: id.signedIn
        ? [go('My profile', '/profile'), go('Settings', '/settings')]
        : [go('Sign in', '/signin'), go('Create an account', '/signup')],
      suggestions: ['Who reviews uploads?', 'Find a group'],
    }),
  },
  {
    id: 'admin',
    keywords: ['admin', 'moderation', 'moderator', 'review queue', 'roles', 'audit', 'reports', 'payments', 'approve'],
    reply: (id) => ({
      text: id.isAdmin
        ? 'The admin console covers users and roles, payments, reports and the audit log. The moderation queue is where uploads, reports and appeals wait.'
        : 'That lives in the admin console, which only moderators and admins can open. Ask Dr. Grace if you need access.',
      actions: id.isAdmin
        ? [go('Open the admin console', '/admin'), go('Moderation queue', '/moderation')]
        : [],
      suggestions: ['How do I upload notes?', 'Find a group'],
    }),
  },
  {
    id: 'tour',
    keywords: ['tour', 'show me around', 'where do i start', 'navigate', 'how do i use', 'help', 'lost', 'guide'],
    reply: (id) => ({
      text: id.signedIn
        ? `Welcome${id.name ? `, ${id.name}` : ''}. Three places do most of the work: resources for study material, projects for what people built, and events for what is coming up.`
        : 'Start with the public pages — resources, projects, Q&A and events are all open. Sign in when you want to save anything or join a group.',
      actions: [
        go('Academic resources', '/resources'),
        go('Projects', '/projects'),
        go('What is on', '/events'),
      ],
      suggestions: ['How do I upload notes?', 'How do coding nights work?'],
    }),
  },
]

const NORMALISE = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Light stemming: "papers" and "paper" are the same word to a person.
 *  Keeps "this", "status" and "campus" intact. */
const stem = (word: string) =>
  word.length > 3 && word.endsWith('s') && !/(ss|us|is)$/.test(word) ? word.slice(0, -1) : word

const words = (value: string) => NORMALISE(value).split(' ').filter(Boolean)

/**
 * Score one keyword against the utterance. Every word of the keyword has to
 * be present; extra credit when the phrase appears intact. Returns 0 for no
 * match, so a scattered pile of one-word overlaps can never win.
 */
function scoreKeyword(query: string[], queryPhrase: string, keyword: string): number {
  const parts = words(keyword).map(stem)
  if (!parts.length) return 0
  const present = new Set(query.map(stem))
  if (!parts.every((part) => present.has(part))) return 0
  const phrase = parts.join(' ')
  // Short tokens like "q a" are too easy to hit by accident — demand the phrase.
  if (parts.every((part) => part.length <= 2) && !queryPhrase.includes(phrase)) return 0
  return 10 + parts.length * 8 + keyword.length * 0.2 + (queryPhrase.includes(phrase) ? 30 : 0)
}

export function answer(raw: string, identity: GuideIdentity): Reply {
  const q = NORMALISE(raw)
  if (!q) {
    return {
      text: 'Ask me something short — “where are past papers”, “join a group”, “what is on this week”.',
      suggestions: ['Where are past papers?', 'What is on this week?', 'How do I upload notes?'],
    }
  }

  const query = words(q)
  const queryPhrase = query.map(stem).join(' ')

  let best: { intent: Intent; score: number } | null = null
  for (const intent of INTENTS) {
    const score = intent.keywords.reduce(
      (top, keyword) => Math.max(top, scoreKeyword(query, queryPhrase, keyword)),
      0,
    )
    if (score > 0 && (!best || score > best.score)) best = { intent, score }
  }

  if (!best) {
    return {
      text: 'I did not catch that, and I would rather say so than guess. Try one of these, or use the words in the navigation.',
      suggestions: ['Where are past papers?', 'What is on this week?', 'How do I upload notes?', 'Show me around'],
    }
  }
  return best.intent.reply(identity)
}

/** First thing the guide says, adjusted to who is listening. */
export function greeting(identity: GuideIdentity): Reply {
  if (identity.isAdmin) {
    return {
      text: `Hi${identity.name ? ` ${identity.name}` : ''} — I can point you to the moderation queue, user roles, payments or the audit log. What do you need?`,
      suggestions: ['Open the moderation queue', 'How do I upload notes?', 'What is on this week?'],
    }
  }
  if (identity.signedIn) {
    return {
      text: `Hi${identity.name ? ` ${identity.name}` : ''} — what are you trying to do? I can take you straight there.`,
      suggestions: ['Where are past papers?', 'What is on this week?', 'Find a group', 'How do I upload notes?'],
    }
  }
  return {
    text: 'Hello — I can show you around KUI. Resources, projects, Q&A and events are open to everyone; sign in when you want to save anything.',
    suggestions: ['Show me around', 'Where are past papers?', 'What is on this week?', 'How do I join?'],
  }
}
