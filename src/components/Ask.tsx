import { ArrowUp, ChevronRight, Eraser, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { answer, suggestions, type Answer } from '@/lib/assistant'
import { useI18n } from '@/lib/i18n'
import type { Session } from '@/lib/permissions'
import { useChat } from '@/store/chat'
import { useResumes } from '@/store/resumes'
import { useSession } from '@/store/session'

import { NumericText } from './ui/NumericText'

/**
 * The question panel. The same panel stands beside the page on a wide screen
 * and opens over it on a small one; what was asked stays while you move around.
 */
export function Ask({ onClose, onFollow }: { onClose: () => void; onFollow?: () => void }) {
  const { t, locale } = useI18n()
  const session = useSession() as unknown as Session
  const addedCandidates = useResumes((s) => s.candidates)
  const { turns, add } = useChat()
  const [draft, setDraft] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const context = { session, locale, t, addedCandidates }

  const send = (question: string) => {
    if (!question.trim()) return
    add(question.trim(), addedCandidates)
    setDraft('')
  }

  const shown = useRef(turns.length)
  useEffect(() => {
    if (turns.length > shown.current) end.current?.scrollIntoView?.({ block: 'end', behavior: 'smooth' })
    shown.current = turns.length
  }, [turns.length])

  const asked = new Set(turns.map((turn) => turn.question))
  const ideas = suggestions(context).filter((idea) => !asked.has(idea))

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center justify-between gap-2 px-5 pt-5 pb-3">
        <h2 className="text-section font-semibold">{t('ask.title')}</h2>
        <div className="flex gap-1">
          {turns.length ? (
            <button
              onClick={() => {
                useChat.setState({ turns: [] })
                field.current?.focus()
              }}
              aria-label={t('ask.clear')}
              title={t('ask.clear')}
              className="grid size-11 place-items-center rounded-full text-haze transition-colors duration-150 hover:bg-panel-raised hover:text-text"
            >
              <Eraser size={18} aria-hidden />
            </button>
          ) : null}
          <button
            onClick={onClose}
            aria-label={t('ask.close')}
            className="grid size-11 place-items-center rounded-full text-haze transition-colors duration-150 hover:bg-panel-raised hover:text-text"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
      </header>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4"
        tabIndex={turns.length ? 0 : undefined}
      >
        {turns.length === 0 ? (
          <div className="pt-6 pb-4">
            <p className="text-[1.625rem] leading-snug font-semibold text-balance">
              {t(session.role === 'Employee' ? 'ask.introSelf' : 'ask.intro')}
            </p>
            <p className="mt-2 text-small text-haze">{t('ask.introHint')}</p>
          </div>
        ) : null}

        <div role="log" aria-label={t('ask.title')} className="space-y-6">
          {turns.map((turn) => (
            <article key={turn.id} className="animate-[rise_240ms_var(--ease-out)]">
              <p className="ml-auto w-fit max-w-[85%] rounded-[1.25rem] rounded-br-md bg-brand px-4 py-2.5 text-small text-on-brand">
                <span className="sr-only">{t('ask.you')} </span>
                {turn.question}
              </p>
              <Reply
                answer={answer(turn.question, { ...context, addedCandidates: turn.addedCandidates })}
                onFollow={onFollow}
              />
            </article>
          ))}
        </div>

        {ideas.length ? (
          <ul className={turns.length ? 'mt-6 flex flex-wrap gap-2' : 'flex flex-col items-start gap-2'}>
            {ideas.slice(0, turns.length ? 3 : 4).map((idea) => (
              <li key={idea}>
                <button
                  onClick={() => {
                    send(idea)
                    field.current?.focus({ preventScroll: true })
                  }}
                  className="min-h-11 rounded-[1.25rem] bg-panel-raised px-4 py-2 text-left text-small leading-snug transition-[background-color,scale] duration-150 hover:bg-line active:scale-[0.97]"
                >
                  {idea}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div ref={end} />
      </div>

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          send(draft)
        }}
        className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div className="focus-ring-within flex items-center gap-2 rounded-full border border-line-strong bg-panel py-1 pr-1 pl-5 transition-[border-color,box-shadow] duration-150">
          <input
            id="ask-field"
            ref={field}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={t('ask.placeholder')}
            placeholder={t('ask.placeholder')}
            enterKeyHint="send"
            autoComplete="off"
            maxLength={200}
            className="h-11 min-w-0 flex-1 bg-transparent text-small outline-none placeholder:text-haze"
          />
          <button
            type="submit"
            aria-label={t('ask.send')}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-signal text-on-signal transition-[opacity,scale] duration-150 hover:opacity-90 active:scale-95"
          >
            <ArrowUp size={20} aria-hidden />
          </button>
        </div>
        <p className="mt-2 px-2 text-center text-micro text-haze">{t('ask.note')}</p>
      </form>
    </div>
  )
}

function Reply({ answer, onFollow }: { answer: Answer; onFollow?: () => void }) {
  return (
    <div className="mt-4">
      <p className="text-body leading-relaxed">
        <NumericText>{answer.text}</NumericText>
      </p>
      {answer.rows?.length ? (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {answer.rows.map((row) => {
            const content = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block text-small leading-snug font-semibold">
                    <NumericText>{row.label}</NumericText>
                  </span>
                  {row.note ? (
                    <span className={`block text-micro ${row.warn ? 'text-warn' : 'text-haze'}`}>
                      <NumericText>{row.note}</NumericText>
                    </span>
                  ) : null}
                </span>
                {row.value ? <span className="num text-body font-semibold">{row.value}</span> : null}
                {row.to ? <ChevronRight size={16} aria-hidden className="shrink-0 text-haze" /> : null}
              </>
            )
            return (
              <li key={row.id}>
                {row.to ? (
                  <Link
                    to={row.to}
                    onClick={onFollow}
                    className="-mx-2 flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-panel-raised"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex min-h-12 items-center gap-3 py-2">{content}</div>
                )}
              </li>
            )
          })}
        </ul>
      ) : null}
      {answer.source ? <p className="mt-2 text-micro text-haze">{answer.source}</p> : null}
      {answer.link ? (
        <Link
          to={answer.link.to}
          onClick={onFollow}
          className="mt-3 inline-flex min-h-11 items-center rounded-full bg-signal px-5 text-small font-semibold text-on-signal transition-opacity duration-150 hover:opacity-90"
        >
          {answer.link.label}
        </Link>
      ) : null}
    </div>
  )
}
