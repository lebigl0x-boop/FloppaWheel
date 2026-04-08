import { useState, useEffect, useRef, useCallback } from 'react'

export default function ReminderPanel() {
  const [minutes, setMinutes] = useState(10)
  const [active, setActive] = useState(false)
  const [timeLeft, setTimeLeft] = useState(null)
  const [permDenied, setPermDenied] = useState(false)
  const intervalRef = useRef(null)
  const countdownRef = useRef(null)
  const nextAtRef = useRef(null)

  const stop = useCallback(() => {
    clearInterval(intervalRef.current)
    clearInterval(countdownRef.current)
    setActive(false)
    setTimeLeft(null)
    nextAtRef.current = null
  }, [])

  const start = useCallback(async () => {
    setPermDenied(false)

    let perm = Notification.permission
    if (perm === 'default') perm = await Notification.requestPermission()
    if (perm !== 'granted') { setPermDenied(true); return }

    const ms = minutes * 60 * 1000
    nextAtRef.current = Date.now() + ms
    setActive(true)
    setTimeLeft(ms)

    intervalRef.current = setInterval(() => {
      new Notification('🎡 TwitchWheel', {
        body: 'Relance la roue !',
        icon: '/center.png',
      })
      nextAtRef.current = Date.now() + ms
    }, ms)

    countdownRef.current = setInterval(() => {
      setTimeLeft(nextAtRef.current ? Math.max(0, nextAtRef.current - Date.now()) : 0)
    }, 500)
  }, [minutes])

  const toggle = useCallback(() => {
    if (active) stop(); else start()
  }, [active, stop, start])

  useEffect(() => () => {
    clearInterval(intervalRef.current)
    clearInterval(countdownRef.current)
  }, [])

  const fmt = (ms) => {
    if (ms === null) return '--:--'
    const s = Math.ceil(ms / 1000)
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  }

  return (
    <div className="p-3 border-t border-gray-700 flex-shrink-0">
      <p className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wider">Rappel</p>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min="1"
          max="240"
          value={minutes}
          onChange={e => setMinutes(Math.max(1, parseInt(e.target.value) || 1))}
          disabled={active}
          className="w-14 bg-gray-900 border border-gray-600 rounded px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:ring-1 focus:ring-purple-500 disabled:opacity-40"
        />
        <span className="text-xs text-gray-500 flex-shrink-0">min</span>
        <button
          onClick={toggle}
          className={`flex-1 text-xs font-bold px-3 py-1.5 rounded-lg border transition ${
            active
              ? 'bg-red-600/20 text-red-400 hover:bg-red-600/30 border-red-600/30'
              : 'bg-purple-600/20 text-purple-400 hover:bg-purple-600/30 border-purple-600/30'
          }`}
        >
          {active ? `⏸ ${fmt(timeLeft)}` : '⏰ Activer'}
        </button>
      </div>

      {active && (
        <p className="text-xs text-gray-600 mt-1.5">
          Prochaine notif dans <span className="text-gray-400 font-mono">{fmt(timeLeft)}</span>
        </p>
      )}
      {permDenied && (
        <p className="text-xs text-red-400 mt-1.5">
          Autorise les notifications dans les paramètres du navigateur.
        </p>
      )}
    </div>
  )
}
