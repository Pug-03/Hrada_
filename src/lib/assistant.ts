import { CANDIDATES } from '@/data/candidates'
import { EMPLOYEES, ORG } from '@/data/employees'
import { JOBS } from '@/data/jobs'
import { PROJECTS } from '@/data/projects'
import { SKILLS, skillName } from '@/data/skills'
import type { Candidate, Department, Employee, SkillId } from '@/data/types'

import { primaryName, type TFunction } from './i18n'
import { renderInsight } from './i18n/insights'
import type { Locale } from './i18n/types'
import { canOpen, canOpenPath, canViewPerformance, canViewWorkload, visibleEmployees, type Session } from './permissions'
import {
  avgMonthlyGrowth,
  calcPromotionReadiness,
  calcWorkforceHealth,
  generateInsights,
  generateLearningPath,
  isOverloaded,
  OWNERSHIP_BAR,
  rankCandidates,
  selectTeam,
  skillLevelOf,
} from './scoring'

/**
 * Answers a typed question from the app's own data. No language model is
 * called: the question is matched to one of the lookups below, and every
 * figure comes from the same scoring functions the screens use, over only the
 * people this session may see. A model can later choose the lookup; what a
 * lookup may return stays decided here.
 */
export interface AnswerRow {
  id: string
  label: string
  note?: string
  value?: string
  warn?: boolean
  to?: string
}

export interface Answer {
  text: string
  rows?: AnswerRow[]
  link?: { label: string; to: string }
  /** What the answer was read from. Absent when nothing was looked up. */
  source?: string
  /** True when a manager's answer also draws on people outside their team. */
  companyWide?: boolean
}

export interface AskContext {
  session: Session
  locale: Locale
  t: TFunction
  /** Candidates added during the demo, on top of the built-in ones. */
  addedCandidates?: Candidate[]
}

/** Everyday words for each skill, since nobody types the data's own label. */
const SKILL_WORDS: Record<SkillId, string[]> = {
  'digital-marketing': ['digital marketing', 'การตลาด', 'ยิงแอด', 'โฆษณา', 'เฟซบุ๊ก', 'โซเชียล', 'facebook', 'social media'],
  seo: ['seo'],
  'data-analysis': ['data analysis', 'วิเคราะห์ข้อมูล', 'analyst', 'analytics'],
  sql: ['sql', 'ฐานข้อมูล', 'database'],
  'ai-tools': ['ai tools', 'เครื่องมือ ai', 'ใช้ ai', 'ai', 'เอไอ'],
  'software-development': ['software development', 'เขียนโปรแกรม', 'เขียนโค้ด', 'coding', 'developer', 'โปรแกรมเมอร์'],
  'financial-analysis': ['financial analysis', 'การเงิน', 'บัญชี', 'finance'],
  'market-research': ['market research', 'วิจัยตลาด'],
  'ux-research': ['ux research', 'ux', 'วิจัยผู้ใช้'],
  'content-creation': ['content creation', 'คอนเทนต์', 'ทำเนื้อหา', 'content'],
  'graphic-design': ['graphic design', 'กราฟิก', 'ออกแบบ', 'design'],
  copywriting: ['copywriting', 'เขียนคำโฆษณา', 'ก๊อปปี้'],
  leadership: ['leadership', 'ความเป็นผู้นำ', 'ภาวะผู้นำ', 'ผู้นำ'],
  coaching: ['coaching', 'สอนงาน', 'โค้ช'],
  'project-management': ['project management', 'บริหารโปรเจกต์', 'จัดการโปรเจกต์', 'คุมโปรเจกต์'],
  'product-management': ['product management', 'ดูแลผลิตภัณฑ์', 'ดูแลสินค้า'],
  'client-handling': ['client handling', 'ดูแลลูกค้า', 'คุยกับลูกค้า', 'ขายของ', 'การขาย', 'client', 'ลูกค้า'],
  presentation: ['presentation', 'พรีเซนต์', 'นำเสนอ', 'พูดหน้าห้อง'],
}

