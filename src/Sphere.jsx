import React, { useEffect, useRef } from 'react'

export default function Sphere({ 
  x = window.innerWidth / 2, 
  y = window.innerHeight / 2, 
  size = 56, 
  followMouse = false,
  lerp = 0.08 // Subtly heavier/smoother trailing for the fluid feeling
}) {
  const containerRef = useRef(null)
  
  const target = useRef({ x, y })
  const current = useRef({ x, y })
  const rafRef = useRef(null)

  useEffect(() => {
    if (!followMouse) return

    const onMouseMove = (e) => {
      target.current.x = e.clientX
      target.current.y = e.clientY
    }

    window.addEventListener('mousemove', onMouseMove)

    const animate = () => {
      current.current.x += (target.current.x - current.current.x) * lerp
      current.current.y += (target.current.y - current.current.y) * lerp

      if (containerRef.current) {
        containerRef.current.style.transform = `translate(${current.current.x - size / 2}px, ${current.current.y - size / 2}px)`
      }
      rafRef.current = requestAnimationFrame(animate)
    }
    
    rafRef.current = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [followMouse, lerp, size])

  // Static positioning fallback
  useEffect(() => {
    if (!followMouse && containerRef.current) {
      containerRef.current.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`
    }
  }, [x, y, followMouse, size])

  return (
    <div 
      ref={containerRef}
      style={{
        position: 'fixed',
        top: 0, 
        left: 0,
        width: size, 
        height: size,
        pointerEvents: 'none',
        zIndex: 10,
        willChange: 'transform'
      }}
    >


      {/* Huge, extended warm glow that bleeds smoothly across the black background */}
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: '800%',
        height: '800%',
        transform: 'translate(-50%, -50%)',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,220,90,0.3) 0%, rgba(240,100,0,0.12) 35%, rgba(0,0,0,0) 65%)',
        filter: 'blur(8px)', // Extends and softens the glow boundaries
      }} />

      {/* 
        FLUID BLOB LAYERS
      */}
      
      {/* Blob 1: Bright golden core */}
      <div style={{
        position: 'absolute',
        inset: '-10%', // slightly offsets/resizes
        background: '#ffdb4d',
        opacity: 0.85,
        willChange: 'border-radius, transform',
        animation: 'blob-spin-1 12s linear infinite, blob-morph-1 7s ease-in-out infinite alternate',
      }} />

      {/* Blob 2: Deep warm orange offset */}
      <div style={{
        position: 'absolute',
        inset: '-20%', // bleeds further out
        background: '#ff8800',
        opacity: 0.65,
        willChange: 'border-radius, transform',
        animation: 'blob-spin-2 15s linear infinite, blob-morph-2 9s ease-in-out infinite alternate',
      }} />

      {/* Blob 3: Central amber fill */}
      <div style={{
        position: 'absolute',
        inset: '0%', 
        background: '#ffc107',
        opacity: 0.9,
        willChange: 'border-radius, transform',
        animation: 'blob-spin-3 10s linear infinite, blob-morph-3 6s ease-in-out infinite alternate',
      }} />
      
      {/* Subtle crisp highlight dot giving structure to the fluid mass */}
      <div style={{
        position: 'absolute',
        top: '20%',
        left: '20%',
        width: '15%',
        height: '15%',
        borderRadius: '50%',
        background: 'rgba(255, 255, 255, 0.4)',
        filter: 'blur(2px)'
      }} />
    </div>
  )
}
