const SAVE_KEY = 'escape404_state_v1';

export const CHAPTER_IDS = {
    CH1: 'CHAPTER 1 - THE TERMINAL',
    CH2: 'CHAPTER 2 - THE FORGOTTEN FACILITY',
    ARCHIVE_405: 'SUBJECT 405 ARCHIVE',
    CH3: 'CHAPTER 3 - THE TRUTH'
};

export function createDefaultState() {
    return {
        version: 1,
        currentChapter: CHAPTER_IDS.CH1,
        evidence: {
            voice_transcript_01: false,
            trial_observation: false,
            subject_405_note: false,
            personal_memory: false
        },
        solved: {
            ch1: false,        // MMXLIX -> 2049
            ch2: false,        // 2735 (+7 wheel) -> 9402
            archive405: false, // 405
            ch3: false         // ending chosen
        },
        power: {
            ch1_breaker: false,
            ch2_relay: false,
            ch3_sync: false
        },
        inventory: [], // e.g., ['TRANSCRIPT USB', 'FACILITY KEYCARD', 'ARCHIVE 405 TOKEN']
        archive405Unlocked: false,
        endingReached: null, // 'ESCAPE' | 'EXPOSE' | 'REBOOT'
        playerPosition: { x: 0, y: 1.7, z: 0 }
    };
}

function normalizeState(parsed) {
    const defaults = createDefaultState();
    return {
        ...defaults,
        ...parsed,
        evidence: { ...defaults.evidence, ...(parsed.evidence || {}) },
        solved: { ...defaults.solved, ...(parsed.solved || {}) },
        power: { ...defaults.power, ...(parsed.power || {}) },
        inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
        playerPosition: parsed.playerPosition && typeof parsed.playerPosition.x === 'number'
            ? parsed.playerPosition
            : defaults.playerPosition
    };
}

function isValidState(data) {
    if (!data || typeof data !== 'object' || data.version !== 1) return false;
    if (!Object.values(CHAPTER_IDS).includes(data.currentChapter)) return false;
    return true;
}

export class GameStateManager {
    constructor() {
        this.state = createDefaultState();
    }

    hasSavedGame() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return false;
            return isValidState(JSON.parse(raw));
        } catch {
            return false;
        }
    }

    async syncFromServer() {
        try {
            const res = await fetch('/api/save');
            if (!res.ok) return false;
            const data = await res.json();
            if (data && data.exists && isValidState(data.state)) {
                this.state = normalizeState(data.state);
                localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
                return true;
            }
        } catch {
            // Fallback silently to localStorage
        }
        return false;
    }

    load() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return false;
            const parsed = JSON.parse(raw);
            if (!isValidState(parsed)) return false;
            this.state = normalizeState(parsed);
            return true;
        } catch {
            return false;
        }
    }

    save() {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
        } catch {
            // Ignore storage errors
        }
        fetch('/api/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slot: 'default', state: this.state })
        }).catch(() => {
            // Keep localStorage save if server is unreachable
        });
        return true;
    }

    reset() {
        this.state = createDefaultState();
        try {
            localStorage.removeItem(SAVE_KEY);
        } catch {
            // Ignore storage errors
        }
        fetch('/api/save/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slot: 'default' })
        }).catch(() => {
            // Ignore network error during reset
        });
        return this.state;
    }

    addInventoryItem(itemName) {
        if (!this.state.inventory.includes(itemName)) {
            this.state.inventory.push(itemName);
            this.save();
        }
    }

    setPower(key, value = true) {
        if (Object.prototype.hasOwnProperty.call(this.state.power, key)) {
            this.state.power[key] = Boolean(value);
            this.save();
        }
    }

    collectEvidence(key) {
        if (Object.prototype.hasOwnProperty.call(this.state.evidence, key)) {
            this.state.evidence[key] = true;
            this.save();
        }
    }

    markSolved(key) {
        if (Object.prototype.hasOwnProperty.call(this.state.solved, key)) {
            this.state.solved[key] = true;
            if (key === 'ch2') {
                this.state.archive405Unlocked = true;
            }
            this.save();
        }
    }

    setChapter(chapterId, position) {
        this.state.currentChapter = chapterId;
        if (position) {
            this.state.playerPosition = { x: position.x, y: position.y, z: position.z };
        }
        this.save();
    }

    setEnding(endingId) {
        this.state.endingReached = endingId;
        this.state.solved.ch3 = true;
        this.save();
    }

    getEvidenceCount() {
        return Object.values(this.state.evidence).filter(Boolean).length;
    }
}
