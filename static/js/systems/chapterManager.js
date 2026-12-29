import * as THREE from 'three';

export class ChapterManager {

    constructor(scene) {
        this.scene = scene;
        this.chapters = new Map();
        this.currentChapter = null;
    }

    createChapter(chapterName) {

        if (this.chapters.has(chapterName)) {
            return this.chapters.get(chapterName);
        }

        const chapterGroup = new THREE.Group();

        chapterGroup.name = chapterName;

        this.chapters.set(chapterName, chapterGroup);

        return chapterGroup;
    }

    loadChapter(chapterName) {

        if (!this.chapters.has(chapterName)) {
            console.error('Chapter not found:', chapterName);
            return;
        }

        this.unloadCurrentChapter();

        const chapterGroup = this.chapters.get(chapterName);

        this.scene.add(chapterGroup);

        this.currentChapter = chapterName;

        console.log('Loaded Chapter:', chapterName);

    }

    unloadCurrentChapter() {

        if (!this.currentChapter) return;

        const currentGroup = this.chapters.get(this.currentChapter);

        if (currentGroup) {
            this.scene.remove(currentGroup);
        }

        this.currentChapter = null;

    }

}