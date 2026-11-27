import { describe, expect, it } from 'vitest'
import { answer, greeting } from './guide'

const guest = { name: null, signedIn: false, isAdmin: false }
const brian = { name: 'Brian', signedIn: true, isAdmin: false }
const grace = { name: 'Dr. Grace', signedIn: true, isAdmin: true }

describe('guide — intent routing', () => {
  it('sends past-paper questions to resources', () => {
    const r = answer('where are the past papers for csc 301?', guest)
    expect(r.actions?.some((a) => a.to === '/resources')).toBe(true)
  })

  it('prefers the longer phrase over a loose one-word overlap', () => {
    // "paper" alone is weaker than the full "past paper" keyword.
    const r = answer('past paper', guest)
    expect(r.text).toMatch(/past papers/i)
  })

  it('routes upload questions, and knows a guest cannot upload yet', () => {
    expect(answer('how do I upload my notes?', guest).actions?.some((a) => a.to === '/signin')).toBe(true)
    expect(answer('how do I upload my notes?', brian).actions?.some((a) => a.to === '/resources/upload')).toBe(true)
  })

  it('answers calendar questions with the events page', () => {
    expect(answer('what is on this week?', guest).actions?.[0].to).toBe('/events')
  })

  it('keeps the admin console away from non-admins', () => {
    expect(answer('open the moderation queue', brian).actions ?? []).toHaveLength(0)
    expect(answer('open the moderation queue', grace).actions?.some((a) => a.to === '/moderation')).toBe(true)
  })

  it('is honest when it does not understand', () => {
    const r = answer('quantum flux capacitor', guest)
    expect(r.text).toMatch(/did not catch/i)
    expect(r.actions).toBeUndefined()
  })

  it('handles punctuation and apostrophes', () => {
    expect(answer("where's the Q&A?", guest).actions?.some((a) => a.to.startsWith('/questions'))).toBe(true)
  })

  it('returns a prompt for an empty utterance instead of guessing', () => {
    expect(answer('   ', guest).text).toMatch(/ask me something/i)
  })
})

describe('guide — greeting', () => {
  it('greets a signed-in member by name', () => {
    expect(greeting(brian).text).toContain('Brian')
  })
  it('offers the moderation queue to an admin', () => {
    expect(greeting(grace).suggestions?.join(' ')).toMatch(/moderation/i)
  })
  it('does not claim a name for a guest', () => {
    expect(greeting(guest).text).not.toContain('Hi ')
  })
})
