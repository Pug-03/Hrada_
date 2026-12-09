import { Compass, Moon, RotateCcw, Settings2, Sun } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import { useT } from '@/lib/i18n'
import { menuEdge } from '@/lib/menuEdge'
import { resetDemo } from '@/store/demo'
import { GUIDE_STEPS, useGuide } from '@/store/guide'
import { useSession } from '@/store/session'
import { switchTheme, useTheme } from '@/store/theme'

import { Button } from './ui/Button'
import { Menu } from './ui/Dialog'

/** What is needed now and then: theme, the tour, and clearing up for the next visitor. */
export function MoreMenu() {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  // Cancelling returns the keyboard to the item that asked.
  const [cancelled, setCancelled] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  // The tour visits screens only HR can open.
  const canTour = useSession((s) => s.isGuest && s.role === 'HR')
  const theme = useTheme((s) => s.theme)
  const navigate = useNavigate()
  const t = useT()

  const close = () => {
    setOpen(false)
    setAsking(false)
    setCancelled(false)
  }

  return (
    <>
      <button
        ref={button}
        onClick={() => {
          menuEdge(button.current)
          setOpen(true)
        }}
        aria-label={t('menu.more')}
        aria-haspopup="dialog"
        className="grid size-11 shrink-0 place-items-center rounded-full text-haze transition-colors duration-150 hover:bg-panel-raised hover:text-text"
      >
        <Settings2 size={20} aria-hidden />
      </button>
      <Menu open={open} onClose={close} label={t('menu.more')}>
        {asking ? (
          <div className="p-3" role="alertdialog" aria-label={t('reset.button')}>
            <p className="text-body leading-relaxed">{t('reset.ask')}</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button autoFocus variant="ghost" onClick={() => {
                setAsking(false)
                setCancelled(true)
              }}>
                {t('reset.cancel')}
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  close()
                  navigate('/')
                  resetDemo()
                }}
              >
                {t('reset.confirm')}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <Item
              icon={theme === 'light' ? <Moon size={18} aria-hidden /> : <Sun size={18} aria-hidden />}
              onClick={() => switchTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {t(theme === 'light' ? 'theme.toDark' : 'theme.toLight')}
            </Item>
            {canTour ? (
              <Item
                icon={<Compass size={18} aria-hidden />}
                onClick={() => {
                  close()
                  useGuide.getState().start()
                  navigate(GUIDE_STEPS[0])
                }}
              >
                {t('guide.show')}
              </Item>
            ) : null}
            <Item autoFocus={cancelled} icon={<RotateCcw size={18} aria-hidden />} onClick={() => setAsking(true)}>
              {t('reset.button')}
            </Item>
          </>
        )}
      </Menu>
    </>
  )
}

function Item({
  icon,
  onClick,
  autoFocus,
  children,
}: {
  icon: ReactNode
  onClick: () => void
  autoFocus?: boolean
  children: ReactNode
}) {
  return (
    <button
      autoFocus={autoFocus}
      onClick={onClick}
      className="flex min-h-12 w-full items-center gap-3 rounded-field px-4 text-left text-body transition-colors duration-150 hover:bg-panel-raised"
    >
      <span className="text-haze">{icon}</span>
      {children}
    </button>
  )
}
