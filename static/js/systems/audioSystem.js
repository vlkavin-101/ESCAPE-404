export class AudioSystem {
    constructor() {
        this.ctx = null;
        this.ambientGain = null;
        this.started = false;
    }

    ensureStarted() {
        if (this.started) {
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return;
        }
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
            this.started = true;
            this.startAmbientHum();
        } catch {
            // Audio optional
        }
    }

    startAmbientHum() {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 52;
        gain.gain.value = 0.015;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 140;

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        this.ambientGain = gain;
    }

    playTone(freq, duration = 0.12, type = 'sine', volume = 0.05) {
        if (!this.ctx) return;
        try {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(volume, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch {
            // Ignore audio errors
        }
    }

    playBeep() {
        this.playTone(720, 0.08, 'square', 0.03);
    }

    playUnlock() {
        this.playTone(440, 0.12, 'triangle', 0.05);
        setTimeout(() => this.playTone(660, 0.18, 'triangle', 0.05), 110);
    }

    playError() {
        this.playTone(170, 0.22, 'sawtooth', 0.05);
    }

    playAlert() {
        this.playTone(220, 0.2, 'sawtooth', 0.045);
        setTimeout(() => this.playTone(185, 0.25, 'sawtooth', 0.045), 180);
    }
}
