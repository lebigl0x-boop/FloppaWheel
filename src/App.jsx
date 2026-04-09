import { useState, useRef, useCallback, useEffect } from 'react'
import SpinningWheel from './components/SpinningWheel'
import ViewerList from './components/ViewerList'
import FreeWheelPanel from './components/FreeWheelPanel'
import WheelTabs from './components/WheelTabs'
import WinnerPopup from './components/WinnerPopup'
import SetupScreen from './components/SetupScreen'
import ReminderPanel from './components/ReminderPanel'
import PresetPanel from './components/PresetPanel'
import MemeWheelPanel from './components/MemeWheelPanel'
import { PRESETS, DEFAULT_PRESET_CONFIG } from './presets'

const BOTS = new Set([
  'nightbot', 'streamelements', 'moobot', 'fossabot', 'streamlabs',
  'commanderroot', 'wizebot', 'coebot', 'deepbot', 'serybot',
  'phantombot', 'xanbot', 'botrix', 'soundalerts', 'pretzelrocks',
  'anotherttvviewer', 'kofistreambot', 'streakalerts', 'warpworld',
  'stay_hydrated_bot', 'timemachinebot', 'logviewer', 'supibot',
  'streamholics', 'pepelaugh', 'electricallongboard', 'pokemoncommunitygame',
  'dixpermit', 'ohbot', 'produhktivity', 'streamstickers',
])

function parseChannel(input) {
  const trimmed = input.trim()
  const match = trimmed.match(/(?:https?:\/\/)?(?:www\.)?twitch\.tv\/([a-z0-9_]+)/i)
  if (match) return match[1].toLowerCase()
  if (/^[a-z0-9_]+$/i.test(trimmed)) return trimmed.toLowerCase()
  return null
}

