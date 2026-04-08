import { useState } from 'react'

export default function ViewerList({
  wheel, twitchStatus, twitchChannel, twitchError, msgCount, namesLoading,
  onConnect, onAdd, onRemove, onSetWeight, onClear,
  onModeChange, onCommandChange, onAddDemo, onRescan,
}) {
  const [addInput, setAddInput] = useState('')
  const [filter, setFilter] = useState('')
  const [channelInput, setChannelInput] = useState('')
  const [rescanning, setRescanning] = useState(false)

  const handleAdd = (e) => {
    e.preventDefault()
    if (!addInput.trim()) return
    onAdd(addInput.trim())
    setAddInput('')
  }

  const handleConnect = (e) => {
    e.preventDefault()
    if (channelInput.trim()) onConnect({ channel: channelInput.trim(), mode: wheel.twitchMode, command: wheel.joinCommand })
  }

  const handleRescan = () => {
    onRescan()
    setRescanning(true)
    setTimeout(() => setRescanning(false), 3000)
  }

  const filtered = filter
    ? wheel.items.filter(v => v.name.toLowerCase().includes(filter.toLowerCase()))
    : wheel.items

  const isIdle = twitchStatus === 'idle' || twitchStatus === 'error'
  const isConnecting = twitchStatus === 'connecting'
  const isConnected = twitchStatus === 'connected'

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* ── Status / connect bar ── */}
      {isIdle ? (
        <div className="p-3 border-b border-gray-700">
          <p className="text-xs text-gray-500 mb-2">Canal Twitch</p>
          <form onSubmit={handleConnect} className="flex gap-2">
            <input
              type="text"
              value={channelInput}
              onChange={e => setChannelInput(e.target.value)}
              placeholder="floppa__tv"
              className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 min-w-0"
            />
            <button
              type="submit"
              disabled={!channelInput.trim()}
              className="bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-bold px-3 py-2 rounded-lg transition flex-shrink-0"
            >
              Go
            </button>
          </form>
          {twitchError && <p className="text-red-400 text-xs mt-1">{twitchError}</p>}
        </div>
      ) : (
        <div className="px-3 py-2 border-b border-gray-700 flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
            isConnected ? 'bg-green-500' :
            isConnecting ? 'bg-yellow-400 animate-pulse' : 'bg-red-500'
          }`} />
          <span className="text-xs text-gray-300 font-medium flex-1 truncate">
            #{twitchChannel}
            {msgCount > 0 && <span className="text-gray-600 ml-1">· {msgCount} msgs</span>}
          </span>
          {/* Rescan button */}
          {isConnected && wheel.twitchMode === 'auto' && (
            <button
              onClick={handleRescan}
              disabled={rescanning}
              title="Rescanner les viewers actuels"
              className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition flex-shrink-0 ${
                rescanning
                  ? 'text-gray-600 cursor-not-allowed'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
            >
              <svg
                className={`w-3.5 h-3.5 ${rescanning ? 'animate-spin' : ''}`}
                fill="none" viewBox="0 0 24 24" stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {rescanning ? 'Scan…' : 'Rescan'}
            </button>
          )}
        </div>
      )}

      {/* ── Mode selector ── */}
      <div className="p-3 border-b border-gray-700">
        <p className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wider">Mode</p>
        <div className="flex gap-2">
          <ModeBtn
            active={wheel.twitchMode === 'auto'}
            onClick={() => onModeChange('auto')}
            icon="⚡"
            label="Automatique"
            desc="Tous les chatters"
          />
          <ModeBtn
            active={wheel.twitchMode === 'command'}
            onClick={() => onModeChange('command')}
            icon="⌨️"
            label="Commande"
            desc="Doit taper la commande"
          />
        </div>

        {wheel.twitchMode === 'command' && (
          <div className="mt-2 flex items-center gap-2 bg-gray-900 border border-gray-600 rounded-lg px-3 py-2">
            <span className="text-xs text-gray-400 flex-shrink-0">Commande :</span>
            <input
              type="text"
              value={wheel.joinCommand}
              onChange={e => onCommandChange(e.target.value)}
              placeholder="!join"
              className="flex-1 bg-transparent text-sm font-mono text-white focus:outline-none placeholder-gray-600"
            />
          </div>
        )}
      </div>

      {/* ── Items header ── */}
      <div className="p-3 border-b border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-300 uppercase tracking-wider">
            Viewers
            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${namesLoading ? 'bg-yellow-500/20 text-yellow-400' : 'bg-purple-600 text-white'}`}>
              {wheel.items.length}
            </span>
            {namesLoading && (
              <span className="flex items-center gap-1 text-yellow-400 font-normal normal-case tracking-normal">
                <svg className="animate-spin w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Chargement…
              </span>
            )}
          </span>
          {wheel.items.length > 0 && !namesLoading && (
            <button onClick={onClear} className="text-xs text-red-400 hover:text-red-300 transition">
              Vider
            </button>
          )}
        </div>

        {wheel.items.length > 6 && (
          <input
            type="text"
            value={filter}
            onChange={e => setFilter(e.target.value)}
            placeholder="Filtrer…"
            className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 mb-2"
          />
        )}

        <form onSubmit={handleAdd} className="flex gap-1.5">
          <input
            type="text"
            value={addInput}
            onChange={e => setAddInput(e.target.value)}
            placeholder="Ajouter manuellement…"
            className="flex-1 bg-gray-900 border border-gray-600 rounded px-2 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 min-w-0"
          />
          <button
            type="submit"
            disabled={!addInput.trim()}
            className="bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-xs font-bold px-2.5 py-1.5 rounded transition flex-shrink-0"
          >
            +
          </button>
        </form>
      </div>

      {/* ── Items list ── */}
      <div className="flex-1 overflow-y-auto">
        {wheel.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
            <svg className="w-10 h-10 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <div>
              <p className="text-sm text-gray-500 font-medium mb-1">Aucun viewer</p>
              <p className="text-xs text-gray-600 leading-relaxed">
                {isConnecting
                  ? 'Connexion en cours…'
                  : wheel.twitchMode === 'auto'
                  ? 'Les viewers du chat seront importés automatiquement à la connexion.'
                  : `Les viewers tapent "${wheel.joinCommand || '!join'}" dans le chat pour rejoindre.`
                }
              </p>
            </div>
            <button
              onClick={onAddDemo}
              className="text-xs text-gray-500 hover:text-gray-300 border border-gray-700 hover:border-gray-500 rounded-lg px-3 py-1.5 transition mt-1"
            >
              Ajouter des viewers de test
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="p-4 text-center text-xs text-gray-500">Aucun résultat pour "{filter}"</p>
        ) : (
          <ul className="divide-y divide-gray-700/50">
            {filtered.map(v => (
              <ViewerRow
                key={v.name}
                viewer={v}
                onRemove={onRemove}
                onSetWeight={onSetWeight}
              />
            ))}
          </ul>
        )}
      </div>

      {wheel.items.length > 0 && (
        <div className="p-2 border-t border-gray-700">
          <button
            onClick={onAddDemo}
            className="w-full text-xs text-gray-600 hover:text-gray-400 transition py-1"
          >
            + Ajouter des viewers de test
          </button>
        </div>
      )}
    </div>
  )
}

