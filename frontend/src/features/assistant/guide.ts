/**
 * The KUI guide.
 *
 * A small, hand-written helper that points people to the right page. It is not
 * a chatbot and does not guess: if it cannot match a question it says so and
 * offers questions it does know. Every answer and every link below is checked
 * against the app's real pages.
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
  /** Follow-up questions offered as chips. */
  suggestions?: string[]
}

type Intent = {
  id: string
  keywords: string[]
  reply: (identity: GuideIdentity) => Reply
}

const go = (label: string, to: string): ReplyAction => ({ label, to })

export const INTENTS: Intent[] = [
  {
    id: 'resources',
    keywords: ['past paper', 'study material', 'resources', 'resource', 'library', 'download', 'revision', 'find notes', 'where are past papers'],
    reply: () => ({
      text: 'Academic resources is where students share lecture notes, past papers, practicals and tutorials. Open one to read the details and get the link or file.',
      actions: [go('Browse resources', '/resources')],
      suggestions: ['How do I upload notes?', 'What is on this week?'],
    }),
  },
  {
    id: 'upload',
    keywords: ['upload', 'share my', 'submit', 'publish', 'contribute', 'add a resource', 'share notes', 'how do i upload notes'],
    reply: (id) => ({
      text: id.signedIn
        ? 'You can share notes, past papers or tutorials from the upload page. New items wait for a moderator unless the club has approved you as a trusted contributor.'
        : 'You need an account before you can share anything. Sign in and the upload page will be ready for you.',
      actions: id.signedIn ? [go('Share a resource', '/resources/upload')] : [go('Sign in', '/signin')],
      suggestions: ['Who reviews uploads?', 'Where are past papers?'],
    }),
  },
  {
    id: 'projects',
    keywords: ['project', 'projects', 'portfolio', 'showcase', 'build', 'demo', 'github', 'browse projects', 'share a project'],
    reply: () => ({
      text: 'Projects is where members show what they have built, with links and the tools they used. It is a good place to find someone to build with.',
      actions: [go('Browse projects', '/projects'), go('Share a project', '/projects/new')],
      suggestions: ['Find a group', 'What is on this week?'],
    }),
  },
  {
    id: 'events',
    keywords: ['event', 'events', 'calendar', 'hackathon', 'workshop', 'what is on', 'this week', 'upcoming', 'schedule', 'see what is on', 'what is on this week'],
    reply: () => ({
      text: 'Events lists workshops, meetups and coding nights, all in East Africa Time. Open an event for the details and to register.',
      actions: [go('See what is on', '/events')],
      suggestions: ['How do coding nights work?', 'Find a group'],
    }),
  },
  {
    id: 'coding-nights',
    keywords: ['how do coding nights work', 'coding nights work', 'coding nights', 'coding night'],
    reply: () => ({
      text: 'Coding nights are relaxed sessions where members build something together and help each other out. Check Events for the next one. We do not have a chat room or recording library here yet.',
      actions: [go('See upcoming events', '/events')],
      suggestions: ['What is on this week?', 'Find a group'],
    }),
  },
  {
    id: 'discord',
    keywords: ['discord', 'join the discord', 'chat', 'chat room', 'community chat', 'recordings', 'recording', 'replay'],
    reply: () => ({
      text: 'The club has not opened a chat room or a recording library here yet. Until then, the forums are the best place to ask a question or catch up.',
      actions: [go('Visit the forums', '/forums')],
      suggestions: ['What is on this week?', 'Browse projects'],
    }),
  },
  {
    id: 'groups',
    keywords: ['group', 'groups', 'team', 'join a', 'society', 'community', 'find a group', 'how do i join a group'],
    reply: () => ({
      text: 'Coding groups are small teams built around a tool or a goal. Open a group and send a short request to join — the leader will take a look.',
      actions: [go('Find a group', '/groups')],
      suggestions: ['What is on this week?', 'Browse projects'],
    }),
  },
  {
    id: 'joining',
    keywords: ['how do i join', 'join the club', 'how do i join the club', 'join', 'sign up', 'create an account', 'become a member'],
    reply: (id) => ({
      text: id.signedIn
        ? 'You are already in. Have a look at the groups, events and forums to get started.'
        : 'Create an account with your university email, follow the verification link we send you, then sign in. Some accounts need a club administrator to approve them first.',
      actions: id.signedIn ? [go('Find a group', '/groups')] : [go('Create an account', '/signup'), go('Sign in', '/signin')],
      suggestions: ['Where are past papers?', 'What is on this week?'],
    }),
  },
  {
    id: 'membership',
    keywords: ['membership', 'premium', 'pay', 'fee', 'subscribe', 'mpesa', 'price', 'plans', 'what is premium', 'what are the plans'],
    reply: () => ({
      text: 'The membership page lists the plans and prices. Paying online is not open yet, so please talk to the club if you would like to join.',
      actions: [go('See the plans', '/membership')],
      suggestions: ['What is on this week?', 'Show me around'],
    }),
  },
  {
    id: 'review',
    keywords: ['who reviews uploads', 'who reviews', 'what is a trusted contributor', 'trusted contributor', 'trusted'],
    reply: () => ({
      text: 'Moderators review new resources before they appear. Trusted contributors are members the club has approved to publish straight away. If you have flagged something, you can follow it from Your reports.',
      actions: [go('Your reports', '/my/reports')],
      suggestions: ['How do I upload notes?', 'Browse projects'],
    }),
  },
  {
    id: 'account',
    keywords: ['sign in', 'signin', 'login', 'log in', 'password', 'account', 'register', 'verify', 'reset', 'profile', 'settings', 'notifications'],
    reply: (id) => ({
      text: id.signedIn
        ? `You are signed in${id.name ? ` as ${id.name}` : ''}. Your profile, notifications and preferences are all under your account.`
        : 'Sign in with your university email or registration number. New accounts need an email verification before they are active.',
      actions: id.signedIn
        ? [go('Your profile', '/profile'), go('Settings', '/settings')]
        : [go('Sign in', '/signin'), go('Create an account', '/signup')],
      suggestions: ['Where are past papers?', 'Find a group'],
    }),
  },
  {
    id: 'admin',
    keywords: ['admin', 'moderation', 'moderator', 'review queue', 'roles', 'audit', 'payments', 'approve', 'open the moderation queue', 'reports', 'appeals'],
    reply: (id) => ({
      text: id.isAdmin
        ? 'In the admin area you can look after people, events, reports and club settings. The moderation queue is where new items wait for a decision.'
        : 'That lives in the admin area, which is only open to club administrators. Ask the club if you need access.',
      actions: id.isAdmin ? [go('Open the admin area', '/admin'), go('Moderation queue', '/moderation')] : [],
      suggestions: ['How do I upload notes?', 'Find a group'],
    }),
  },
  {
    id: 'tour',
    keywords: ['tour', 'show me around', 'where do i start', 'navigate', 'how do i use', 'help', 'lost', 'guide', 'show me'],
    reply: (id) => ({
      text: id.signedIn
        ? `Welcome back${id.name ? `, ${id.name}` : ''}. Most people start with resources for study material, projects for what others built, and events for what is coming up.`
        : 'Resources, projects, ideas, groups and events are open to everyone. Sign in when you want to save something, join a group or post.',
      actions: [go('Academic resources', '/resources'), go('Projects', '/projects'), go('What is on', '/events')],
      suggestions: ['Where are past papers?', 'What is on this week?', 'How do I upload notes?'],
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

/** Light stemming: "papers" and "paper" are the same word to a person. */
const stem = (word: string) =>
  word.length > 3 && word.endsWith('s') && !/(ss|us|is)$/.test(word) ? word.slice(0, -1) : word

const words = (value: string) => NORMALISE(value).split(' ').filter(Boolean)

/**
 * Score one keyword against the question. Every word of the keyword has to be
 * present; extra credit when the phrase appears intact. Returns 0 for no match.
 */
function scoreKeyword(query: string[], queryPhrase: string, keyword: string): number {
  const parts = words(keyword).map(stem)
  if (!parts.length) return 0
  const present = new Set(query.map(stem))
  if (!parts.every((part) => present.has(part))) return 0
  const phrase = parts.join(' ')
  if (parts.every((part) => part.length <= 2) && !queryPhrase.includes(phrase)) return 0
  return 10 + parts.length * 8 + keyword.length * 0.2 + (queryPhrase.includes(phrase) ? 30 : 0)
}

const NO_MATCH = 'I did not catch that, and I would rather say so than guess. Try one of these, or use the words in the navigation.'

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
      text: NO_MATCH,
      suggestions: ['Where are past papers?', 'What is on this week?', 'How do I upload notes?', 'Show me around'],
    }
  }
  return best.intent.reply(identity)
}

/** First thing the guide says, adjusted to who is listening. */
export function greeting(identity: GuideIdentity): Reply {
  if (identity.isAdmin) {
    return {
      text: `Hi${identity.name ? ` ${identity.name}` : ''} — I can take you to the moderation queue, people and roles, events or club settings. What do you need?`,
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
    text: 'Hello — I can show you around KUI. Resources, projects and events are open to everyone; sign in when you want to save anything.',
    suggestions: ['Show me around', 'Where are past papers?', 'What is on this week?', 'How do I join?'],
  }
}

/** Every chip the guide can offer. Used by the navigation-flow tests. */
export function guideSuggestions(identity: GuideIdentity): string[] {
  const list = [
    ...INTENTS.flatMap((intent) => intent.reply(identity).suggestions ?? []),
    ...(greeting(identity).suggestions ?? []),
    ...(answer('', identity).suggestions ?? []),
    ...(answer('zzzz not a real question', identity).suggestions ?? []),
  ]
  return [...new Set(list)]
}

export function isNoMatch(reply: Reply): boolean {
  return reply.text === NO_MATCH
}
