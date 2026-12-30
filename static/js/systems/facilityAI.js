export class FacilityAI {
    constructor(bannerElement, logCallback = null) {
        this.bannerElement = bannerElement;
        this.logCallback = logCallback;
        this.logs = [];
        this.timer = null;
        this.lastMessageAt = 0;
    }

    speak(message, { force = false } = {}) {
        const now = Date.now();
        if (!force && now - this.lastMessageAt < 4500) {
            return;
        }
        this.lastMessageAt = now;
        this.logs.unshift(`[MNEMOSYNE AI] ${message}`);
        if (this.logs.length > 20) this.logs.pop();

        if (this.bannerElement) {
            this.bannerElement.textContent = `MNEMOSYNE AI: "${message}"`;
            this.bannerElement.style.display = 'block';
            if (this.timer) clearTimeout(this.timer);
            this.timer = setTimeout(() => {
                this.bannerElement.style.display = 'none';
            }, 5200);
        }
        if (typeof this.logCallback === 'function') {
            this.logCallback(message);
        }
    }

    onChapterEnter(chapterName) {
        if (chapterName.includes('CHAPTER 1')) {
            this.speak('Subject 404 detected. Restore terminal power before you ask who you are.', { force: true });
        } else if (chapterName.includes('CHAPTER 2')) {
            this.speak('You shouldn’t remember this facility. The lab logs were sealed for your protection.', { force: true });
        } else if (chapterName.includes('SUBJECT 405')) {
            this.speak('WARNING: Unauthorized archive entry. Subject 405 does not exist. Turn back.', { force: true });
        } else if (chapterName.includes('CHAPTER 3')) {
            this.speak('Welcome back, Architect. The Memory Core remembers everything you chose to forget.', { force: true });
        }
    }

    onWrongCode() {
        this.speak('Incorrect input. Memory integrity drifting.');
    }

    getRecentLogs() {
        return this.logs;
    }
}
