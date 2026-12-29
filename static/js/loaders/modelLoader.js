import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

export function loadModel(scene, modelPath, position = { x: 0, y: 0, z: 0 }) {

    loader.load(
        modelPath,

        (gltf) => {
            const model = gltf.scene;

            model.position.set(
                position.x,
                position.y,
                position.z
            );

            scene.add(model);

            console.log("3D Model Loaded:", modelPath);
        },

        undefined,

        (error) => {
            console.error("Model Loading Failed:", error);
        }
    );
}