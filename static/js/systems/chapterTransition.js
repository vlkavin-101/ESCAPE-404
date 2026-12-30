export class ChapterTransition {

    constructor(chapterManager, camera, controls, onTransition = null) {

        this.chapterManager = chapterManager;
        this.camera = camera;
        this.controls = controls;
        this.onTransition = onTransition;

    }

    switchChapter(chapterName, position = { x: 0, y: 1.7, z: 0 }) {

        // Unlock mouse controls
        if (this.controls.isLocked) {
            this.controls.unlock();
        }

        // Load requested chapter
        this.chapterManager.loadChapter(chapterName);

        // Move player to new location
        this.camera.position.set(
            position.x,
            position.y,
            position.z
        );

        if (typeof this.onTransition === 'function') {
            this.onTransition(chapterName, position);
        }

        console.log('Transitioned to:', chapterName);

    }

}