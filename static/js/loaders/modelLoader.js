import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';

const loader = new GLTFLoader();

export function loadModel(scene, modelPath, position = { x: 0, y: 0, z: 0 }, onBounds) {

    loader.load(
        modelPath,

        (gltf) => {

            const model = gltf.scene;
            model.scale.set(3, 3, 3);

            model.position.set(
                position.x,
                position.y,
                position.z
            );

            // Calculate model dimensions
            const box = new THREE.Box3().setFromObject(model);

            const size = new THREE.Vector3();

            box.getSize(size);

            console.log("3D Model Loaded:", modelPath);
            console.log("Model Dimensions:", size);

            scene.add(model);
            if (onBounds) onBounds(box);

        },

        undefined,

        (error) => {
            console.error("Model Loading Failed:", error);
        }
    );
}