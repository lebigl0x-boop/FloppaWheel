import { useRef, useEffect, useCallback, useState } from 'react'

const PALETTE = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96E6A1', '#FFC857',
  '#E056A8', '#54A0FF', '#FF9F43', '#A29BFE', '#55EFC4',
  '#FDCB6E', '#E17055', '#74B9FF', '#81ECEC', '#FAB1A0',
  '#6C5CE7', '#00B894', '#D63031', '#0984E3', '#E84393',
]

function getColor(i) { return PALETTE[i % PALETTE.length] }

function easeOut(t) { return 1 - Math.pow(1 - t, 4) }

function buildSegments(items) {
  if (!items.length) return []
  const total = items.reduce((s, v) => s + v.weight, 0)
  let cum = 0
  return items.map((v, i) => {
    const angle = (v.weight / total) * 2 * Math.PI
    const start = cum
    cum += angle
    return { name: v.name, weight: v.weight, angle, start, color: getColor(i) }
  })
}

function drawPointer(ctx, cx, cy, radius) {
  const s = Math.max(14, radius * 0.055)
  const tipY = cy - radius - 4
  ctx.beginPath()
  ctx.moveTo(cx, tipY)
  ctx.lineTo(cx - s * 0.5, tipY + s * 1.4)
  ctx.lineTo(cx + s * 0.5, tipY + s * 1.4)
  ctx.closePath()
  ctx.fillStyle = '#FBBF24'
  ctx.fill()
  ctx.strokeStyle = '#92400E'
  ctx.lineWidth = 1.5
  ctx.stroke()
}

function drawFrame(canvas, rotation, segments, highlightName, centerImg) {
  const ctx = canvas.getContext('2d')
  const dpr = window.devicePixelRatio || 1
  const cssW = canvas.clientWidth
  const cssH = canvas.clientHeight
  const cx = cssW / 2
  const cy = cssH / 2
  const radius = Math.min(cx, cy) - 22

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.save()
  ctx.scale(dpr, dpr)

  if (segments.length === 0) {
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fillStyle = '#1F2937'
    ctx.fill()
    ctx.strokeStyle = '#374151'
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.fillStyle = '#6B7280'
    ctx.font = `bold ${Math.max(12, radius * 0.08)}px sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('En attente de viewers…', cx, cy)
    drawPointer(ctx, cx, cy, radius)
    ctx.restore()
    return
  }

  // ── Rotating layer ──────────────────────────────────────────────────────────
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rotation)
  ctx.translate(-cx, -cy)

  segments.forEach(seg => {
    const startAngle = -Math.PI / 2 + seg.start
    const endAngle = startAngle + seg.angle
    const isWinner = highlightName && seg.name === highlightName

    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, radius, startAngle, endAngle)
    ctx.closePath()
    ctx.fillStyle = isWinner ? '#FFFFFF' : seg.color
    ctx.fill()
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 2
    ctx.stroke()

    // Text — radial orientation (centre → bord)
    if (seg.angle > 0.04) {
      const mid = startAngle + seg.angle / 2
      const tr = radius * 0.58
      const tx = cx + Math.cos(mid) * tr
      const ty = cy + Math.sin(mid) * tr

      ctx.save()
      ctx.translate(tx, ty)
      // Flip left-half segments so text reads right-side-up from outside
      const isLeftHalf = Math.cos(mid) < 0
      ctx.rotate(isLeftHalf ? mid + Math.PI : mid)

      const fs = Math.min(13, Math.max(6, seg.angle * radius * 0.22))
      ctx.font = `bold ${fs}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = 'rgba(0,0,0,0.9)'
      ctx.shadowBlur = 4

      const maxCh = Math.max(3, Math.floor((radius * 0.68) / (fs * 0.58)))
      let label = seg.name
      if (label.length > maxCh) label = label.slice(0, maxCh - 1) + '…'

      ctx.fillStyle = isWinner ? '#7C3AED' : '#FFFFFF'
      ctx.fillText(label, 0, 0)
      ctx.shadowBlur = 0
      ctx.restore()
    }
  })

  ctx.restore() // end rotating layer

  // ── Static layer ────────────────────────────────────────────────────────────

  // Outer ring
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.strokeStyle = '#374151'
  ctx.lineWidth = 4
  ctx.stroke()

  // Center cap — draw profile image clipped to circle
  const capR = Math.max(16, radius * 0.09)
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, capR, 0, Math.PI * 2)
  ctx.clip()

  if (centerImg && centerImg.complete && centerImg.naturalWidth > 0) {
    ctx.drawImage(centerImg, cx - capR, cy - capR, capR * 2, capR * 2)
  } else {
    // Fallback gradient
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, capR)
    g.addColorStop(0, '#6B7280')
    g.addColorStop(1, '#1F2937')
    ctx.fillStyle = g
    ctx.fill()
  }
  ctx.restore()

  // Cap border
  ctx.beginPath()
  ctx.arc(cx, cy, capR, 0, Math.PI * 2)
  ctx.strokeStyle = '#9CA3AF'
  ctx.lineWidth = 2
  ctx.stroke()

  // Pointer
  drawPointer(ctx, cx, cy, radius)

  ctx.restore()
}