const has = (q: string, words: string[]) => words.some((w) => q.includes(w))

/** Latin words must stand alone, or "ai" would be found inside "email". */
function mentions(q: string, word: string): boolean {
  if (!/^[a-z ]+$/.test(word)) return q.includes(word)
  return new RegExp(`(^|[^a-z])${word}([^a-z]|$)`).test(q)
}

function findSkill(q: string): SkillId | null {
  let best: { id: SkillId; length: number } | null = null
  for (const { id } of SKILLS) {
    for (const word of SKILL_WORDS[id]) {
      if (mentions(q, word) && word.length > (best?.length ?? 0)) best = { id, length: word.length }
    }
  }
  return best?.id ?? null
}

/** Text after an initial must not be a letter, or "ปิยะ ส" would be found in "ปิยะ สอนงานได้ไหม". */
const ENDS = '(?![a-z\\u0E00-\\u0E7F])'

const DEPARTMENT_WORDS: Record<Department, string[]> = {
  Marketing: ['การตลาด', 'marketing'],
  Sales: ['ขาย', 'sales'],
  Data: ['ข้อมูล', 'ดาต้า', 'data'],
  Product: ['ผลิตภัณฑ์', 'โปรดักต์', 'product'],
  Operations: ['ปฏิบัติการ', 'operations'],
}

/** "ทีมการตลาด" or "the marketing team". The bare word is more often a skill. */
function findDepartment(q: string): { id: Department; text: string } | null {
  for (const id of ORG.departments) {
    for (const word of DEPARTMENT_WORDS[id]) {
      const match = new RegExp(`(ฝ่าย|แผนก|ทีม)\\s*${word}|\\b${word} (team|department)\\b`).exec(q)
      if (match) return { id, text: match[0] }
    }
  }
  return null
}

/** Skills people ask about that the company keeps no record of. */
const NOT_RECORDED = ['excel', 'เอ็กเซล', 'photoshop', 'โฟโต้ชอป', 'figma', 'python', 'java', 'ภาษา', 'english', 'ขับรถ']

/** The longest part of a person's name that the question contains. */
function matchedName(q: string, employee: Employee): string {
  let best = ''
  for (const full of [employee.name.toLowerCase(), employee.nameLatin.toLowerCase()]) {
    const whole = full.replace(/\.$/, '')
    const first = full.split(' ')[0]
    const escaped = whole.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const match = new RegExp(escaped + ENDS).test(q) ? whole : mentions(q, first) ? first : ''
    if (match.length > best.length) best = match
  }
  return best
}

/**
 * Who the question names, out of the whole company. A longer match wins over a
 * name inside it, so "ปิยะ ส." is one person and "ปิยะ" may be several.
 */
function findPeople(q: string): Employee[] {
  const matches = EMPLOYEES.map((employee) => ({ employee, text: matchedName(q, employee) })).filter((m) => m.text)
  return matches
    .filter((m) => !matches.some((other) => other.text !== m.text && other.text.includes(m.text)))
    .map((m) => m.employee)
}

