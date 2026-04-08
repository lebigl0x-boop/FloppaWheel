import { useEffect, useRef } from 'react'

export default function WinnerPopup({ winner, onClose, onRemoveWinner, onRemoveAndSpinAgain }) {
  const overlayRef = useRef(null)

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  // Close on backdrop click
  const handleBackdrop = (e) => {
    if (e.target === overlayRef.current) onClose()
  }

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
        {/* Trophy */}
        <div className="text-6xl mb-4" role="img" aria-label="trophy">🏆</div>

        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-1">
          Winner!
        </h2>

        <p className="text-3xl font-black text-white mb-2 break-all">
          {winner}
        </p>

        <p className="text-sm text-gray-500 mb-8">
          Congratulations to this viewer!
        </p>

        {/* Actions */}
        <div className="flex flex-col gap-3">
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