const genId = () => `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

function makeTwitchWheel() {
  return {
    id: genId(),
    name: 'Chat Twitch',
    type: 'twitch',
    items: [],
    twitchMode: 'auto',
    joinCommand: '!join',
    winHistory: [],
  }
}

function makeFreeWheel() {
  return {
    id: genId(),
    name: 'Roue Libre',
    type: 'free',
    freeText: '',
    items: [],
    winHistory: [],
  }
}

function makeMemeWheel() {
  return {
    id: genId(),
    name: 'Memecoins',
    type: 'memecoin',
    items: [],
    memeCount: 20,
    winHistory: [],
  }
}

function parseFreeItems(text) {
  const seen = new Set()
  return text
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0 && !seen.has(l) && seen.add(l))
    .map(name => ({ name, weight: 1 }))
}

const DEMO_NAMES = [
  'xQcOW', 'Pokimane', 'HasanAbi', 'Ludwig', 'Sodapoppin',
  'Mizkif', 'Asmongold', 'Shroud', 'DrLupo', 'Disguised_Toast',
  'Myth', 'TimTheTatman', 'Lirik', 'Forsen', 'Ninja',
]

// ─── LocalStorage persistence ────────────────────────────────────────────────
const STORAGE_KEY = 'twitchwheel_v1'

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return null
}

function saveToDisk(wheels, activeId, presetConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ wheels, activeId, presetConfig }))
  } catch {}
}

const _saved = loadSaved()
const _firstWheel = makeTwitchWheel()

export default function App() {
  const [wheels, setWheels] = useState(() => _saved?.wheels || [_firstWheel])
  const [activeId, setActiveId] = useState(() => _saved?.activeId || _firstWheel.id)

  // Shared Twitch connection state
  const [tStatus, setTStatus] = useState('idle') // idle|connecting|connected|error|disconnected
  const [tChannel, setTChannel] = useState('')
  const [tError, setTError] = useState('')
  const [msgCount, setMsgCount] = useState(0)

  const [winner, setWinner] = useState(null) // { wheelId, name, presetId }
  const [namesLoading, setNamesLoading] = useState(false)
  const [presetConfig, setPresetConfig] = useState(
    () => _saved?.presetConfig || DEFAULT_PRESET_CONFIG
  )
  const [showPresets, setShowPresets] = useState(false)
  // { game: 'Black Jack', sessionId, results: { 'Nb Table': '3', ... }, totalWheels: N }
  const [presetSession, setPresetSession] = useState(null)
  const [resultsModalOpen, setResultsModalOpen] = useState(false)

  const clientRef = useRef(null)
  const spinFnsRef = useRef({})   // { wheelId: spinFn }
  const namesTimerRef = useRef(null)
  const namesMaxTimerRef = useRef(null)

  const activeWheel = wheels.find(w => w.id === activeId) || wheels[0]

  // ─── Wheel management ───────────────────────────────────────────────────────
  const updateWheel = useCallback((id, patch) =>
    setWheels(prev => prev.map(w => w.id === id ? { ...w, ...patch } : w)), [])

  const addWheel = useCallback((type) => {
    const w = type === 'memecoin' ? makeMemeWheel() : type === 'free' ? makeFreeWheel() : makeTwitchWheel()
    setWheels(prev => [...prev, w])
    setActiveId(w.id)
  }, [])

  const removeWheel = useCallback((id) => {
    setWheels(prev => {
      if (prev.length <= 1) return prev
      const next = prev.filter(w => w.id !== id)
      setActiveId(cur => cur === id ? next[next.length - 1].id : cur)
      return next
    })
  }, [])

  // ─── Per-wheel item actions ──────────────────────────────────────────────────
  const addItem = useCallback((wheelId, name) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setWheels(prev => prev.map(w => {
      if (w.id !== wheelId) return w
      if (w.items.some(i => i.name.toLowerCase() === trimmed.toLowerCase())) return w
      return { ...w, items: [...w.items, { name: trimmed, weight: 1 }] }
    }))
  }, [])

  const removeItem = useCallback((wheelId, name) =>
    setWheels(prev => prev.map(w =>
      w.id !== wheelId ? w : { ...w, items: w.items.filter(i => i.name !== name) }
    )), [])

  const setItemWeight = useCallback((wheelId, name, weight) =>
    setWheels(prev => prev.map(w =>
      w.id !== wheelId ? w : { ...w, items: w.items.map(i => i.name === name ? { ...i, weight } : i) }
    )), [])

  const clearItems = useCallback((wheelId) =>
    setWheels(prev => prev.map(w =>
      w.id !== wheelId ? w : { ...w, items: [] }
    )), [])

  const setFreeText = useCallback((wheelId, text, configKey) => {
    setWheels(prev => prev.map(w =>
      w.id !== wheelId ? w : { ...w, freeText: text, items: parseFreeItems(text) }
    ))
    if (configKey) {
      const newVals = parseFreeItems(text).map(i => i.name)
      setPresetConfig(cfg => ({ ...cfg, [configKey]: newVals }))
    }
  }, [])

  const renameWheel = useCallback((id, name) => {
    if (name.trim()) updateWheel(id, { name: name.trim() })
  }, [updateWheel])

  const addDemoViewers = useCallback((wheelId) => {
    const picked = [...DEMO_NAMES].sort(() => Math.random() - 0.5).slice(0, 10)
    picked.forEach(name => addItem(wheelId, name))
  }, [addItem])

  // ─── Autosave to localStorage ────────────────────────────────────────────────
  useEffect(() => {
    saveToDisk(wheels, activeId, presetConfig)
  }, [wheels, activeId, presetConfig])

  // ─── Preset actions ──────────────────────────────────────────────────────────
  const updatePresetConfig = useCallback((key, vals) => {
    setPresetConfig(prev => ({ ...prev, [key]: vals }))
  }, [])

  const launchPreset = useCallback((presetId) => {
    const preset = PRESETS.find(p => p.id === presetId)
    if (!preset) return
    const masterWheel = {
      id: genId(),
      name: preset.name,
      type: 'free',
      freeText: preset.masterItems.join('\n'),
      items: preset.masterItems.map(name => ({ name, weight: 1 })),
      winHistory: [],
      presetId,
    }
    setWheels([masterWheel])
    setActiveId(masterWheel.id)
    setPresetSession(null)
    setResultsModalOpen(false)
  }, [])

  const generateSubWheels = useCallback((presetId, gameName) => {
    const preset = PRESETS.find(p => p.id === presetId)
    if (!preset) return
    const defs = preset.subWheels[gameName]
    if (!defs) return
    const sessionId = genId()
    setPresetConfig(cfg => {
      const newWheels = defs.map(def => ({
        id: genId(),
        name: def.name,
        type: 'free',
        freeText: (def.configKey ? cfg[def.configKey] : def.items).join('\n'),
        items: (def.configKey ? cfg[def.configKey] : def.items).map(n => ({ name: n, weight: 1 })),
        winHistory: [],
        presetSessionId: sessionId,
        configKey: def.configKey || null,
      }))
      setWheels(newWheels)
      setActiveId(newWheels[0].id)
      setWinner(null)
      setResultsModalOpen(false)
      setPresetSession({ game: gameName, sessionId, results: {}, totalWheels: defs.length })
      return cfg
    })
  }, [])

  // ─── Rescan: re-request NAMES from IRC on demand ─────────────────────────────
  const rescan = useCallback(() => {
    const client = clientRef.current
    if (!client || !tChannel) return
    try {
      setNamesLoading(true)
      clearTimeout(namesTimerRef.current)
      clearTimeout(namesMaxTimerRef.current)
      namesMaxTimerRef.current = setTimeout(() => setNamesLoading(false), 25000)
      const ch = tChannel
      const sendR = () => { try { client.raw(`NAMES #${ch}`) } catch {} }
      sendR()
      setTimeout(sendR, 4000)
    } catch {}
  }, [tChannel])

  // ─── Twitch IRC connection ───────────────────────────────────────────────────
  // Called from SetupScreen with { channel, mode, command }
  const connect = useCallback(async ({ channel: raw, mode, command }) => {
    const channelName = parseChannel(raw)
    if (!channelName) { setTError('Nom de canal invalide.'); setTStatus('error'); return }

    if (clientRef.current) { try { await clientRef.current.disconnect() } catch {} clientRef.current = null }

    setTStatus('connecting')
    setTChannel(channelName)
    setTError('')
    setMsgCount(0)
    setNamesLoading(false)
    clearTimeout(namesTimerRef.current)
    clearTimeout(namesMaxTimerRef.current)

    // Reset Twitch wheels and apply chosen mode
    setWheels(prev => prev.map(w =>
      w.type === 'twitch'
        ? { ...w, items: [], twitchMode: mode, joinCommand: command }
        : w
    ))

    try {
      const tmi = await import('tmi.js')
      const Client = tmi.default?.Client || tmi.Client
      const client = new Client({ connection: { reconnect: true, secure: true }, channels: [channelName] })
      clientRef.current = client

      // Helper: add a list of IRC nicks to all auto-mode Twitch wheels
      // Strips IRC mode prefixes (@, +, %, ~) that Twitch sends for mods/VIPs
      const addNicksToAutoWheels = (nicks) => {
        const clean = nicks
          .map(u => u.replace(/^[@+%~]+/, '').trim()) // strip @mod, +vip prefixes
          .filter(u => u.length > 0 && !BOTS.has(u.toLowerCase()))
        if (!clean.length) return
        setWheels(prev => prev.map(wheel => {
          if (wheel.type !== 'twitch' || wheel.twitchMode !== 'auto') return wheel
          const existing = new Set(wheel.items.map(i => i.name.toLowerCase()))
          const toAdd = clean
            .filter(u => !existing.has(u.toLowerCase()))
            .map(u => ({ name: u, weight: 1 }))
          return toAdd.length ? { ...wheel, items: [...wheel.items, ...toAdd] } : wheel
        }))
      }

      // Pre-populate from IRC NAMES snapshot (353 messages — no chat needed)
      // Twitch sends multiple batches; each fires a separate 'names' event
      client.on('names', (_ch, usernames) => {
        addNicksToAutoWheels(usernames)
        // Debounce: done when no new NAMES batch for 5s
        clearTimeout(namesTimerRef.current)
        namesTimerRef.current = setTimeout(() => {
          setNamesLoading(false)
          clearTimeout(namesMaxTimerRef.current)
        }, 5000)
      })

      // Also capture users who open the chat AFTER we connect (IRC JOIN messages)
      // Twitch sends JOIN for each user entering the chat room
      client.on('join', (_ch, nick, self) => {
        if (self) return
        addNicksToAutoWheels([nick])
      })

      // Route each message to the appropriate Twitch wheels
      client.on('message', (_ch, tags, message, _self) => {
        const username = tags['display-name'] || tags.username
        if (!username || BOTS.has(username.toLowerCase())) return
        setMsgCount(c => c + 1)
        setWheels(prev => prev.map(wheel => {
          if (wheel.type !== 'twitch') return wheel
          if (wheel.items.some(i => i.name.toLowerCase() === username.toLowerCase())) return wheel
          if (wheel.twitchMode === 'auto') {
            // Also add late-joiners who start chatting
            return { ...wheel, items: [...wheel.items, { name: username, weight: 1 }] }
          }
          if (wheel.twitchMode === 'command') {
            const cmd = (wheel.joinCommand || '!join').toLowerCase().trim()
            if (message.toLowerCase().trim() === cmd) {
              return { ...wheel, items: [...wheel.items, { name: username, weight: 1 }] }
            }
          }
          return wheel
        }))
      })

      client.on('connected', () => {
        setTStatus('connected')
        setNamesLoading(true)
        namesMaxTimerRef.current = setTimeout(() => setNamesLoading(false), 25000)

        // Twitch IRC ignores NAMES requests sent too early (channel JOIN not yet processed).
        // We fire multiple attempts at growing delays — whichever Twitch responds to first
        // will trigger the debounce chain and capture all batches.
        // Duplicate nicks are deduped by addNicksToAutoWheels so this is safe.
        const sendNames = () => { try { client.raw(`NAMES #${channelName}`) } catch {} }
        setTimeout(sendNames, 1500)
        setTimeout(sendNames, 5000)
        setTimeout(sendNames, 11000)
      })
      client.on('disconnected', (r) => { setTStatus('disconnected'); setTError(r || '') })
      await client.connect()
    } catch (err) {
      setTStatus('error')
      setTError(err?.message || 'Connexion impossible.')
    }
  }, [])

  const disconnect = useCallback(async () => {
    if (clientRef.current) { try { await clientRef.current.disconnect() } catch {} clientRef.current = null }
    clearTimeout(namesTimerRef.current)
    clearTimeout(namesMaxTimerRef.current)
    setNamesLoading(false)
    setTStatus('idle')
    setTChannel('')
    setTError('')
    setWheels(prev => prev.map(w => w.type === 'twitch' ? { ...w, items: [] } : w))
  }, [])

  // ─── Winner logic ────────────────────────────────────────────────────────────
  const onWinner = useCallback((wheelId, name, presetId, wheelName, presetSessionId) => {
    // Always record in history
    setWheels(prev => {
      const wheel = prev.find(w => w.id === wheelId)
      const fullAddress = wheel?.memeAddresses?.[name] || null
      const updated = prev.map(w =>
        w.id !== wheelId ? w : { ...w, winHistory: [name, ...w.winHistory].slice(0, 10) }
      )
      if (presetSessionId) {
        setPresetSession(ps =>
          ps ? { ...ps, results: { ...ps.results, [wheelName]: name } } : null
        )
      } else {
        setWinner({ wheelId, name, presetId: presetId || null, fullAddress })
      }
      return updated
    })
  }, [])

  const spinAll = useCallback(() => {
    Object.values(spinFnsRef.current).forEach(fn => fn?.())
  }, [])

  // Auto-open results modal when all sub-wheels have a result
  useEffect(() => {
    if (
      presetSession &&
      presetSession.totalWheels &&
      Object.keys(presetSession.results).length >= presetSession.totalWheels
    ) {
      setResultsModalOpen(true)
    }
  }, [presetSession])

  const setMemeItems = useCallback((wheelId, items) => {
    setWheels(prev => prev.map(w =>
      w.id !== wheelId ? w : { ...w, items: items.map(name => ({ name, weight: 1 })) }
    ))
  }, [])

  const setMemeAddresses = useCallback((wheelId, addressMap) => {
    setWheels(prev => prev.map(w =>
      w.id !== wheelId ? w : { ...w, memeAddresses: addressMap }
    ))
  }, [])

  const setMemeCount = useCallback((wheelId, count) => {
    setWheels(prev => prev.map(w =>
      w.id !== wheelId ? w : { ...w, memeCount: count }
    ))
  }, [])

  const handleClose = useCallback(() => setWinner(null), [])

  const handleRemoveWinner = useCallback(() => {
    if (winner) { removeItem(winner.wheelId, winner.name); setWinner(null) }
  }, [winner, removeItem])

  const handleRemoveAndSpin = useCallback(() => {
    if (!winner) return
    const { wheelId } = winner
    removeItem(wheelId, winner.name)
    setWinner(null)
    setTimeout(() => spinFnsRef.current[wheelId]?.(), 80)
  }, [winner, removeItem])

  // ─── Render ──────────────────────────────────────────────────────────────────
  // Show setup only on first ever visit (no saved state) and not yet connected
  const showSetup = !_saved && (tStatus === 'idle' || tStatus === 'error')

  if (showSetup) {
    return (
      <SetupScreen
        onLaunch={connect}
        status={tStatus}
        errorMsg={tError}
      />
    )
  }

  const showTopBadge = tStatus === 'connected' || tStatus === 'connecting' || tStatus === 'disconnected'

  return (
    <div className="flex flex-col bg-gray-900 text-white" style={{ height: '100vh' }}>
      {/* ── Top bar ── */}
      <div className="h-12 bg-gray-800 border-b border-gray-700 flex items-center px-4 gap-3 flex-shrink-0">
        <span className="text-purple-400 font-black text-lg tracking-tight flex-shrink-0">🎡 TwitchWheel</span>

        <button
          onClick={() => setShowPresets(true)}
          className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg border border-yellow-500/30 bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 hover:border-yellow-500/50 transition-all flex-shrink-0"
        >
          <img src="/logo-favicon.png" alt="" className="w-4 h-4 rounded object-contain" />
          Presets
        </button>

        <WheelTabs
          wheels={wheels}
          activeId={activeId}
          onSelect={setActiveId}
          onAdd={addWheel}
          onRemove={removeWheel}
          onRename={renameWheel}
        />

        {showTopBadge && (
          <div className="ml-auto flex items-center gap-2 flex-shrink-0">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
              tStatus === 'connected' ? 'bg-green-500' :
              tStatus === 'connecting' ? 'bg-yellow-400 animate-pulse' : 'bg-red-500'
            }`} />
            <span className="text-xs text-gray-300 font-medium">#{tChannel}</span>
            {tStatus === 'disconnected' && (
              <button
                onClick={() => connect({ channel: tChannel, mode: activeWheel.twitchMode, command: activeWheel.joinCommand })}
                className="text-xs text-purple-400 hover:text-purple-300 font-medium"
              >
                Reconnecter
              </button>
            )}
            <button onClick={disconnect} className="text-xs text-gray-500 hover:text-white">Déconnecter</button>
          </div>
        )}
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Wheel canvas area */}
        <div className="flex-1 flex flex-col items-center p-4 gap-4 overflow-auto">

          {/* All wheels in a row */}
          <div className="flex gap-4 w-full justify-center flex-wrap items-start">
            {wheels.map(wheel => {
              const maxW = wheels.length === 1 ? 520 : wheels.length === 2 ? 420 : 300
              return (
                <div
                  key={wheel.id}
                  onClick={() => setActiveId(wheel.id)}
                  className={`flex flex-col items-center gap-2 cursor-pointer rounded-2xl p-2 transition ring-2 ${
                    wheel.id === activeId ? 'ring-purple-500' : 'ring-transparent hover:ring-gray-700'
                  }`}
                  style={{ width: maxW, flexShrink: 0 }}
                >
                  {/* Wheel name */}
                  <div className="flex items-center justify-center gap-1.5 w-full px-2">
                    <span className="text-sm font-bold text-gray-100 tracking-wide truncate">{wheel.name}</span>
                  </div>

                  <SpinningWheel
                    key={wheel.id}
                    items={wheel.items}
                    onWinner={(name) => onWinner(wheel.id, name, wheel.presetId, wheel.name, wheel.presetSessionId)}
                    onRegisterSpin={(fn) => { spinFnsRef.current[wheel.id] = fn }}
                  />

                  {wheel.winHistory.length > 0 && (
                    <div className="w-full px-1">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Derniers gagnants</p>
                      <div className="flex flex-wrap gap-1.5">
                        {wheel.winHistory.map((w, i) => (
                          <span key={i} className="bg-gray-800 border border-gray-700 text-yellow-400 text-xs px-2.5 py-0.5 rounded-full font-medium">
                            {i === 0 ? '🏆 ' : ''}{w}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Preset session results */}
          {presetSession && Object.keys(presetSession.results).length > 0 && (
            <div
              className="w-full flex-shrink-0 rounded-2xl overflow-hidden shadow-xl"
              style={{
                maxWidth: 340,
                background: 'linear-gradient(135deg, #1a1d23 0%, #1f2128 100%)',
                border: '1px solid rgba(251,191,36,0.2)',
                boxShadow: '0 0 40px rgba(251,191,36,0.08)',
              }}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ background: 'linear-gradient(135deg, rgba(251,191,36,0.15), rgba(245,158,11,0.05))' }}
              >
                <div className="flex items-center gap-2.5">
                  <img src="/logo-favicon.png" alt="" className="w-6 h-6 rounded-lg object-contain" />
                  <div>
                    <p className="text-xs text-yellow-400/60 uppercase tracking-widest font-semibold leading-none mb-0.5">Résultat</p>
                    <p className="text-sm font-black text-white leading-none">{presetSession.game}</p>
                  </div>
                </div>
                <button
                  onClick={() => setPresetSession(null)}
                  className="w-6 h-6 flex items-center justify-center rounded-full text-gray-600 hover:text-gray-300 hover:bg-white/10 transition text-base leading-none"
                >×</button>
              </div>

              {/* Results rows */}
              <div className="px-4 py-3 space-y-2.5">
                {Object.entries(presetSession.results).map(([wName, result]) => (
                  <div key={wName} className="flex items-center justify-between gap-3">
                    <span className="text-xs text-gray-500 font-medium">{wName}</span>
                    <span
                      className="text-sm font-black text-white px-3 py-1 rounded-xl"
                      style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.25)' }}
                    >
                      {result}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Spin All button — only visible when multiple wheels */}
          {wheels.length > 1 && (
            <button
              onClick={spinAll}
              className="px-12 py-3 bg-yellow-500 hover:bg-yellow-400 active:scale-95 text-black font-black text-lg rounded-full uppercase tracking-widest transition-all shadow-xl shadow-yellow-500/30"
            >
              ⚡ Spin All !
            </button>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-80 xl:w-96 bg-gray-800 border-l border-gray-700 flex flex-col overflow-hidden flex-shrink-0">
          <div className="flex flex-col flex-1 overflow-hidden">
          {activeWheel.type === 'twitch' ? (
            <ViewerList
              wheel={activeWheel}
              twitchStatus={tStatus}
              twitchChannel={tChannel}
              twitchError={tError}
              msgCount={msgCount}
              namesLoading={namesLoading}
              onConnect={connect}
              onAdd={(name) => addItem(activeWheel.id, name)}
              onRemove={(name) => removeItem(activeWheel.id, name)}
              onSetWeight={(name, w) => setItemWeight(activeWheel.id, name, w)}
              onClear={() => clearItems(activeWheel.id)}
              onModeChange={(mode) => updateWheel(activeWheel.id, { twitchMode: mode })}
              onCommandChange={(cmd) => updateWheel(activeWheel.id, { joinCommand: cmd })}
              onAddDemo={() => addDemoViewers(activeWheel.id)}
              onRescan={rescan}
            />
          ) : activeWheel.type === 'memecoin' ? (
            <MemeWheelPanel
              wheel={activeWheel}
              onItemsChange={(items) => setMemeItems(activeWheel.id, items)}
              onCountChange={(count) => setMemeCount(activeWheel.id, count)}
              onAddressMapChange={(map) => setMemeAddresses(activeWheel.id, map)}
            />
          ) : (
            <FreeWheelPanel
              wheel={activeWheel}
              onTextChange={(text) => setFreeText(activeWheel.id, text, activeWheel.configKey)}
              onNameChange={(name) => updateWheel(activeWheel.id, { name })}
            />
          )}
          </div>
          <ReminderPanel />
        </div>
      </div>

      {winner && (
        <WinnerPopup
          winner={winner.name}
          fullAddress={winner.fullAddress || null}
          onClose={handleClose}
          onRemoveWinner={handleRemoveWinner}
          onRemoveAndSpinAgain={handleRemoveAndSpin}
          presetGame={winner.presetId ? winner.name : null}
          onGenerateSubWheels={winner.presetId ? () => generateSubWheels(winner.presetId, winner.name) : null}
        />
      )}

      {showPresets && (
        <PresetPanel
          config={presetConfig}
          onConfigChange={updatePresetConfig}
          onLaunch={launchPreset}
          onClose={() => setShowPresets(false)}
        />
      )}

      {/* ── Preset results modal ── */}
      {resultsModalOpen && presetSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}
          onClick={() => setResultsModalOpen(false)}
        >
          <div
            className="relative overflow-hidden rounded-2xl shadow-2xl"
            style={{
              maxWidth: 360, width: '100%',
              background: '#1a1d23',
              border: '1px solid rgba(251,191,36,0.25)',
              animation: 'popIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4"
              style={{
                background: 'linear-gradient(135deg, rgba(251,191,36,0.18), rgba(245,158,11,0.05))',
                borderBottom: '1px solid rgba(251,191,36,0.15)',
              }}
            >
              <div className="flex items-center gap-3">
                <img
                  src="/logo-favicon.png" alt=""
                  className="w-9 h-9 rounded-xl object-contain shadow-lg"
                  style={{ background: 'rgba(0,0,0,0.3)' }}
                />
                <div>
                  <p className="text-[10px] text-yellow-400/60 uppercase tracking-widest font-semibold leading-none mb-0.5">Résultats</p>
                  <p className="text-base font-black text-white leading-none">{presetSession.game}</p>
                </div>
              </div>
              <button
                onClick={() => setResultsModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition text-xl leading-none"
              >×</button>
            </div>

            {/* Results rows */}
            <div className="px-5 py-5 space-y-3">
              {Object.entries(presetSession.results).map(([wName, result]) => (
                <div key={wName} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-400 font-medium">{wName}</span>
                  <span
                    className="text-base font-black text-white px-4 py-1.5 rounded-xl"
                    style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.25)' }}
                  >
                    {result}
                  </span>
                </div>
              ))}
            </div>

            {/* Close button */}
            <div className="px-5 pb-5">
              <button
                onClick={() => setResultsModalOpen(false)}
                className="w-full py-2.5 rounded-xl font-black text-sm transition-all active:scale-95 text-black"
                style={{ background: 'linear-gradient(135deg, #FBBF24, #F59E0B)', boxShadow: '0 4px 20px rgba(251,191,36,0.3)' }}
              >
                Fermer
              </button>
            </div>
          </div>

          <style>{`@keyframes popIn { from { transform: scale(0.85); opacity: 0; } to { transform: scale(1); opacity: 1; } }`}</style>
        </div>
      )}
    </div>
  )
}
