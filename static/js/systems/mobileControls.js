const INTERACTIVE_SELECTOR = 'button, input, select, textarea, a, [role="dialog"], .mobile-controls';

export class MobileControls {
    constructor({ root, gameContainer, onKeyChange, onInteract, onJournal, onPause, onLook }) {
        this.root = root;
        this.gameContainer = gameContainer;
        this.onKeyChange = onKeyChange;
        this.onInteract = onInteract;
        this.onJournal = onJournal;
        this.onPause = onPause;
        this.onLook = onLook;
        this.enabled = false;
        this.keys = new Set();
        this.joystickPointerId = null;
        this.lookPointerId = null;
        this.joystickOrigin = null;

        this.joystick = root.querySelector('.mobile-joystick');
        this.stick = root.querySelector('.mobile-joystick-stick');
        this.bindActionButton('[data-mobile-action="interact"]', onInteract);
        this.bindActionButton('[data-mobile-action="journal"]', onJournal);
        this.bindActionButton('[data-mobile-action="pause"]', onPause);
        this.bindJoystick();
        this.bindLook();
        this.setEnabled(false);
    }

    setEnabled(enabled) {
        this.enabled = Boolean(enabled);
        this.root.hidden = !this.enabled;
        if (!this.enabled) {
            this.resetJoystick();
            this.lookPointerId = null;
        }
    }

    bindActionButton(selector, action) {
        const button = this.root.querySelector(selector);
        button.addEventListener('click', event => {
            if (!this.enabled) return;
            event.preventDefault();
            action();
        });
    }

    bindJoystick() {
        this.joystick.addEventListener('pointerdown', event => {
            if (!this.enabled || this.joystickPointerId !== null) return;
            event.preventDefault();
            this.joystickPointerId = event.pointerId;
            this.joystick.setPointerCapture(event.pointerId);
            const bounds = this.joystick.getBoundingClientRect();
            this.joystickOrigin = {
                x: bounds.left + bounds.width / 2,
                y: bounds.top + bounds.height / 2,
                radius: Math.min(bounds.width, bounds.height) * 0.38
            };
            this.updateJoystick(event.clientX, event.clientY);
        });

        this.joystick.addEventListener('pointermove', event => {
            if (event.pointerId !== this.joystickPointerId) return;
            event.preventDefault();
            this.updateJoystick(event.clientX, event.clientY);
        });

        const release = event => {
            if (event.pointerId !== this.joystickPointerId) return;
            this.resetJoystick();
        };
        this.joystick.addEventListener('pointerup', release);
        this.joystick.addEventListener('pointercancel', release);
        this.joystick.addEventListener('lostpointercapture', release);
    }

    updateJoystick(clientX, clientY) {
        if (!this.joystickOrigin) return;
        let dx = (clientX - this.joystickOrigin.x) / this.joystickOrigin.radius;
        let dy = (clientY - this.joystickOrigin.y) / this.joystickOrigin.radius;
        const magnitude = Math.hypot(dx, dy);
        if (magnitude > 1) {
            dx /= magnitude;
            dy /= magnitude;
        }

        this.stick.style.setProperty('--stick-x', (dx * 34) + 'px');
        this.stick.style.setProperty('--stick-y', (dy * 34) + 'px');
        this.setKey('KeyA', dx < -0.22);
        this.setKey('KeyD', dx > 0.22);
        this.setKey('KeyW', dy < -0.22);
        this.setKey('KeyS', dy > 0.22);
    }

    resetJoystick() {
        this.joystickPointerId = null;
        this.joystickOrigin = null;
        this.stick.style.setProperty('--stick-x', '0px');
        this.stick.style.setProperty('--stick-y', '0px');
        ['KeyA', 'KeyD', 'KeyW', 'KeyS'].forEach(code => this.setKey(code, false));
    }

    bindLook() {
        this.gameContainer.addEventListener('pointerdown', event => {
            if (!this.enabled || event.pointerType !== 'touch' ||
                event.clientX < window.innerWidth / 2 ||
                event.target.closest(INTERACTIVE_SELECTOR)) return;
            event.preventDefault();
            this.lookPointerId = event.pointerId;
            this.lastLookPoint = { x: event.clientX, y: event.clientY };
        });

        window.addEventListener('pointermove', event => {
            if (!this.enabled || event.pointerId !== this.lookPointerId) return;
            event.preventDefault();
            const deltaX = event.clientX - this.lastLookPoint.x;
            const deltaY = event.clientY - this.lastLookPoint.y;
            this.lastLookPoint = { x: event.clientX, y: event.clientY };
            this.onLook(deltaX, deltaY);
        }, { passive: false });

        const releaseLook = event => {
            if (event.pointerId === this.lookPointerId) this.lookPointerId = null;
        };
        window.addEventListener('pointerup', releaseLook);
        window.addEventListener('pointercancel', releaseLook);
    }

    setKey(code, pressed) {
        if (pressed) {
            if (this.keys.has(code)) return;
            this.keys.add(code);
        } else {
            if (!this.keys.has(code)) return;
            this.keys.delete(code);
        }
        this.onKeyChange(code, pressed);
    }

}
