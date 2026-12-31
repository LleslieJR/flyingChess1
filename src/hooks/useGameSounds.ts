import { useCallback, useEffect, useRef, useState } from 'react';

export type GameSound = 'dice' | 'step' | 'lucky' | 'trap' | 'collision' | 'reveal' | 'accept' | 'reject' | 'win';

const ENABLED_STORAGE_KEY = 'flying-chess-sound-enabled';
const VOLUME_STORAGE_KEY = 'flying-chess-sound-volume';
const DEFAULT_VOLUME = 84;

function getInitialEnabled() {
  try {
    return window.localStorage.getItem(ENABLED_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function getInitialVolume() {
  try {
    const storedVolume = Number(window.localStorage.getItem(VOLUME_STORAGE_KEY));
    return Number.isFinite(storedVolume) && window.localStorage.getItem(VOLUME_STORAGE_KEY) !== null
      ? Math.max(0, Math.min(100, storedVolume))
      : DEFAULT_VOLUME;
  } catch {
    return DEFAULT_VOLUME;
  }
}

function persistSetting(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Keep the current session usable when browser storage is unavailable.
  }
}

function attachOutput(envelope: GainNode, output: AudioNode, ambienceInput: AudioNode) {
  envelope.connect(output);
  envelope.connect(ambienceInput);
}

function playTone(
  context: AudioContext,
  output: AudioNode,
  ambienceInput: AudioNode,
  frequency: number,
  duration: number,
  options: { at?: number; endFrequency?: number; gain?: number; type?: OscillatorType } = {}
) {
  const start = context.currentTime + (options.at ?? 0);
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = options.type ?? 'sine';
  oscillator.frequency.setValueAtTime(frequency, start);
  if (options.endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(options.endFrequency, start + duration);
  }
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(options.gain ?? 0.14, start + Math.min(0.018, duration / 3));
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope);
  attachOutput(envelope, output, ambienceInput);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.015);
}

function playSoftNoise(
  context: AudioContext,
  output: AudioNode,
  ambienceInput: AudioNode,
  duration: number,
  options: { at?: number; frequency?: number; gain?: number; type?: BiquadFilterType } = {}
) {
  const start = context.currentTime + (options.at ?? 0);
  const sampleCount = Math.max(1, Math.ceil(context.sampleRate * duration));
  const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < sampleCount; index += 1) {
    const fade = 1 - index / sampleCount;
    samples[index] = (Math.random() * 2 - 1) * fade;
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  source.buffer = buffer;
  filter.type = options.type ?? 'bandpass';
  filter.frequency.setValueAtTime(options.frequency ?? 1800, start);
  filter.Q.setValueAtTime(0.65, start);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(options.gain ?? 0.1, start + Math.min(0.012, duration / 3));
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(envelope);
  attachOutput(envelope, output, ambienceInput);
  source.start(start);
  source.stop(start + duration + 0.015);
}

function playBreathSweep(
  context: AudioContext,
  output: AudioNode,
  ambienceInput: AudioNode,
  duration: number,
  options: { at?: number; startFrequency?: number; peakFrequency?: number; gain?: number } = {}
) {
  const start = context.currentTime + (options.at ?? 0);
  const sampleCount = Math.max(1, Math.ceil(context.sampleRate * duration));
  const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < sampleCount; index += 1) {
    const fade = Math.sin((index / sampleCount) * Math.PI);
    samples[index] = (Math.random() * 2 - 1) * fade;
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  const startFrequency = options.startFrequency ?? 420;
  const peakFrequency = options.peakFrequency ?? 1050;
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.Q.value = 0.75;
  filter.frequency.setValueAtTime(startFrequency, start);
  filter.frequency.exponentialRampToValueAtTime(peakFrequency, start + duration * 0.58);
  filter.frequency.exponentialRampToValueAtTime(startFrequency * 0.82, start + duration);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(options.gain ?? 0.13, start + duration * 0.42);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(envelope);
  attachOutput(envelope, output, ambienceInput);
  source.start(start);
  source.stop(start + duration + 0.02);
}