const WORDS = {
  replace: ['แทน', 'ไม่อยู่', 'ลาออก', 'ลาพัก', 'สำรอง', 'replace', 'cover', 'leaves', 'backup', 'away'],
  busy: ['งานล้น', 'งานเยอะ', 'งานหนัก', 'ยุ่ง', 'ภาระงาน', 'ทำงานหนัก', 'busy', 'overload', 'workload', 'too much', 'burn out', 'burnout', 'หมดไฟ'],
  free: ['ว่าง', 'รับงานเพิ่ม', 'รับงานได้', 'ช่วยงานได้', 'มีเวลา', 'งานน้อย', 'has time', 'have time', 'free', 'available', 'capacity'],
  promote: ['เลื่อน', 'โปรโมต', 'เป็นหัวหน้า', 'เป็นผู้จัดการ', 'promot', 'next role', 'next manager', 'next leader'],
  hire: ['ผู้สมัคร', 'สมัครงาน', 'สัมภาษณ์', 'รับคน', 'จ้าง', 'candidate', 'applicant', 'hire', 'hiring', 'interview'],
  team: ['จัดทีม', 'ทีมสำหรับ', 'โปรเจกต์', 'โปรเจค', 'โครงการ', 'team for', 'project', 'staff'],
  urgent: ['ทำอะไรก่อน', 'ควรทำอะไร', 'เริ่มจาก', 'เริ่มตรงไหน', 'เสี่ยง', 'ด่วน', 'ปัญหา', 'ขาด', 'ไม่มีคนทำ', 'น่าห่วง', 'กังวล', 'urgent', 'risk', 'do first', 'start with', 'worry', 'missing', 'problem', 'gap'],
  develop: ['อ่อน', 'ไม่เก่ง', 'ขาด', 'ควรเรียน', 'พัฒนา', 'ฝึก', 'อบรม', 'weak', 'lack', 'learn', 'train', 'develop', 'improve'],
  train: ['อบรม', 'ฝึก', 'ควรเรียน', 'ควรพัฒนา', 'พัฒนาใคร', 'train', 'who should learn', 'develop'],
  best: ['ผลงานดี', 'ผลงานสูง', 'ผลงานเด่น', 'best perform', 'top perform', 'highest perform'],
  worst: ['ผลงานแย่', 'ผลงานต่ำ', 'ไล่ออก', 'เลย์ออฟ', 'worst', 'lowest perform', 'fire ', 'lay off'],
  quit: ['ลาออก', 'quit', 'resign', 'will leave'],
  growth: ['โตเร็ว', 'พัฒนาเร็ว', 'เก่งขึ้น', 'ก้าวหน้า', 'growing', 'grows', 'fastest'],
  work: ['ทำงานอะไร', 'ทำอะไรอยู่', 'งานที่ทำอยู่', 'working on'],
  method: ['มาจากไหน', 'คิดยังไง', 'คิดอย่างไร', 'คำนวณ', 'สูตร', 'calculated', 'how is the score', 'how are scores', 'formula'],
  help: ['สวัสดี', 'หวัดดี', 'ใช้งานยังไง', 'ใช้ยังไง', 'ใช้อย่างไร', 'ทำอะไรได้', 'ถามอะไรได้', 'hello', 'help', 'how do i use', 'what can you do', 'what can i ask'],
  which: ['ทีมไหน', 'แผนกไหน', 'ฝ่ายไหน', 'which team', 'which department'],
  salary: ['เงินเดือน', 'ค่าจ้าง', 'โบนัส', 'salary', 'salaries', 'wage', 'bonus'],
  count: ['กี่คน', 'จำนวนพนักงาน', 'how many people', 'headcount', 'how many employees'],
}

/** Whether a question about workload asks for people with room, or without. */
function loadAsked(question: string): 'free' | 'busy' | null {
  const q = question.replaceAll('ระหว่าง', '')
  if (has(q, ['ไม่ยุ่ง', 'ไม่เยอะ', 'งานไม่หนัก', 'not busy'])) return 'free'
  if (has(q, ['ไม่ว่าง', 'not free', 'not available', 'unavailable'])) return 'busy'
  const busy = has(q, WORDS.busy)
  if (busy && has(q, ['น้อย', 'ต่ำ', 'least', 'lowest'])) return 'free'
  if (busy) return 'busy'
  return has(q, WORDS.free) ? 'free' : null
}

export function answer(question: string, context: AskContext): Answer {
  const reply = lookUp(question, context)
  const { session, t } = context
  // A short list from one team must not read as the whole company.
  if (!reply.source || reply.companyWide || session.role !== 'Manager') return reply
  return { ...reply, source: `${reply.source} (${t('ask.scope', { department: session.managerDepartment ?? '' })})` }
}

