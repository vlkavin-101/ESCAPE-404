import * as THREE from 'three';

export class ChapterManager {

    constructor(scene) {
        this.scene = scene;
        this.currentChapter = null;
        this.chapterGroup = new THREE.Group();

        this.scene.add(this.chapterGroup);
    }

    clearChapter() {

        this.chapterGroup.traverse((object) => {

            if (object.geometry) {
                object.geometry.dispose();
            }

            if (object.material) {

                const materials = Array.isArray(object.material)
                    ? object.material
                    : [object.material];

                materials.forEach((material) => {
                    material.dispose();
                });

            }

        });

        this.chapterGroup.clear();

        this.currentChapter = null;
    }

    setChapter(chapterName) {

        this.clearChapter();

        this.currentChapter = chapterName;

        console.log('Current Chapter:', chapterName);

    }

}