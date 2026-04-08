import { useState } from 'react'

const COUNT_OPTIONS = [10, 20, 30]

async function fetchLatestPumpTokens(count) {
  // Step 1 — latest token profiles on DexScreener
  const profilesRes = await fetch('https://api.dexscreener.com/token-profiles/latest/v1')
  if (!profilesRes.ok) throw new Error('DexScreener inaccessible')
  const profiles = await profilesRes.json()

  const solana = profiles
    .filter(p => p.chainId === 'solana')
    .slice(0, count * 3) // fetch extra to account for missing pairs

  if (!solana.length) throw new Error('Aucun token Solana trouvé')

  // Step 2 — get symbol/name for each address
  const addresses = solana.map(p => p.tokenAddress).slice(0, 30).join(',')
  const pairsRes = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${addresses}`)
  if (!pairsRes.ok) throw new Error('Impossible de récupérer les données')
  const { pairs } = await pairsRes.json()

  // Step 3 — deduplicate, prefer Raydium pairs (= pump.fun graduated)
  const seen = new Set()
  const tokens = []

  // Raydium first (graduated), then others
  const sorted = [...(pairs || [])].sort((a, b) =>
    a.dexId === 'raydium' ? -1 : b.dexId === 'raydium' ? 1 : 0
  )

  const addressMap = {}

  for (const pair of sorted) {
    const { address, symbol } = pair.baseToken
    if (!seen.has(address) && symbol && symbol.length <= 12) {
      seen.add(address)
      const short = `${address.slice(0, 4)}…${address.slice(-4)}`
      const key = `$${symbol} · ${short}`
      tokens.push(key)
      addressMap[key] = address
      if (tokens.length >= count) break
    }
  }

  if (!tokens.length) throw new Error('Aucun token récupéré')
  return { tokens, addressMap }
}

function timeAgo(date) {
  const s = Math.floor((Date.now() - date) / 1000)
  if (s < 60) return `${s}s`
  return `${Math.floor(s / 60)}min`
}

export default function MemeWheelPanel({ wheel, onItemsChange, onCountChange, onAddressMapChange }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [lastFetch, setLastFetch] = useState(null)

  const count = wheel.memeCount || 20

  const handleFetch = async () => {
    setLoading(true)
    setError('')
    try {
      const { tokens, addressMap } = await fetchLatestPumpTokens(count)
      onItemsChange(tokens)
      onAddressMapChange?.(addressMap)
      setLastFetch(Date.now())
    } catch (e) {
      setError(e.message || 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── Header ── */}
      <div className="p-4 border-b border-gray-700 space-y-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xl">🪙</span>
          <div>
            <p className="text-sm font-bold text-gray-100 leading-none">Memecoins</p>
            <p className="text-[11px] text-gray-500 mt-0.5">Pump.fun · via DexScreener</p>
          </div>
        </div>

        {/* Count selector */}
        <div>
          <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-2">Nombre de tokens</p>
          <div className="flex gap-1.5">
            {COUNT_OPTIONS.map(n => (
              <button
                key={n}
                onClick={() => onCountChange(n)}
                disabled={loading}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                  count === n
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700 text-gray-400 hover:bg-gray-600 disabled:opacity-40'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Fetch button */}
        <button
          onClick={handleFetch}
          disabled={loading}
          className={`w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
            loading
              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-purple-600 hover:bg-purple-500 active:scale-95 text-white shadow-lg shadow-purple-600/20'
          }`}
        >
          {loading ? (
            <>
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
              </svg>
              Chargement…
            </>
          ) : (
            <>{wheel.items.length > 0 ? '🔄 Rafraîchir' : '⬇ Charger les tokens'}</>
          )}
        </button>

        {/* Status line */}
        <div className="flex items-center justify-between min-h-[16px]">
          {error && <p className="text-xs text-red-400">{error}</p>}
          {lastFetch && !error && (
            <p className="text-[11px] text-gray-600 ml-auto">
              Mis à jour il y a {timeAgo(lastFetch)}
            </p>
          )}
        </div>
      </div>

      {/* ── Token list ── */}
      <div className="flex-1 overflow-y-auto">
        {wheel.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center">
            <span className="text-4xl opacity-30">🪙</span>
            <p className="text-sm text-gray-500">
              Charge les derniers tokens ayant passé la bonding curve de Pump.fun
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-700/40">
            {wheel.items.map((item, i) => {
              const [ticker, addr] = item.name.split(' · ')
              return (
                <li key={i} className="flex items-center gap-2.5 px-3 py-2 hover:bg-gray-700/30 transition">
                  <span className="text-[11px] text-gray-600 w-5 text-right flex-shrink-0 font-mono">{i + 1}</span>
                  <span className="text-xs font-bold text-green-400 flex-shrink-0">{ticker}</span>
                  <span className="text-[11px] text-gray-600 font-mono truncate">{addr}</span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
