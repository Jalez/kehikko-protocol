import { describe, expect, test } from 'bun:test'

import {
  AGENT_TASK_CALL_BRIEF_MAX,
  SERVICE_NAMES,
  STEPS_BRIEF,
  STEPS_BRIEF_MAX,
  serviceDescriptor,
  servicesSchema,
  stepsBriefParams,
  stepsBriefResult,
  stepsBriefSchema,
} from '../src/index.js'

describe('steps.brief (2.123.0)', () => {
  test('a known service, its descriptor a route on the module’s own origin', () => {
    expect(SERVICE_NAMES).toContain(STEPS_BRIEF)
    expect(STEPS_BRIEF).toBe('steps.brief')
    expect(stepsBriefSchema.safeParse({ brief: '/api/brief' }).success).toBe(true)
    expect(servicesSchema.safeParse({ [STEPS_BRIEF]: { brief: '/api/brief' } }).success).toBe(true)
    for (const brief of ['https://elsewhere.example/api/brief', '/api/../x', 'api/brief', '']) {
      expect(stepsBriefSchema.safeParse({ brief }).success).toBe(false)
    }
    expect(servicesSchema.safeParse({ [STEPS_BRIEF]: {} }).success).toBe(false)
    expect(serviceDescriptor(STEPS_BRIEF, { brief: '/api/brief' })).toEqual({ brief: '/api/brief' })
  })

  test('what the host posts: a project, an epic, a step of its plan', () => {
    expect(stepsBriefParams.safeParse({ project: '/p', epic: 'auth', step: 'login-form' }).success).toBe(true)
    expect(stepsBriefParams.safeParse({ project: '/p', epic: '../x', step: 'a' }).success).toBe(false)
    expect(stepsBriefParams.safeParse({ project: '/p', epic: 'auth', step: 'Not An Id' }).success).toBe(false)
    expect(stepsBriefParams.safeParse({ project: '', epic: 'auth', step: 'a' }).success).toBe(false)
  })

  test('what the module answers: a title and a brief no longer than the host relays', () => {
    expect(STEPS_BRIEF_MAX).toBe(AGENT_TASK_CALL_BRIEF_MAX)
    expect(stepsBriefResult.safeParse({ title: 'Step 2: Wire it', brief: '> Wire it.' }).success).toBe(true)
    expect(stepsBriefResult.safeParse({ title: '', brief: 'b' }).success).toBe(false)
    expect(stepsBriefResult.safeParse({ title: 't', brief: 'x'.repeat(STEPS_BRIEF_MAX + 1) }).success).toBe(false)
  })
})
