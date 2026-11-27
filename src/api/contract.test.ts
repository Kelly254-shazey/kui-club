import { describe, expect, it } from 'vitest'
import { api, ApiNotAvailableError } from './index'

describe('unintegrated UI services', () => {
  it('fails closed without returning a fabricated list', async () => {
    await expect(api.questions.list()).rejects.toMatchObject({ name: 'ApiNotAvailableError', method: 'questions.list' })
  })
  it('preserves the full method name', async () => {
    await expect(api.admin.stats()).rejects.toMatchObject({ method: 'admin.stats' })
    expect(new ApiNotAvailableError('admin.stats')).toBeInstanceOf(Error)
  })
})
