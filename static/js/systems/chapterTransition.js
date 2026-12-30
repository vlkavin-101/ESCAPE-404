export class ChapterTransition {

    constructor(chapterManager, camera, controls) {

        this.chapterManager = chapterManager;
        this.camera = camera;
        this.controls = controls;

    }

    switchChapter(chapterName, position) {
        // Keep pointer lock during chapter changes. Unlocking here triggers
        // the pause screen and can accidentally restart the opening cutscene.
        // Do not move the player unless the chapter manager accepted the gate.
        if (!this.chapterManager.loadChapter(chapterName)) {
            return false;
        }

        // Move player to new location
        this.camera.position.set(
            position.x,
            position.y,
            position.z
        );

        console.log('Transitioned to:', chapterName);
        return true;

    }

}