function lookUp(question: string, context: AskContext): Answer {
  const { session, locale, t, addedCandidates = [] } = context
  const asked = question.trim().toLowerCase()
  const department = findDepartment(asked)
  // The department's own words must not also be read as a skill.
  const q = department ? asked.replace(department.text, ' ') : asked
  const visible = visibleEmployees(session)
  const people = department ? visible.filter((e) => e.department === department.id) : visible
  const name = (e: { name: string; nameLatin: string }) => primaryName(e, locale)
  const ask = (key: keyof typeof WORDS) => WORDS[key]

  const personRow = (e: Employee, value: string, warn = false): AnswerRow => ({
    id: e.id,
    label: name(e),
    note: canViewPerformance(session, e.id) ? t('ask.load', { workload: e.workload }) : e.title,
    value,
    warn: warn || isOverloaded(e),
    to: `/employees/${e.id}`,
  })
  const ranked = (skillId: SkillId, pool: Employee[]) =>
    pool
      .filter((e) => skillLevelOf(e, skillId) > 0)
      .sort((a, b) => skillLevelOf(b, skillId) - skillLevelOf(a, skillId))
  /** Undefined when no job or project asks for the skill. */
  const wantedLevel = (skillId: SkillId) =>
    calcWorkforceHealth(people).demand.find((d) => d.skillId === skillId)?.requiredLevel
  const bestSkill = (e: Employee) => [...e.skills].sort((a, b) => b.level - a.level)[0]

  if (!asked || visible.length === 0) return { text: t('ask.unknown') }
  if (department && people.length === 0) return { text: t('ask.department.denied', { department: department.id }) }
  if (has(q, ask('salary'))) return { text: t('ask.salary') }

  let skillId = findSkill(q)
  const load = loadAsked(q)
  const named = findPeople(q)
  let found = named.filter((e) => visible.includes(e))

  // Someone this session may not look at is named, but nothing about them is.
  if (named.length && !found.length) return { text: t('ask.notAllowed', { name: name(named[0]) }) }

  // An employee sees only themselves, so "who" can only ever mean them.
  if (session.role === 'Employee' && !found.length && !has(q, ask('hire')) && !has(q, ask('team'))) {
    if (has(q, ask('count'))) return { text: t('ask.selfOnly') }
    if (skillId || load || q.includes('เก่งอะไร') || (['promote', 'develop', 'urgent', 'growth', 'work'] as const).some((k) => has(q, ask(k)))) found = people
  }

  // Different names in one question are a comparison; the same name is a choice.
  if (found.length > 1 && new Set(found.map((e) => matchedName(q, e))).size === found.length) {
    const about = skillId
    return {
      text: about
        ? t('ask.compare.skill', { skill: skillName(about) })
        : found
            .map((e) => {
              const best = bestSkill(e)
              return t('ask.compare', { name: name(e), skill: skillName(best.skillId), level: best.level.toFixed(1) })
            })
            .join(locale === 'th' ? ' ส่วน ' : '. '),
      rows: (about ? [...found].sort((a, b) => skillLevelOf(b, about) - skillLevelOf(a, about)) : found).map((e) =>
        personRow(e, (about ? skillLevelOf(e, about) : bestSkill(e).level).toFixed(1)),
      ),
      source: t('ask.source.skills'),
    }
  }

  if (found.length > 1) {
    return {
      text: t('ask.which', { count: found.length }),
      rows: found.map((e) => ({
        id: e.id,
        label: name(e),
        note: e.title,
        value: skillId ? skillLevelOf(e, skillId).toFixed(1) : undefined,
        to: `/employees/${e.id}`,
      })),
      source: t('ask.source.people'),
    }
  }

  if (found.length && has(q, ask('replace'))) {
    const person = found[0]
    const about = skillId ?? bestSkill(person).skillId
    const wanted = wantedLevel(about)
    const needed = wanted ?? OWNERSHIP_BAR
    // Work is not moved to someone already overloaded, unless nobody else has the skill.
    const rest = ranked(about, people.filter((e) => e.id !== person.id))
    const withRoom = rest.filter((e) => !isOverloaded(e))
    const others = (withRoom.length ? withRoom : rest).slice(0, 3)
    if (others.length === 0) {
      return { text: t('ask.replace.none', { name: name(person), skill: skillName(about) }), source: t('ask.source.skills') }
    }
    const best = others[0]
    return {
      text: t(wanted === undefined ? 'ask.replace.idle' : skillLevelOf(best, about) >= needed ? 'ask.replace.yes' : 'ask.replace.partly', {
        name: name(person),
        skill: skillName(about),
        best: name(best),
        level: skillLevelOf(best, about).toFixed(1),
        needed: needed.toFixed(1),
      }),
      rows: others.map((e) => personRow(e, skillLevelOf(e, about).toFixed(1))),
      link: canOpen(session, 'learning')
        ? { label: t('ask.link.plan', { name: name(best) }), to: `/learning?person=${best.id}&skill=${about}` }
        : undefined,
      source: t(withRoom.length ? 'ask.source.skillsFree' : 'ask.source.skills'),
    }
  }

  if (found.length) {
    const person = found[0]
    if (skillId) {
      const level = skillLevelOf(person, skillId)
      const wanted = wantedLevel(skillId)
      return {
        text: t(level === 0 ? 'ask.personSkill.none' : wanted === undefined ? 'ask.personSkill.idle' : 'ask.personSkill', {
          name: name(person),
          skill: skillName(skillId),
          level: level.toFixed(1),
          needed: (wanted ?? OWNERSHIP_BAR).toFixed(1),
        }),
        link: { label: t('ask.link.profile', { name: name(person) }), to: `/employees/${person.id}` },
        source: t('ask.source.skills'),
      }
    }
    if (has(q, ask('work')) && person.activeWork && canViewWorkload(session, person.id)) {
      return {
        text: t('ask.work', { name: name(person), count: person.activeWork.length, workload: person.workload }),
        rows: person.activeWork.map((item) => ({
          id: item.project,
          label: item.project,
          note: t(`status.${item.status}`),
          value: `${item.loadPct}%`,
          warn: item.status === 'At Risk' || item.status === 'Blocked',
        })),
        link: { label: t('ask.link.profile', { name: name(person) }), to: `/employees/${person.id}` },
        source: t('ask.source.work'),
      }
    }
    const readiness = calcPromotionReadiness(person)
    const top = [...person.skills].sort((a, b) => b.level - a.level).slice(0, 3)
    const plan = generateLearningPath(person)
    const next = plan.targetSkillName
      ? ` ${t('ask.person.next', {
          skill: plan.targetSkillName,
          level: plan.fromLevel.toFixed(1),
          needed: plan.toLevel.toFixed(1),
        })}`
      : ''
    const toPlan = has(q, ask('develop')) && canOpen(session, 'learning')
    return {
      text: t('ask.person', {
        name: name(person),
        title: person.title,
        best: skillName(top[0].skillId),
        role: readiness.roleTitle,
        percent: Math.round(readiness.score * 100),
        workload: person.workload,
      }) + next,
      rows: top.map((s) => ({ id: s.skillId, label: skillName(s.skillId), value: s.level.toFixed(1) })),
      link: toPlan
        ? { label: t('ask.link.plan', { name: name(person) }), to: `/learning?person=${person.id}` }
        : { label: t('ask.link.profile', { name: name(person) }), to: `/employees/${person.id}` },
      source: t('ask.source.profile'),
    }
  }

  if (has(q, ask('worst'))) return { text: t('ask.worst') }
  if (has(q, ask('quit'))) return { text: t('ask.quit') }

  const titled = JOBS.find((j) => asked.includes(j.title.toLowerCase()))
  if (has(q, ask('hire')) || (titled && canOpen(session, 'recruit'))) {
    if (!canOpen(session, 'recruit')) return { text: t('ask.hire.denied') }
    const candidates = [...CANDIDATES, ...addedCandidates]
    const job =
      titled ??
      JOBS.find((j) => skillId && j.requiredSkills.some((r) => r.skillId === skillId))
    if (!job) {
      return {
        text: t('ask.hire.all', { count: JOBS.length }),
        rows: JOBS.flatMap((open) => {
          const first = rankCandidates(open, candidates)[0]
          if (!first) return []
          const missing = first.match.criticalGaps.map((g) => g.skillName).join(', ')
          return {
            id: open.id,
            label: name(first.candidate),
            note: missing ? `${open.title}, ${t('ask.hire.missing', { gaps: missing })}` : open.title,
            value: first.match.total.toFixed(1),
            warn: first.match.hasCriticalGap,
            to: `/recruit?job=${open.id}`,
          }
        }),
        link: { label: t('ask.link.hiring'), to: '/recruit' },
        source: t('ask.source.candidates'),
      }
    }
    const list = rankCandidates(job, candidates).slice(0, 3)
    if (list.length === 0) return { text: t('ask.hire.none', { job: job.title }) }
    const first = list[0]
    return {
      text: t(first.match.hasCriticalGap ? 'ask.hire.gap' : 'ask.hire', {
        job: job.title,
        name: name(first.candidate),
        score: first.match.total.toFixed(1),
        gaps: first.match.criticalGaps.map((g) => g.skillName).join(', '),
      }),
      rows: list.map(({ candidate, match }) => ({
        id: candidate.id,
        label: name(candidate),
        note: match.hasCriticalGap
          ? t('ask.hire.missing', { gaps: match.criticalGaps.map((g) => g.skillName).join(', ') })
          : undefined,
        value: match.total.toFixed(1),
        warn: match.hasCriticalGap,
      })),
      link: { label: t('ask.link.job', { job: job.title }), to: `/recruit?job=${job.id}` },
      source: t('ask.source.candidates'),
    }
  }

  // The first two words are enough to know the project: "จัดทีม AI Marketing".
  const chosen = PROJECTS.find((p) => asked.includes(p.name.toLowerCase().split(' ').slice(0, 2).join(' ')))
  if (chosen || (has(q, ask('team')) && !load && !skillId)) {
    if (!canOpen(session, 'team-matching')) return { text: t('ask.team.denied') }
    if (!chosen) {
      return {
        text: t('ask.team.pick'),
        rows: PROJECTS.map((p) => ({
          id: p.id,
          label: p.name,
          note: p.requiredSkills.map((r) => skillName(r.skillId)).join(', '),
          to: `/team-matching?project=${p.id}`,
        })),
        source: t('ask.source.projects'),
        companyWide: true,
      }
    }
    const team = selectTeam(chosen)
    return {
      text: t(team.teamGaps.length ? 'ask.team.gap' : 'ask.team', {
        project: chosen.name,
        count: team.members.length,
        gaps: team.teamGaps.map((g) => g.skillName).join(', '),
      }),
      rows: team.members.map((m) => {
        const open = people.some((e) => e.id === m.employee.id)
        return {
          id: m.employee.id,
          label: name(m.employee),
          note: m.covers.length ? m.covers.map(skillName).join(', ') : m.employee.title,
          to: open ? `/employees/${m.employee.id}` : undefined,
        }
      }),
      link: { label: t('ask.link.team'), to: `/team-matching?project=${chosen.id}` },
      source: t('ask.source.team'),
      companyWide: true,
    }
  }

  if (!skillId && NOT_RECORDED.some((word) => mentions(q, word))) {
    return {
      text: t('ask.skill.unknown', {
        count: SKILLS.length,
        list: SKILLS.slice(0, 3)
          .map((s) => s.name)
          .join(', '),
      }),
    }
  }

  // "Who should we train?" without a skill means the one the work lacks most.
  if (!skillId && has(q, ask('train'))) {
    const health = calcWorkforceHealth(people)
    skillId = (health.criticalSkillGaps[0] ?? health.atRiskSkills[0])?.skillId ?? null
  }

  if (skillId) {
    const about = skillId
    const wanted = wantedLevel(about)
    const needed = wanted ?? OWNERSHIP_BAR
    const below = people.filter((e) => skillLevelOf(e, about) < needed)
    const learners = ranked(skillId, below.filter((e) => !isOverloaded(e)))
    if (has(q, ask('develop')) && learners.length) {
      return {
        text: t('ask.develop', {
          skill: skillName(skillId),
          needed: needed.toFixed(1),
          count: below.length,
          name: name(learners[0]),
          level: skillLevelOf(learners[0], skillId).toFixed(1),
        }),
        rows: learners.slice(0, 5).map((e) => personRow(e, skillLevelOf(e, about).toFixed(1))),
        link: canOpen(session, 'learning')
          ? {
              label: t('ask.link.plan', { name: name(learners[0]) }),
              to: `/learning?person=${learners[0].id}&skill=${skillId}`,
            }
          : undefined,
        source: t('ask.source.skillsFree'),
      }
    }
    const everyone = ranked(skillId, people)
    const list = load === 'free' ? everyone.filter((e) => !isOverloaded(e)) : everyone
    if (list.length === 0) return { text: t('ask.skill.none', { skill: skillName(skillId) }), source: t('ask.source.skills') }
    const able = list.filter((e) => skillLevelOf(e, about) >= needed)
    return {
      text: t(load === 'free' ? 'ask.skill.free' : wanted === undefined ? 'ask.skill.idle' : able.length ? 'ask.skill' : 'ask.skill.nobody', {
        skill: skillName(skillId),
        name: name(list[0]),
        level: skillLevelOf(list[0], skillId).toFixed(1),
        workload: list[0].workload,
        needed: needed.toFixed(1),
        count: able.length,
      }),
      rows: list.slice(0, 5).map((e) => personRow(e, skillLevelOf(e, about).toFixed(1))),
      link: canOpen(session, 'dashboard')
        ? { label: t('ask.link.map', { skill: skillName(skillId) }), to: `/dashboard?skill=${skillId}` }
        : undefined,
      source: t(load === 'free' ? 'ask.source.skillsFree' : 'ask.source.skills'),
    }
  }

  if (load && has(q, ask('which'))) {
    const averages = ORG.departments
      .map((id) => ({ id, team: people.filter((e) => e.department === id) }))
      .filter(({ team }) => team.length)
      .map(({ id, team }) => ({ id, average: Math.round(team.reduce((sum, e) => sum + e.workload, 0) / team.length) }))
      .sort((a, b) => b.average - a.average)
    return {
      text: t('ask.department.load', { name: averages[0].id, workload: averages[0].average }),
      rows: averages.map(({ id, average }) => ({ id, label: id, value: `${average}%`, to: `/employees?department=${id}` })),
      source: t('ask.source.load'),
    }
  }

  if (has(q, ask('best'))) {
    const list = people.filter((e) => canViewPerformance(session, e.id)).sort((a, b) => b.performance - a.performance)
    if (list.length) {
      return {
        text: t('ask.best', { name: name(list[0]), score: list[0].performance.toFixed(1) }),
        rows: list.slice(0, 5).map((e) => personRow(e, e.performance.toFixed(1))),
        source: t('ask.source.performance'),
      }
    }
  }

  if (has(q, ask('growth'))) {
    const list = people
      .map((e) => ({ e, rate: avgMonthlyGrowth(e) }))
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 5)
    return {
      text: t('ask.growth', { name: name(list[0].e), rate: list[0].rate.toFixed(2) }),
      rows: list.map(({ e, rate }) => personRow(e, `+${rate.toFixed(2)}`)),
      source: t('ask.source.growth'),
    }
  }

  if (load) {
    const wantsFree = load === 'free'
    const list = [...people].sort((a, b) => (wantsFree ? a.workload - b.workload : b.workload - a.workload))
    const over = people.filter(isOverloaded).length
    return {
      text: wantsFree
        ? t('ask.free', { name: name(list[0]), workload: list[0].workload })
        : t('ask.busy', { count: over, name: name(list[0]), workload: list[0].workload }),
      rows: list
        .slice(0, 5)
        .map((e) => ({ id: e.id, label: name(e), note: e.title, value: `${e.workload}%`, warn: isOverloaded(e), to: `/employees/${e.id}` })),
      source: t('ask.source.load'),
    }
  }

  if (has(q, ask('promote'))) {
    const list = people
      .map((e) => ({ e, r: calcPromotionReadiness(e) }))
      .sort((a, b) => b.r.score - a.r.score)
      .slice(0, 5)
    const ready = calcWorkforceHealth(people).highPotential.length
    return {
      text: t(ready ? 'ask.promote' : 'ask.promote.none', {
        count: ready,
        name: name(list[0].e),
        percent: Math.round(list[0].r.score * 100),
      }),
      rows: list.map(({ e, r }) => ({
        id: e.id,
        label: name(e),
        note: r.roleTitle,
        value: `${Math.round(r.score * 100)}%`,
        to: `/employees/${e.id}`,
      })),
      source: t('ask.source.readiness'),
    }
  }

  if (department) {
    const list = [...people].sort((a, b) => bestSkill(b).level - bestSkill(a).level)
    return {
      text: t('ask.department', { department: department.id, count: people.length, name: name(list[0]) }),
      rows: list.slice(0, 5).map((e) => ({
        id: e.id,
        label: name(e),
        note: skillName(bestSkill(e).skillId),
        value: bestSkill(e).level.toFixed(1),
        to: `/employees/${e.id}`,
      })),
      link: { label: t('ask.link.department', { department: department.id }), to: `/employees?department=${department.id}` },
      source: t('ask.source.people'),
    }
  }

  if (has(q, ask('method'))) return { text: t('ask.method') }

  if (has(q, ask('count'))) {
    const departments = [...new Set(people.map((e) => e.department))]
    return {
      text: t('ask.count', { count: people.length }),
      rows: departments.map((d) => ({
        id: d,
        label: d,
        value: String(people.filter((e) => e.department === d).length),
        to: `/employees?department=${d}`,
      })),
      source: t('ask.source.people'),
    }
  }

  if (has(q, ask('urgent')) && canOpen(session, 'insights')) {
    const insights = generateInsights(people).slice(0, 3)
    if (insights.length === 0) return { text: t('dashboard.insights.empty') }
    return {
      text: t('ask.urgent', { title: renderInsight(insights[0], t, locale).title }),
      rows: insights.map((insight) => ({
        id: insight.id,
        label: renderInsight(insight, t, locale).title,
        to: canOpenPath(session, insight.to) ? insight.to : '/insights',
      })),
      link: { label: t('ask.link.insights'), to: '/insights' },
      source: t('ask.source.insights'),
    }
  }

  if (has(q, ask('help'))) return { text: t('ask.help') }
  // "สมชายเก่งอะไร": a question about a person, with a name nobody here has.
  if (q.includes('เก่งอะไร') && !q.includes('บริษัท')) return { text: t('ask.person.missing') }
  return { text: t('ask.unknown') }
}

/** Questions that are certain to have an answer for this session. */
export function suggestions({ session, locale, t }: AskContext): string[] {
  const people = visibleEmployees(session)
  if (session.role === 'Employee') {
    const me = people[0]
    return me ? [t('ask.suggest.me', { name: primaryName(me, locale) })] : []
  }
  const risk = calcWorkforceHealth(people).atRiskSkills.find((s) => s.urgent) ?? calcWorkforceHealth(people).atRiskSkills[0]
  const owner = risk && people.find((e) => e.id === risk.ownerId)
  return [
    t('ask.suggest.first'),
    ...(risk && owner ? [t('ask.suggest.replace', { name: primaryName(owner, locale), skill: risk.skillName })] : []),
    t('ask.suggest.busy'),
    ...(canOpen(session, 'recruit') ? [t('ask.suggest.hire')] : []),
  ]
}
