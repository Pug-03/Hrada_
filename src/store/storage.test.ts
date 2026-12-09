import { describe, expect, it } from 'vitest'

import { useLocaleStore } from '@/lib/i18n/locale'

import { useDecisions } from './decisions'
import { useLearning } from './learning'
import { useResumes } from './resumes'
import { useSession } from './session'

/** B14 — whatever is sitting in localStorage, the app has to open. */
function restore<S>(store: { persist: { getOptions: () => { merge?: (p: unknown, c: S) => S } }; getState: () => S }, saved: unknown): S {
  return store.persist.getOptions().merge!(saved, store.getState())
}

describe('stored state of the wrong shape is ignored', () => {
  it('keeps a supported language', () => {
    expect(restore(useLocaleStore, { locale: 'fr' }).locale).toBe('th')
    expect(restore(useLocaleStore, { locale: 'en' }).locale).toBe('en')
  })
  it('keeps learning and decisions as records', () => {
    expect(restore(useLearning, { completed: null, started: 'x' })).toMatchObject({ completed: {}, started: {} })
    expect(restore(useDecisions, { decisions: null }).decisions).toEqual({})
  })
  it('drops an unknown role', () => {
    expect(restore(useSession, { role: 'Admin' }).role).toBeNull()
  })
  it('keeps resume candidates only as a list', () => {
    expect(restore(useResumes, { candidates: {} }).candidates).toEqual([])
  })
  it('survives nothing saved at all', () => {
    expect(restore(useDecisions, undefined).decisions).toEqual({})
  })
})
