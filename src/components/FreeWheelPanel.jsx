import { useState } from 'react'

export default function FreeWheelPanel({ wheel, onTextChange, onNameChange }) {
  const [editingName, setEditingName] = useState(false)
  const [nameVal, setNameVal] = useState(wheel.name)

  const submitName = () => {
    if (nameVal.trim()) onNameChange(nameVal.trim())
    setEditingName(false)
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-700 flex items-center gap-2">
        <span className="text-lg">✏️</span>
        {editingName ? (
          <form onSubmit={(e) => { e.preventDefault(); submitName() }} className="flex-1 flex gap-2">
            <input
              autoFocus
              value={nameVal}
              onChange={e => setNameVal(e.target.value)}
              onBlur={submitName}
              className="flex-1 bg-gray-900 border border-purple-500 rounded px-2 py-1 text-sm text-white focus:outline-none"
            />
          </form>
        ) : (
          <button
            onClick={() => { setNameVal(wheel.name); setEditingName(true) }}
            className="flex-1 text-left text-sm font-semibold text-gray-200 hover:text-white truncate"
            title="Cliquer pour renommer"
          >
            {wheel.name}
          </button>
        )}
        <span className="bg-purple-600 text-white text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0">
          {wheel.items.length}
        </span>
      </div>

      {/* Info */}
      <div className="px-4 py-2 bg-gray-750 border-b border-gray-700">
        <p className="text-xs text-gray-400">
          Tape tes items ci-dessous — <span className="text-gray-300 font-medium">une ligne = un item</span>. Les doublons sont ignorés.
        </p>
      </div>

      {/* Textarea */}
      <div className="flex-1 flex flex-col p-4 gap-3 overflow-hidden">
        <textarea
          value={wheel.freeText}
          onChange={e => onTextChange(e.target.value)}
          placeholder={"Item 1\nItem 2\nItem 3\n..."}
          className="flex-1 resize-none bg-gray-900 border border-gray-600 rounded-lg p-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono leading-relaxed"
          spellCheck={false}
        />

        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{wheel.items.length} item{wheel.items.length !== 1 ? 's' : ''} dans la roue</span>
          {wheel.freeText.length > 0 && (
            <button
              onClick={() => onTextChange('')}
              className="text-red-500 hover:text-red-400 transition"
            >
              Tout effacer
            </button>
          )}
        </div>
      </div>

      {/* Quick fill examples */}
      {wheel.items.length === 0 && (
        <div className="p-4 border-t border-gray-700">
          <p className="text-xs text-gray-500 mb-2">Exemples rapides :</p>
          <div className="flex flex-wrap gap-2">
            {['Oui\nNon\nPeut-être', 'Rouge\nBleu\nVert\nJaune', '1\n2\n3\n4\n5\n6'].map((ex, i) => (
              <button
                key={i}
                onClick={() => onTextChange(ex)}
                className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-2 py-1 rounded transition"
              >
                {ex.split('\n').slice(0, 2).join(', ')}…
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