export default function SpinningWheel({ items, onWinner, onRegisterSpin }) {
  const canvasRef = useRef(null)
  const rotationRef = useRef(0)
  const animRef = useRef(null)
  const segmentsRef = useRef([])
  const centerImgRef = useRef(null)
  const [isSpinning, setIsSpinning] = useState(false)
  const [winnerName, setWinnerName] = useState(null)

  // Preload center image
  useEffect(() => {
    const img = new Image()
    img.onload = () => { centerImgRef.current = img }
    img.src = '/center.png'
    centerImgRef.current = img
  }, [])

  // Sync segments ref
  useEffect(() => { segmentsRef.current = buildSegments(items) }, [items])

  // Canvas resize with HiDPI
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const size = canvas.clientWidth
      canvas.width = size * dpr
      canvas.height = size * dpr
      drawFrame(canvas, rotationRef.current, segmentsRef.current, null, centerImgRef.current)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    return () => ro.disconnect()
  }, [])

  // Redraw when items or winner highlight changes
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || isSpinning) return
    drawFrame(canvas, rotationRef.current, buildSegments(items), winnerName, centerImgRef.current)
  }, [items, isSpinning, winnerName])

  const spin = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || isSpinning || items.length === 0) return
    const segments = buildSegments(items)
    if (!segments.length) return

    setIsSpinning(true)
    setWinnerName(null)

    const duration = 5000
    const totalRotation = (6 + Math.random() * 5) * 2 * Math.PI + Math.random() * 2 * Math.PI
    const startRotation = rotationRef.current
    let startTime = null

    const animate = (ts) => {
      if (!startTime) startTime = ts
      const progress = Math.min((ts - startTime) / duration, 1)
      const current = startRotation + totalRotation * easeOut(progress)
      rotationRef.current = current
      drawFrame(canvas, current, segments, null, centerImgRef.current)

      if (progress < 1) {
        animRef.current = requestAnimationFrame(animate)
      } else {
        const finalRot = startRotation + totalRotation
        rotationRef.current = finalRot
        setIsSpinning(false)

        // Find winner
        const pos = ((-finalRot) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)
        let cum = 0
        let picked = segments[segments.length - 1]
        for (const seg of segments) {
          cum += seg.angle
          if (pos < cum) { picked = seg; break }
        }

        setWinnerName(picked.name)
        drawFrame(canvas, finalRot, segments, picked.name, centerImgRef.current)
        setTimeout(() => onWinner(picked.name), 400)
      }
    }
    animRef.current = requestAnimationFrame(animate)
  }, [isSpinning, items, onWinner])

  useEffect(() => {
    onRegisterSpin?.(spin)
  }, [spin, onRegisterSpin])

  useEffect(() => () => { if (animRef.current) cancelAnimationFrame(animRef.current) }, [])

  const canSpin = !isSpinning && items.length > 0

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      <div className="w-full" style={{ aspectRatio: '1 / 1' }}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      </div>

      <button
        onClick={spin}
        disabled={!canSpin}
        className={`px-14 py-4 text-xl font-black rounded-full tracking-widest uppercase transition-all duration-150 ${
          canSpin
            ? 'bg-purple-600 hover:bg-purple-500 active:scale-95 text-white shadow-xl shadow-purple-600/40 cursor-pointer'
            : 'bg-gray-700 text-gray-500 cursor-not-allowed'
        }`}
      >
        {isSpinning ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            Spinning…
          </span>
        ) : items.length === 0 ? 'Aucun item' : 'SPIN !'}
      </button>

      {items.length > 0 && !isSpinning && (
        <p className="text-xs text-gray-500">
          {items.length} item{items.length !== 1 ? 's' : ''} dans la roue
        </p>
      )}
    </div>
  )
}
