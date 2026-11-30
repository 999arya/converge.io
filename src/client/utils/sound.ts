class SoundEffects {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private ambientAudio: HTMLAudioElement | null = null;
  private gestureListenersAttached = false;
  private hasUserGesture = false;
  private keepAliveTimer: number | null = null;
  private readonly ambientVolume = 0.3;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.isMuted = localStorage.getItem('converge_sound_muted') === 'true';
      } catch {
        // Storage access fallback
      }
    }
  }

  private getContext(): AudioContext | null {
    if (this.isMuted) return null;
    if (typeof window === 'undefined' || !window.AudioContext) return null;

    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new window.AudioContext();
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }

      return this.ctx;
    } catch {
      return null;
    }
  }

  private getSoundContext(): AudioContext | null {
    return this.getContext();
  }

  private getAmbientAudio(): HTMLAudioElement | null {
    if (typeof document === 'undefined') return null;

    if (!this.ambientAudio) {
      const existing = document.getElementById('converge-ambient-audio');
      if (existing instanceof HTMLAudioElement) {
        this.ambientAudio = existing;
      } else {
        const audio = document.createElement('audio');
        audio.id = 'converge-ambient-audio';
        audio.src = '/ambience.wav';
        audio.loop = true;
        audio.preload = 'auto';
        audio.setAttribute('playsinline', '');
        document.body.appendChild(audio);
        this.ambientAudio = audio;
      }
    }

    this.ambientAudio.volume = this.isMuted ? 0 : this.ambientVolume;
    return this.ambientAudio;
  }

  private tryStartAmbient(): void {
    const audio = this.getAmbientAudio();
    if (!audio || this.isMuted || !audio.paused) return;

    try {
      const playPromise = audio.play();
      if (playPromise) {
        void playPromise.catch(() => {});
      }
    } catch {
      // Playback will resume on the next trusted gesture.
    }
  }

  public startBackgroundSound(): void {
    this.hasUserGesture = true;
    this.tryStartAmbient();
  }

  public prepareBackgroundSound(): void {
    if (typeof window === 'undefined' || this.gestureListenersAttached) return;
    this.gestureListenersAttached = true;

    const resume = () => {
      if (this.isMuted || document.hidden) return;
      this.hasUserGesture = true;
      // Create/resume the WebAudio context inside the trusted gesture so later
      // success/error cues are not blocked by autoplay restrictions.
      this.getSoundContext();
      this.tryStartAmbient();
    };

    const handleVisibility = () => {
      const audio = this.getAmbientAudio();
      if (!audio) return;

      if (document.hidden || this.isMuted) {
        audio.pause();
        return;
      }

      if (this.hasUserGesture) {
        this.tryStartAmbient();
      }
    };

    window.addEventListener('pointerdown', resume, { passive: true });
    window.addEventListener('keydown', resume);
    window.addEventListener('focus', resume);
    document.addEventListener('visibilitychange', handleVisibility);

    if (this.keepAliveTimer === null) {
      this.keepAliveTimer = window.setInterval(() => {
        if (this.hasUserGesture && !this.isMuted && !document.hidden) {
          this.tryStartAmbient();
        }
      }, 1000);
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('converge_sound_muted', this.isMuted.toString());
      } catch {
        // Fallback if localStorage unavailable
      }
    }

    const audio = this.getAmbientAudio();
    if (audio) {
      audio.volume = this.isMuted ? 0 : this.ambientVolume;
      if (this.isMuted) {
        audio.pause();
      }
    }

    if (!this.isMuted) {
      this.hasUserGesture = true;
      this.tryStartAmbient();
    }

    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public playClick(): void {
    const ctx = this.getSoundContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      /* Audio restriction handled */
    }
  }

  public playSelect(): void {
    const ctx = this.getSoundContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(587.33, ctx.currentTime + 0.04);

      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch {
      /* Audio restriction handled */
    }
  }

  public playDeselect(): void {
    const ctx = this.getSoundContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.06);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    } catch {
      /* Audio restriction handled */
    }
  }

  public playSuccess(): void {
    const ctx = this.getSoundContext();
    if (!ctx) return;

    try {
      const notes = [392, 523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = ctx.currentTime + idx * 0.08;

        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.09, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.12);
      });
    } catch {
      /* Audio restriction handled */
    }
  }

  public playError(): void {
    const ctx = this.getSoundContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.setValueAtTime(110, ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {
      /* Audio restriction handled */
    }
  }

  public playWinFanfare(): void {
    const ctx = this.getSoundContext();
    if (!ctx) return;

    try {
      const notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = ctx.currentTime + idx * 0.07;
        const duration = idx === notes.length - 1 ? 0.35 : 0.1;

        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.12, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration);
      });
    } catch {
      /* Audio restriction handled */
    }
  }
}

export const sounds = new SoundEffects();
