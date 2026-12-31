import * as THREE from 'three';

export class ChapterManager {

    constructor(scene) {
        this.scene = scene;
        this.chapters = new Map();
        this.currentChapter = null;
        this.chapterAccessPolicy = null;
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

    setChapterAccessPolicy(policy) {
        if (typeof policy !== 'function') {
            throw new TypeError('Chapter access policy must be a function');
        }
        this.chapterAccessPolicy = policy;
    }

    loadChapter(chapterName) {

        if (!this.chapters.has(chapterName)) {
            console.error('Chapter not found:', chapterName);
            return false;
        }

        if (!this.chapterAccessPolicy || !this.chapterAccessPolicy(chapterName)) {
            return false;
        }

        this.unloadCurrentChapter();

        const chapterGroup = this.chapters.get(chapterName);

        this.scene.add(chapterGroup);

        this.currentChapter = chapterName;

        console.log('Loaded Chapter:', chapterName);
        return true;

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