function ModeBtn({ active, onClick, icon, label, desc }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex flex-col items-start gap-0.5 px-2.5 py-2 rounded-lg border text-left transition ${
        active
          ? 'border-purple-500 bg-purple-600/20 text-white'
          : 'border-gray-600 text-gray-400 hover:border-gray-500 hover:text-gray-300'
      }`}
    >
      <span className="text-xs font-semibold">{icon} {label}</span>
      <span className="text-xs opacity-60">{desc}</span>
    </button>
  )
}

function ViewerRow({ viewer, onRemove, onSetWeight }) {
  return (
    <li className="flex items-center gap-2 px-3 py-1.5 hover:bg-gray-700/40 transition group">
      <div className="w-6 h-6 rounded-full bg-gray-700 flex-shrink-0 flex items-center justify-center text-xs font-bold text-gray-400 select-none">
        {viewer.name[0]?.toUpperCase()}
      </div>
      <span className="flex-1 text-xs font-medium text-gray-200 truncate min-w-0">{viewer.name}</span>
      <div className="flex gap-0.5 flex-shrink-0">
        {[1, 2, 3, 5].map(w => (
          <button
            key={w}
            onClick={() => onSetWeight(viewer.name, w)}
            className={`w-6 h-5 text-xs rounded font-bold transition ${
              viewer.weight === w
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700 text-gray-500 hover:bg-gray-600'
            }`}
          >
            {w}x
          </button>
        ))}
      </div>
      <button
        onClick={() => onRemove(viewer.name)}
        className="text-gray-700 hover:text-red-400 transition opacity-0 group-hover:opacity-100 flex-shrink-0"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </li>
  )
}
