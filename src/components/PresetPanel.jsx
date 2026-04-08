import { useState } from 'react'
import { PRESETS, CONFIG_META } from '../presets'

// ── Game color map ─────────────────────────────────────────────────────────────
const GAME_COLORS = {
  'Black Jack': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Crash':      'bg-red-500/15 text-red-400 border-red-500/30',
  'Coin Flip':  'bg-blue-500/15 text-blue-400 border-blue-500/30',
}
const GAME_DOTS = {
  'Black Jack': 'bg-emerald-400',
  'Crash':      'bg-red-400',
  'Coin Flip':  'bg-blue-400',
}

// ── Editable chip list ─────────────────────────────────────────────────────────
function SizeConfig({ label, values, onChange }) {
  const [adding, setAdding] = useState(false)
  const [input, setInput] = useState('')

  const remove = (i) => {
    if (values.length <= 1) return
    onChange(values.filter((_, idx) => idx !== i))
  }

  const confirm = () => {
    const v = input.trim()
    if (v && !values.includes(v)) onChange([...values, v])
    setInput('')
    setAdding(false)
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-500 w-28 flex-shrink-0">{label}</span>
      <div className="flex flex-wrap gap-1.5 items-center">
        {values.map((v, i) => (
          <button
            key={v + i}
            onClick={() => remove(i)}
            title="Supprimer"
            className="group flex items-center gap-1 bg-gray-700/80 hover:bg-red-900/40 border border-gray-600 hover:border-red-700/50 text-gray-300 text-xs px-2.5 py-1 rounded-full transition-all"
          >
            {v}
            <span className="text-gray-600 group-hover:text-red-400 text-[10px] leading-none transition-colors">✕</span>
          </button>
        ))}
        {adding ? (
          <form onSubmit={(e) => { e.preventDefault(); confirm() }} className="flex gap-1">
            <input
              autoFocus
              value={input}
              onChange={e => setInput(e.target.value)}
              onBlur={() => { if (!input.trim()) setAdding(false) }}
              placeholder="valeur"
              className="w-16 bg-gray-700 border border-purple-500/60 rounded-full px-2.5 py-1 text-xs text-white focus:outline-none"
            />
            <button type="submit" className="bg-purple-600 hover:bg-purple-500 text-white text-xs w-6 h-6 rounded-full transition flex items-center justify-center font-bold">
              ✓
            </button>
          </form>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="text-[11px] text-purple-400/70 hover:text-purple-300 border border-dashed border-purple-600/30 hover:border-purple-500/50 rounded-full px-2 py-0.5 transition-all"
          >
            + add
          </button>
        )}
      </div>
    </div>
  )
}

// ── Preset card ────────────────────────────────────────────────────────────────
function PresetCard({ preset, config, onConfigChange, onLaunch }) {
  const [configOpen, setConfigOpen] = useState(false)

  const configKeys = []
  Object.values(preset.subWheels).forEach(defs =>
    defs.forEach(d => { if (d.configKey && !configKeys.includes(d.configKey)) configKeys.push(d.configKey) })
  )

  return (
    <div className="rounded-2xl overflow-hidden border border-white/8" style={{ background: 'rgba(255,255,255,0.04)' }}>

      {/* ── Hero banner ── */}
      <div className="relative px-5 pt-5 pb-4" style={{
        background: 'linear-gradient(135deg, rgba(251,191,36,0.12) 0%, rgba(245,158,11,0.06) 50%, rgba(0,0,0,0) 100%)'
      }}>
        <div className="flex items-center gap-4">
          {preset.image ? (
            <img
              src={preset.image}
              alt={preset.name}
              className="w-14 h-14 rounded-2xl object-contain flex-shrink-0 shadow-lg"
              style={{ background: 'rgba(0,0,0,0.3)' }}
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-yellow-500/20 flex items-center justify-center text-3xl flex-shrink-0">
              🎰
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-white font-black text-xl tracking-tight leading-none mb-1">{preset.name}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {Object.keys(preset.subWheels).map(game => (
                <span key={game} className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${GAME_COLORS[game] || 'bg-gray-700 text-gray-300 border-gray-600'}`}>
                  {game}
                </span>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={() => onLaunch(preset.id)}
          className="mt-4 w-full py-2.5 rounded-xl font-black text-sm tracking-wide transition-all active:scale-95 text-black"
          style={{ background: 'linear-gradient(135deg, #FBBF24, #F59E0B)', boxShadow: '0 4px 20px rgba(251,191,36,0.35)' }}
        >
          🎡 Lancer la roue Solpump
        </button>
      </div>

      {/* ── Sub-wheel preview ── */}
      <div className="px-5 py-3 border-t border-white/5">
        <p className="text-[11px] text-gray-500 uppercase tracking-widest font-semibold mb-3">Roues générées</p>
        <div className="space-y-2">
          {Object.entries(preset.subWheels).map(([game, defs]) => (
            <div key={game} className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 w-24 flex-shrink-0">
                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${GAME_DOTS[game] || 'bg-gray-500'}`} />
                <span className="text-xs text-gray-400 truncate">{game}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {defs.map(d => (
                  <span key={d.name} className="text-[11px] bg-gray-800 text-gray-400 border border-gray-700 px-2 py-0.5 rounded-md">
                    {d.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Size config ── */}
      {configKeys.length > 0 && (
        <div className="border-t border-white/5">
          <button
            onClick={() => setConfigOpen(o => !o)}
            className="w-full flex items-center justify-between px-5 py-3 text-[11px] text-gray-500 hover:text-gray-300 uppercase tracking-widest font-semibold transition-colors"
          >
            <span>⚙ Configurer les sizes</span>
            <span className="text-gray-600 text-xs">{configOpen ? '▲' : '▼'}</span>
          </button>
          {configOpen && (
            <div className="px-5 pb-4 space-y-3">
              {configKeys.map(key => (
                <SizeConfig
                  key={key}
                  label={CONFIG_META[key]?.label || key}
                  values={config[key] || []}
                  onChange={vals => onConfigChange(key, vals)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main modal ─────────────────────────────────────────────────────────────────
export default function PresetPanel({ config, onConfigChange, onLaunch, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/70"
        style={{ backdropFilter: 'blur(6px)' }}
        onClick={onClose}
      />
      <div
        className="relative w-full max-w-md flex flex-col rounded-2xl overflow-hidden shadow-2xl"
        style={{
          maxHeight: 'calc(100vh - 64px)',
          background: '#1a1d23',
          border: '1px solid rgba(255,255,255,0.08)',
          animation: 'slideUp .25s cubic-bezier(.34,1.56,.64,1)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <h2 className="text-white font-black text-base tracking-tight">Presets de roues</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition text-xl leading-none"
          >×</button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-4 space-y-3">
          {PRESETS.map(preset => (
            <PresetCard
              key={preset.id}
              preset={preset}
              config={config}
              onConfigChange={onConfigChange}
              onLaunch={(id) => { onLaunch(id); onClose() }}
            />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(20px) scale(0.97); opacity: 0; }
          to   { transform: translateY(0)    scale(1);    opacity: 1; }
        }
      `}</style>
    </div>
  )
}
