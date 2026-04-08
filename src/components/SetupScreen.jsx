import { useState } from 'react'

export default function SetupScreen({ onLaunch, status, errorMsg }) {
  const [channel, setChannel] = useState('')
  const isConnecting = status === 'connecting'

  const handleSubmit = (e) => {
    e.preventDefault()
    const ch = channel.trim()
    if (!ch) return
    onLaunch({ channel: ch, mode: 'auto', command: '!join' })
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gray-900">
      <div className="mb-10 text-center">
        <div className="text-7xl mb-4">🎡</div>
        <h1 className="text-4xl font-black text-white tracking-tight">
          Twitch<span className="text-purple-400">Wheel</span>
        </h1>
        <p className="mt-2 text-gray-500 text-sm">
          Importe tes viewers et fais tourner la roue
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-sm flex flex-col gap-4">
        <input
          type="text"
          value={channel}
          onChange={e => setChannel(e.target.value)}
          placeholder="twitch.tv/floppa__tv"
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition text-base text-center"
          autoFocus
          disabled={isConnecting}
        />

        {errorMsg && (
          <p className="text-center text-sm text-red-400">{errorMsg}</p>
        )}

        <button
          type="submit"
          disabled={isConnecting || !channel.trim()}
          className={`w-full py-4 rounded-xl font-black text-lg tracking-wide uppercase transition-all duration-150 ${
            isConnecting || !channel.trim()
              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-purple-600 hover:bg-purple-500 active:scale-95 text-white shadow-2xl shadow-purple-600/40'
          }`}
        >
          {isConnecting ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              Connexion…
            </span>
          ) : 'Lancer'}
        </button>

        <p className="text-center text-xs text-gray-600">
          Connexion anonyme — aucun compte requis
        </p>
      </form>
    </div>
  )
}
