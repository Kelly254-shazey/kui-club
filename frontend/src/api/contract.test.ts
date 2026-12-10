import { describe, expect, it } from 'vitest'
import { api, ApiNotAvailableError } from './index'

describe('unintegrated UI services', () => {
  it('fails closed without returning a fabricated list', async () => {
    await expect(api.resources.list()).rejects.toMatchObject({ name: 'ApiNotAvailableError', method: 'resources.list' })
  })
  it('preserves the full method name', async () => {
    await expect(api.admin.stats()).rejects.toMatchObject({ method: 'admin.stats' })
    expect(new ApiNotAvailableError('admin.stats')).toBeInstanceOf(Error)
  })
})
