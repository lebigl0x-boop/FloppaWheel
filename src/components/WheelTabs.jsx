import { useState, useRef } from 'react'

export default function WheelTabs({ wheels, activeId, onSelect, onAdd, onRemove, onRename }) {
  const [showMenu, setShowMenu] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editVal, setEditVal] = useState('')
  const inputRef = useRef(null)
  const addBtnRef = useRef(null)

  const startEdit = (wheel, e) => {
    e.stopPropagation()
    setEditingId(wheel.id)
    setEditVal(wheel.name)
    setTimeout(() => inputRef.current?.select(), 0)
  }

  const commitEdit = () => {
    if (editingId && editVal.trim()) onRename(editingId, editVal.trim())
    setEditingId(null)
  }

  return (
    <div className="flex items-center gap-1 flex-1 min-w-0">
      {/* Scrollable tabs */}
      <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto hide-scrollbar">
        {wheels.map(wheel => (
          <div key={wheel.id} className="relative flex-shrink-0 group">
            {editingId === wheel.id ? (
              /* Inline rename input */
              <input
                ref={inputRef}
                value={editVal}
                onChange={e => setEditVal(e.target.value)}
                onBlur={commitEdit}
                onKeyDown={e => {
                  if (e.key === 'Enter') commitEdit()
                  if (e.key === 'Escape') setEditingId(null)
                }}
                onClick={e => e.stopPropagation()}
                className="px-2 py-0.5 rounded-md text-sm font-medium bg-gray-600 text-white border border-purple-500 focus:outline-none"
                style={{ width: Math.max(80, editVal.length * 8 + 24) }}
              />
            ) : (
              <button
                onClick={() => onSelect(wheel.id)}
                onDoubleClick={(e) => startEdit(wheel, e)}
                title="Double-clic pour renommer"
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-sm font-medium transition whitespace-nowrap ${
                  wheel.id === activeId
                    ? 'bg-gray-700 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                <span>{wheel.type === 'twitch' ? '📡' : wheel.type === 'memecoin' ? '🪙' : '✏️'}</span>
                <span className="max-w-[110px] truncate">{wheel.name}</span>
                {/* Pencil icon on hover for rename */}
                <span
                  onClick={(e) => startEdit(wheel, e)}
                  className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-gray-200 transition ml-0.5 cursor-text"
                  title="Renommer"
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </span>
              </button>
            )}

            {wheels.length > 1 && editingId !== wheel.id && (
              <button
                onClick={(e) => { e.stopPropagation(); onRemove(wheel.id) }}
                className="absolute -top-1 -right-1 w-4 h-4 bg-gray-600 hover:bg-red-600 rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition z-10"
                title="Supprimer"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Add button — outside overflow container */}
      <div className="flex-shrink-0">
        <button
          ref={addBtnRef}
          onClick={() => setShowMenu(m => !m)}
          className="flex items-center px-2 py-1 rounded-md text-gray-500 hover:text-white hover:bg-gray-700/50 text-lg leading-none transition"
          title="Ajouter une roue"
        >
          +
        </button>

        {showMenu && (() => {
          const rect = addBtnRef.current?.getBoundingClientRect()
          const top = rect ? rect.bottom + 6 : 54
          const left = rect
            ? Math.min(rect.left, window.innerWidth - 200)
            : 0
          return (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
              <div
                className="fixed bg-gray-700 border border-gray-600 rounded-xl shadow-2xl z-50 py-1.5 min-w-[200px]"
                style={{ top, left }}
              >
                <button
                  onClick={() => { onAdd('twitch'); setShowMenu(false) }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-200 hover:bg-gray-600 transition text-left"
                >
                  <span>📡</span>
                  <div>
                    <div className="font-medium">Roue Twitch</div>
                    <div className="text-xs text-gray-400">Viewers du chat</div>
                  </div>
                </button>
                <button
                  onClick={() => { onAdd('free'); setShowMenu(false) }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-200 hover:bg-gray-600 transition text-left"
                >
                  <span>✏️</span>
                  <div>
                    <div className="font-medium">Roue Libre</div>
                    <div className="text-xs text-gray-400">Une ligne = un item</div>
                  </div>
                </button>
                <button
                  onClick={() => { onAdd('memecoin'); setShowMenu(false) }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-200 hover:bg-gray-600 transition text-left"
                >
                  <span>🪙</span>
                  <div>
                    <div className="font-medium">Roue Memecoin</div>
                    <div className="text-xs text-gray-400">Pump.fun · DexScreener</div>
                  </div>
                </button>
              </div>
            </>
          )
        })()}
      </div>

      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  )
}
