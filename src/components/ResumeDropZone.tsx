import { FileUp } from 'lucide-react'
import { useRef, useState } from 'react'

import { AnalysisLoader } from '@/components/ui/AnalysisLoader'
import { Button } from '@/components/ui/Button'
import { pickResumeSample, RESUME_SAMPLES } from '@/data/resumeSamples'
import type { Candidate } from '@/data/types'
import { useAnalysis } from '@/hooks/useAnalysis'
import { useToast } from '@/store/toast'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/cn'

// HR decisions are persisted by candidate id, so an id must not repeat after a
// reload resets this counter — hence the timestamp in front of it.
let nextResumeCandidateId = 1

/**
 * A simulated resume drop-zone (§ no real backend or LLM in this prototype).
 * No file is ever read — a drop, a browsed file, and the sample button all
 * funnel into the same simulated analysis, which always resolves to one of
 * resumeSamples.ts's fixed outcomes for whichever job is selected right now.
 *
 * `draw` is how many were already added for this job, so each one is a
 * different sample. Once they have all been used, nothing more can be added.
 */
export function ResumeDropZone({
  jobId,
  draw,
  onResult,
}: {
  jobId: string
  draw: number
  onResult: (candidate: Candidate) => void
}) {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const { running, run } = useAnalysis(950)

  const pushToast = useToast((s) => s.push)
  const used = draw >= RESUME_SAMPLES.filter((s) => s.targetJobId === jobId).length

  const accept = (files: FileList | null) => {
    if (!files?.length) return
    if (/\.(pdf|docx?)$/i.test(files[0].name)) analyse()
    else pushToast(t('recruit.dropzone.wrongType'))
  }

  const analyse = () => {
    if (running || used) return
    run(() => {
      const sample = pickResumeSample(jobId, draw)
      const candidate: Candidate = {
        ...sample,
        id: `cand-resume-${Date.now()}-${nextResumeCandidateId++}`,
        appliedJobId: jobId,
      }
      onResult(candidate)
    })
  }

  return (
    <div>
      {running ? (
        <AnalysisLoader message={t('recruit.dropzone.analysing')} rows={1} />
      ) : used ? (
        <p className="text-small">{t('recruit.dropzone.used')}</p>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              inputRef.current?.click()
            }
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            accept(e.dataTransfer.files)
          }}
          aria-label={t('recruit.dropzone.label')}
          className={cn(
            'cursor-pointer rounded-field border-2 border-dashed px-4 py-6 text-center transition-colors duration-150',
            dragOver ? 'border-sky bg-sky/5' : 'border-line-strong hover:border-sky',
          )}
        >
          <FileUp size={20} className="mx-auto text-haze" aria-hidden />
          <p className="mt-2 text-small font-semibold">{t('recruit.dropzone.label')}</p>
          <p className="mt-0.5 text-small text-haze">{t('recruit.dropzone.accept')}</p>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.doc,.docx"
            className="hidden"
            onChange={(e) => {
              accept(e.target.files)
              e.target.value = ''
            }}
          />
        </div>
      )}

      <div className="mt-3">
        {used ? null : (
          <Button className="w-full" onClick={analyse} disabled={running}>
            {t('recruit.dropzone.sample')}
          </Button>
        )}
        <p className="mt-3 text-small text-haze">{t('recruit.dropzone.disclaimer')}</p>
      </div>
    </div>
  )
}
