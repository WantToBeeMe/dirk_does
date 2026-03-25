import React, { useEffect, useRef } from 'react'
import ReactDOM from 'react-dom/client'
import Sphere from './Sphere'
import './index.css'

function Grid() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    // Offscreen canvas for static layers (bg + lines + plus markers)
    // Redrawn only on resize
    const staticCanvas = document.createElement('canvas')
    const sCtx = staticCanvas.getContext('2d')

    const TARGET_CELL = 120   // desired cell size — actual size snaps to fit W exactly
    const PLUS_SIZE = 5
    const DOT_R = 1.2
    const COLOR = [200, 200, 200]
    const MAX_ALPHA = 0.20

    // Per-dot animation data — generated once, reused every frame
    let dots = []

    function buildDots(cols, rows, CELL) {
      dots = []
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const cellX = c * CELL
          const cellY = r * CELL

          // Pick one dot in this cell to be permanently invisible
          const invisibleIdx = Math.floor(Math.random() * 9)
          let dotIdx = 0

          const offsets = [CELL * 0.25, CELL * 0.5, CELL * 0.75]
          for (const ox of offsets) {
            for (const oy of offsets) {
              const invisible = dotIdx === invisibleIdx
              dotIdx++

              dots.push({
                x: cellX + ox,
                y: cellY + oy,
                invisible,
                // Animation params (ignored for invisible dot)
                period:        2.5 + Math.random() * 4.5,   // active cycle 2.5–7s
                phase:         Math.random(),                 // 0–1 start offset
                pauseT:        0.1 + Math.random() * 0.75,   // normalized pos in cycle where pause starts
                pauseDur:      0.25 + Math.random() * 0.9,   // pause length in seconds
                peakAlpha:     MAX_ALPHA * (0.4 + Math.random() * 0.6), // vary max per dot
              })
            }
          }
        }
      }
    }

    // Triangle-wave (abs-sin) with an injected hold at a random point
    // Returns alpha 0..peakAlpha
    function dotAlpha(dot, t) {
      if (dot.invisible) return 0

      const { period, phase, pauseT, pauseDur, peakAlpha } = dot
      const totalPeriod = period + pauseDur

      // Current position in the total cycle, offset by phase
      const cyclT = ((t + phase * totalPeriod) % totalPeriod + totalPeriod) % totalPeriod

      let normalizedT  // 0..1 within the active (non-paused) sine sweep
      if (cyclT < pauseT * period) {
        // Before the pause
        normalizedT = cyclT / period
      } else if (cyclT < pauseT * period + pauseDur) {
        // Inside the pause — hold at pauseT position
        normalizedT = pauseT
      } else {
        // After the pause
        normalizedT = (cyclT - pauseDur) / period
      }

      // abs-sin maps 0→peak→0 smoothly, with natural slow zones at 0
      return peakAlpha * Math.abs(Math.sin(normalizedT * Math.PI))
    }

    // ── Static layer ─────────────────────────────────────────────
    function drawStatic(W, H, CELL) {
      staticCanvas.width = W
      staticCanvas.height = H

      // Background
      sCtx.fillStyle = '#000000'
      sCtx.fillRect(0, 0, W, H)

      const cols = Math.ceil(W / CELL)
      const rows = Math.ceil(H / CELL)

      // Grid lines
      sCtx.strokeStyle = `rgba(${COLOR[0]}, ${COLOR[1]}, ${COLOR[2]}, 0.24)`
      sCtx.lineWidth = 0.5
      for (let c = 0; c <= cols; c++) {
        const x = c * CELL
        sCtx.beginPath(); sCtx.moveTo(x, 0); sCtx.lineTo(x, H); sCtx.stroke()
      }
      for (let r = 0; r <= rows; r++) {
        const y = r * CELL
        sCtx.beginPath(); sCtx.moveTo(0, y); sCtx.lineTo(W, y); sCtx.stroke()
      }

      // + markers at intersections — random alpha 0.5–1.0, static
      for (let c = 0; c <= cols; c++) {
        for (let r = 0; r <= rows; r++) {
          const x = c * CELL
          const y = r * CELL
          const a = 0.5 + Math.random() * 0.5
          sCtx.strokeStyle = `rgba(${COLOR[0]}, ${COLOR[1]}, ${COLOR[2]}, ${a})`
          sCtx.lineWidth = 1
          sCtx.beginPath(); sCtx.moveTo(x - PLUS_SIZE, y); sCtx.lineTo(x + PLUS_SIZE, y); sCtx.stroke()
          sCtx.beginPath(); sCtx.moveTo(x, y - PLUS_SIZE); sCtx.lineTo(x, y + PLUS_SIZE); sCtx.stroke()
        }
      }
    }

    // ── Resize ───────────────────────────────────────────────────
    function onResize() {
      const W = window.innerWidth
      const H = window.innerHeight
      canvas.width = W
      canvas.height = H
      // Snap cell size so columns fit W exactly (no partial column on either edge)
      const cols = Math.round(W / TARGET_CELL)
      const CELL = W / cols
      const rows = Math.ceil(H / CELL)
      drawStatic(W, H, CELL)
      buildDots(cols, rows, CELL)
    }

    onResize()
    window.addEventListener('resize', onResize)

    // ── Render loop ──────────────────────────────────────────────
    let rafId
    function frame(ts) {
      const t = ts / 1000   // seconds

      // Blit static layer
      ctx.drawImage(staticCanvas, 0, 0)

      // Draw animated dots on top
      for (const dot of dots) {
        const a = dotAlpha(dot, t)
        if (a <= 0.001) continue
        ctx.fillStyle = `rgba(${COLOR[0]}, ${COLOR[1]}, ${COLOR[2]}, ${a.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(dot.x, dot.y, DOT_R, 0, Math.PI * 2)
        ctx.fill()
      }

      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#000000' }}>
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', zIndex: 1 }} />
      
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        userSelect: 'none',
        zIndex: 2, // Crucial: rendered beneath Sphere so Sphere's backdrop-filter catches it
      }}>
        {/* Wrapper keeps both words on one line; shrinks as a unit only when they no longer fit */}
        <div style={{
          display: 'flex',
          alignItems: 'baseline',
          whiteSpace: 'nowrap',
          maxWidth: 'calc(100vw - 48px)',
          overflow: 'hidden',
        }}>
          <span style={{
            fontFamily: "'Tenor Sans', sans-serif",
            fontWeight: 400,
            fontSize: 'min(90px, calc((100vw - 48px) * 0.165))',
            color: '#ffffff',
            letterSpacing: '-0.01em',
            lineHeight: 1,
          }}>Dirk&nbsp;</span>
          <span style={{
            fontFamily: "'Play', sans-serif",
            fontWeight: 700,
            fontSize: 'min(90px, calc((100vw - 48px) * 0.165))',
            color: '#f0b429',
            letterSpacing: '0.02em',
            lineHeight: 1,
          }}>Does</span>
        </div>
      </div>

      {/* Sphere rendered last so it sits on top and its backdrop-filter intercepts text and grid pixels! */}
      <Sphere followMouse size={56} />
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Grid />
  </React.StrictMode>
)
