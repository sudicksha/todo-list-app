export function playAlarm(type, customAudioData) {
  if (type === 'custom') {
    if (!customAudioData) return null
    const audio = new Audio(customAudioData)
    audio.play().catch(() => {})
    return audio
  }
  if (type === 'none') return
  if (type === 'vibration') {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate([180, 100, 180])
    return
  }

  try {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    const context = new Audio()
    const notes = type === 'bell' ? [880, 1175] : type === 'digital' ? [660, 880, 660] : [660, 880]
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const start = context.currentTime + index * 0.16
      oscillator.type = type === 'digital' ? 'square' : 'sine'
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(start)
      oscillator.stop(start + 0.15)
      oscillator.onended = () => { if (index === notes.length - 1) context.close() }
    })
  } catch { /* Browser audio may be unavailable or not yet permitted. */ }
}
