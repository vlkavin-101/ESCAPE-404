export class ChapterTransition {

    constructor(chapterManager, camera, controls) {

        this.chapterManager = chapterManager;
        this.camera = camera;
        this.controls = controls;

    }

    switchChapter(chapterName, position) {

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

        console.log('Transitioned to:', chapterName);

    }

}