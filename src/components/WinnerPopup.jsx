import { useEffect, useRef, useState } from 'react'

export default function WinnerPopup({
  winner, fullAddress, onClose, onRemoveWinner, onRemoveAndSpinAgain,
  // preset mode
  presetGame, onGenerateSubWheels,
}) {
  const [copied, setCopied] = useState(false)

  const copyCA = () => {
    if (!fullAddress) return
    navigator.clipboard.writeText(fullAddress).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  const overlayRef = useRef(null)

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const handleBackdrop = (e) => {
    if (e.target === overlayRef.current) onClose()
  }

  const isPreset = !!presetGame

  return (
    <div
      ref={overlayRef}
      onClick={handleBackdrop}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
    >
      <div
        className="bg-gray-800 border border-gray-600 rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center"
        style={{ animation: 'popIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
      >
        {/* Icon */}
        {isPreset ? (
          <img src="/logo-favicon.png" alt="Solpump" className="w-20 h-20 rounded-2xl object-contain mx-auto mb-4 shadow-lg" style={{ background: 'rgba(0,0,0,0.3)' }} />
        ) : (
          <div className="text-6xl mb-4" role="img">🏆</div>
        )}

        {/* Label */}
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-1">
          {isPreset ? 'Mode sélectionné' : 'Winner!'}
        </h2>

        <p className="text-3xl font-black text-white mb-2 break-all">
          {winner}
        </p>

        {fullAddress && (
          <button
            onClick={copyCA}
            className="w-full flex items-center justify-between gap-2 bg-gray-700/60 hover:bg-gray-700 border border-gray-600 hover:border-green-500/50 rounded-xl px-3 py-2.5 mb-4 transition-all group"
          >
            <span className="text-[11px] font-mono text-gray-300 truncate">{fullAddress}</span>
            <span className={`flex-shrink-0 text-xs font-bold px-2 py-0.5 rounded-md transition-all ${
              copied ? 'bg-green-500 text-white' : 'bg-gray-600 group-hover:bg-green-600 text-gray-300 group-hover:text-white'
            }`}>
              {copied ? '✓' : 'Copy'}
            </span>
          </button>
        )}

        <p className="text-sm text-gray-500 mb-7">
          {isPreset
            ? 'Les roues vont être générées pour ce mode.'
            : 'Congratulations to this viewer!'}
        </p>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          {isPreset ? (
            /* Preset flow */
            <>
              <button
                onClick={onGenerateSubWheels}
                className="w-full bg-yellow-500 hover:bg-yellow-400 active:scale-95 text-black font-black py-3.5 rounded-xl transition-all shadow-lg shadow-yellow-500/30 text-base"
              >
                ⚡ Générer les roues {winner}
              </button>
              <button
                onClick={onClose}
                className="w-full text-gray-500 hover:text-gray-300 text-sm py-2 transition"
              >
                Annuler
              </button>
            </>
          ) : (
            /* Normal flow */
            <>
              <button
                onClick={onRemoveAndSpinAgain}
                className="w-full bg-purple-600 hover:bg-purple-500 active:scale-95 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-purple-600/30"
              >
                Remove &amp; Spin Again
              </button>
              <button
                onClick={onRemoveWinner}
                className="w-full bg-gray-700 hover:bg-gray-600 active:scale-95 text-gray-200 font-semibold py-3 rounded-xl transition-all"
              >
                Remove from Wheel
              </button>
              <button
                onClick={onClose}
                className="w-full text-gray-500 hover:text-gray-300 text-sm py-2 transition"
              >
                Keep in wheel &amp; Close
              </button>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes popIn {
          from { transform: scale(0.7); opacity: 0; }
          to   { transform: scale(1);   opacity: 1; }
        }
      `}</style>
    </div>
  )
}
