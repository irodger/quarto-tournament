type Sound = 'click' | 'place' | 'gift' | 'win' | 'draw'
type Note = readonly [delay: number, frequency: number, duration: number]

const SOUNDS: Record<Sound, readonly Note[]> = {
  click: [[0, 800, .06], [0, 1200, .04]],
  place: [[0, 400, .1], [.05, 600, .08]],
  gift: [[0, 500, .08], [.06, 700, .06], [.12, 900, .06]],
  win: [523, 659, 784, 1047, 1319].map((frequency, index) => [index * .1, frequency, .2]),
  draw: [[0, 300, .3], [.2, 250, .3]],
}

export function createAudio() {
  let context: AudioContext | undefined

  return {
    play(sound: Sound) {
      const Audio = window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Audio) return
      try {
        const audio = context ??= new Audio()
        if (audio.state === 'suspended') void audio.resume().catch(() => {})
        const volume = sound === 'win' ? .06 : sound === 'draw' ? .05 : .08
        for (const [delay, frequency, duration] of SOUNDS[sound]) {
          const start = audio.currentTime + delay
          const oscillator = audio.createOscillator()
          const gain = audio.createGain()
          oscillator.type = sound === 'draw' ? 'sawtooth' : 'square'
          oscillator.frequency.value = frequency
          gain.gain.setValueAtTime(volume, start)
          gain.gain.exponentialRampToValueAtTime(.001, start + duration)
          oscillator.connect(gain).connect(audio.destination)
          oscillator.start(start)
          oscillator.stop(start + duration)
        }
      } catch {
        // Audio is optional on platforms that restrict Web Audio.
      }
    },
    silence() {
      if (!context) return
      void context.close().catch(() => {})
      context = undefined
    },
    dispose() {
      void context?.close().catch(() => {})
    },
  }
}