function playDiceMotion(context: AudioContext, output: AudioNode, ambienceInput: AudioNode, duration: number, impactTimes: number[]) {
  const sampleRate = context.sampleRate;
  const sampleCount = Math.ceil(sampleRate * duration);
  const buffer = context.createBuffer(2, sampleCount, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  // Very quiet table texture underneath the impacts keeps the roll from sounding like isolated beeps.
  for (let index = 0; index < sampleCount; index += 1) {
    const progress = index / sampleCount;
    const texture = (Math.random() * 2 - 1) * 0.018 * Math.exp(-progress * 2.1);
    left[index] += texture * 0.72;
    right[index] += texture * 0.72;
  }

  impactTimes.forEach((impactAt, index) => {
    const firstSample = Math.floor(impactAt * sampleRate);
    const impactLength = Math.min(Math.floor(sampleRate * (0.028 + Math.random() * 0.018)), sampleCount - firstSample);
    const progress = impactTimes.length > 1 ? index / (impactTimes.length - 1) : 0;
    const strength = (0.62 - progress * 0.23) * (0.82 + Math.random() * 0.35);
    const pan = Math.random() * 0.9 - 0.45;
    const leftPan = Math.sqrt((1 - pan) * 0.5);
    const rightPan = Math.sqrt((1 + pan) * 0.5);
    const phase = Math.random() * Math.PI * 2;
    const bodyFrequency = 540 + Math.random() * 520;
    const edgeFrequency = 1750 + Math.random() * 1500;

    for (let frame = 0; frame < impactLength; frame += 1) {
      const seconds = frame / sampleRate;
      const decay = Math.exp(-seconds * (72 + Math.random() * 18));
      const body =
        Math.sin(2 * Math.PI * 178 * seconds + phase) * 0.3 +
        Math.sin(2 * Math.PI * bodyFrequency * seconds + phase * 0.7) * 0.28 +
        Math.sin(2 * Math.PI * edgeFrequency * seconds + phase * 1.3) * 0.12;
      const grain = (Math.random() * 2 - 1) * 0.42;
      const sample = strength * decay * (body + grain);
      const targetIndex = firstSample + frame;
      left[targetIndex] += sample * leftPan;
      right[targetIndex] += sample * rightPan;
    }
  });

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  source.buffer = buffer;
  source.playbackRate.value = 0.96 + Math.random() * 0.08;
  filter.type = 'lowpass';
  filter.frequency.value = 7200;
  filter.Q.value = 0.42;
  envelope.gain.value = 0.9;
  source.connect(filter);
  filter.connect(envelope);
  attachOutput(envelope, output, ambienceInput);
  source.start();
}

function playSoundInContext(context: AudioContext, output: AudioNode, ambienceInput: AudioNode, sound: GameSound) {
  if (sound === 'step') {
    // A low, close pulse with a soft suede-like tick.
    playTone(context, output, ambienceInput, 92 + Math.random() * 18, 0.11, { gain: 0.14, type: 'sine' });
    playSoftNoise(context, output, ambienceInput, 0.045, { frequency: 1120, gain: 0.065 });
    return;
  }

  if (sound === 'lucky') {
    // A close low pulse opens into a lingering, honeyed glass bloom and breathy sparkle.
    playTone(context, output, ambienceInput, 88, 0.25, { gain: 0.16, type: 'sine' });
    playBreathSweep(context, output, ambienceInput, 0.72, { at: 0.02, startFrequency: 500, peakFrequency: 1450, gain: 0.16 });
    playTone(context, output, ambienceInput, 440, 0.42, { at: 0.04, gain: 0.105, type: 'sine' });
    playTone(context, output, ambienceInput, 554.37, 0.48, { at: 0.09, gain: 0.095, type: 'sine' });
    playTone(context, output, ambienceInput, 659.25, 0.56, { at: 0.15, gain: 0.085, type: 'sine' });
    playTone(context, output, ambienceInput, 880, 0.62, { at: 0.23, gain: 0.06, type: 'sine' });
    playSoftNoise(context, output, ambienceInput, 0.21, { at: 0.18, frequency: 3400, gain: 0.045 });
    return;
  }

  if (sound === 'trap') {
    // A slow teasing inhale turns into a warm downward glide, with a soft bass answer.
    playBreathSweep(context, output, ambienceInput, 0.48, { startFrequency: 820, peakFrequency: 1260, gain: 0.13 });
    playTone(context, output, ambienceInput, 207.65, 0.48, { at: 0.12, endFrequency: 110, gain: 0.16, type: 'triangle' });
    playTone(context, output, ambienceInput, 78, 0.27, { at: 0.25, gain: 0.16, endFrequency: 58, type: 'sine' });
    playSoftNoise(context, output, ambienceInput, 0.095, { at: 0.24, frequency: 390, gain: 0.085, type: 'lowpass' });
    return;
  }

  if (sound === 'collision') {
    // A paired heartbeat-like thump and a tiny playful answer note.
    playTone(context, output, ambienceInput, 94, 0.14, { gain: 0.2, type: 'sine' });
    playSoftNoise(context, output, ambienceInput, 0.06, { frequency: 720, gain: 0.08, type: 'lowpass' });
    playTone(context, output, ambienceInput, 82, 0.17, { at: 0.14, gain: 0.16, type: 'sine' });
    playTone(context, output, ambienceInput, 392, 0.28, { at: 0.2, gain: 0.065, type: 'sine' });
    return;
  }

  if (sound === 'reveal') {
    // The card turns with an intimate airy sweep and a single warm glint.
    playBreathSweep(context, output, ambienceInput, 0.54, { startFrequency: 330, peakFrequency: 1180, gain: 0.2 });
    playTone(context, output, ambienceInput, 523.25, 0.35, { at: 0.24, gain: 0.09 });
    playTone(context, output, ambienceInput, 659.25, 0.4, { at: 0.3, gain: 0.06 });
    return;
  }

  if (sound === 'accept') {
    // A warm, held note and two soft pulses reinforce the shared moment.
    playTone(context, output, ambienceInput, 110, 0.32, { gain: 0.15, type: 'sine' });
    playTone(context, output, ambienceInput, 349.23, 0.35, { at: 0.035, gain: 0.095 });
    playTone(context, output, ambienceInput, 440, 0.42, { at: 0.12, gain: 0.095 });
    playBreathSweep(context, output, ambienceInput, 0.56, { at: 0.05, startFrequency: 450, peakFrequency: 1080, gain: 0.13 });
    return;
  }

  if (sound === 'reject') {
    // A low velvet knock and fading breath leave the choice feeling gentle.
    playTone(context, output, ambienceInput, 98, 0.18, { gain: 0.16, type: 'sine' });
    playTone(context, output, ambienceInput, 164.81, 0.28, { at: 0.12, endFrequency: 123, gain: 0.1, type: 'triangle' });
    playBreathSweep(context, output, ambienceInput, 0.4, { at: 0.06, startFrequency: 900, peakFrequency: 480, gain: 0.1 });
    return;
  }

  // A warm low pulse opens into a rich, softly sustained finish chord.
  playTone(context, output, ambienceInput, 98, 0.48, { gain: 0.16, type: 'sine' });
  [293.66, 369.99, 440, 587.33].forEach((frequency, index) => {
    playTone(context, output, ambienceInput, frequency, 0.76, { at: index * 0.05, gain: 0.075 });
  });
  playBreathSweep(context, output, ambienceInput, 0.75, { at: 0.08, startFrequency: 420, peakFrequency: 1300, gain: 0.11 });
  playTone(context, output, ambienceInput, 783.99, 0.48, { at: 0.28, gain: 0.055 });
}

export function useGameSounds() {
  const [enabled, setEnabled] = useState(getInitialEnabled);
  const [volume, setVolumeState] = useState(getInitialVolume);
  const contextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const ambienceInputRef = useRef<GainNode | null>(null);
  const diceCupBufferRef = useRef<AudioBuffer | null>(null);
  const diceRollBufferRef = useRef<AudioBuffer | null>(null);
  const settingsRef = useRef({ enabled, volume });
  settingsRef.current = { enabled, volume };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.AudioContext) return;
    const context = contextRef.current ?? new window.AudioContext();
    contextRef.current = context;
    let cancelled = false;
    const loadSound = async (path: string) => {
      const response = await fetch(`${import.meta.env.BASE_URL}${path}`);
      if (!response.ok) throw new Error(`Unable to load sound: ${path}`);
      return context.decodeAudioData(await response.arrayBuffer());
    };
    void Promise.all([loadSound('sounds/dice-cup.mp3'), loadSound('sounds/dice-roll.mp3')])
      .then(([cupBuffer, rollBuffer]) => {
        if (cancelled) return;
        diceCupBufferRef.current = cupBuffer;
        diceRollBufferRef.current = rollBuffer;
      })
      .catch(() => {
        // If local audio assets fail to load, the generated foley fallback still works.
      });
    return () => {
      cancelled = true;
      diceCupBufferRef.current = null;
      diceRollBufferRef.current = null;
    };
  }, []);

  useEffect(() => {
    const context = contextRef.current;
    const masterGain = masterGainRef.current;
    if (!context || !masterGain) return;
    masterGain.gain.cancelScheduledValues(context.currentTime);
    const targetGain = enabled && volume > 0 ? (volume / 100) * 1.55 : 0;
    masterGain.gain.setTargetAtTime(targetGain, context.currentTime, 0.025);
  }, [enabled, volume]);

  const setVolume = useCallback((nextVolume: number) => {
    const safeVolume = Math.max(0, Math.min(100, Math.round(nextVolume)));
    setVolumeState(safeVolume);
    persistSetting(VOLUME_STORAGE_KEY, String(safeVolume));
  }, []);

  const toggle = useCallback(() => {
    const nextEnabled = !(enabled && volume > 0);
    setEnabled(nextEnabled);
    persistSetting(ENABLED_STORAGE_KEY, String(nextEnabled));
    if (nextEnabled && volume === 0) setVolume(DEFAULT_VOLUME);
  }, [enabled, setVolume, volume]);

  const play = useCallback((sound: GameSound) => {
    const settings = settingsRef.current;
    if (!settings.enabled || settings.volume === 0 || typeof window === 'undefined' || !window.AudioContext) return;

    try {
      const context = contextRef.current ?? new window.AudioContext();
      contextRef.current = context;
      let masterGain = masterGainRef.current;
      let ambienceInput = ambienceInputRef.current;

      if (!masterGain || !ambienceInput) {
        masterGain = context.createGain();
        masterGain.gain.value = (settings.volume / 100) * 1.55;
        const compressor = context.createDynamicsCompressor();
        compressor.threshold.value = -18;
        compressor.knee.value = 15;
        compressor.ratio.value = 5;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.22;
        masterGain.connect(compressor);
        compressor.connect(context.destination);

        const delay = context.createDelay(0.6);
        delay.delayTime.value = 0.17;
        const soften = context.createBiquadFilter();
        soften.type = 'lowpass';
        soften.frequency.value = 2100;
        const feedback = context.createGain();
        feedback.gain.value = 0.13;
        ambienceInput = context.createGain();
        ambienceInput.gain.value = 0.19;
        ambienceInput.connect(delay);
        delay.connect(soften);
        soften.connect(feedback);
        feedback.connect(delay);
        soften.connect(masterGain);

        masterGainRef.current = masterGain;
        ambienceInputRef.current = ambienceInput;
      }

      if (context.state === 'suspended') void context.resume().catch(() => undefined);
      if (sound === 'dice') {
        const cupBuffer = diceCupBufferRef.current;
        const rollBuffer = diceRollBufferRef.current;
        if (cupBuffer && rollBuffer) {
          const startAt = context.currentTime + 0.025;
          const startRecordedSegment = (buffer: AudioBuffer, at: number, duration: number, playbackRate: number) => {
            const source = context.createBufferSource();
            const boost = context.createGain();
            source.buffer = buffer;
            source.playbackRate.value = playbackRate;
            boost.gain.value = 1.6;
            source.connect(boost);
            boost.connect(masterGain!);
            source.start(at, 0, duration * playbackRate);
          };

          // Shake in the cup first, then let the real tabletop roll finish the gesture.
          startRecordedSegment(cupBuffer, startAt, 0.72, 0.98 + Math.random() * 0.08);
          startRecordedSegment(rollBuffer, startAt + 0.64, 1.3, 0.97 + Math.random() * 0.08);
          return;
        }

        const impacts = Array.from({ length: 13 }, (_, index) => {
          const progress = index / 12;
          return 0.02 + Math.pow(progress, 1.34) * 0.78 + (Math.random() - 0.5) * 0.026;
        });
        playDiceMotion(context, masterGain, ambienceInput, 0.91, impacts);
        return;
      }
      playSoundInContext(context, masterGain, ambienceInput, sound);
    } catch {
      // Audio is an enhancement; unsupported or blocked audio must not interrupt the game.
    }
  }, []);

  return { enabled, volume, toggle, setVolume, play };
}
