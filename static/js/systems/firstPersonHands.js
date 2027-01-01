import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const REQUIRED_CLIPS = ['WakeTwitch', 'RaiseHand', 'PushUp', 'Idle'];

function disposeModel(root) {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    root.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        const objectMaterials = Array.isArray(object.material)
            ? object.material
            : object.material ? [object.material] : [];
        objectMaterials.forEach(material => {
            materials.add(material);
            Object.values(material).forEach(value => {
                if (value && value.isTexture) textures.add(value);
            });
        });
    });
    textures.forEach(texture => texture.dispose());
    materials.forEach(material => material.dispose());
    geometries.forEach(geometry => geometry.dispose());
}

export async function loadFirstPersonHands(camera, url) {
    let gltf;
    try {
        gltf = await new GLTFLoader().loadAsync(url);
    } catch (error) {
        throw new Error('Unable to load the first-person hands model at ' + url + ': ' + error.message);
    }

    const root = gltf.scene;
    let hasRig = false;
    root.traverse(object => {
        if (object.isSkinnedMesh && object.skeleton && object.skeleton.bones.length > 0) {
            hasRig = true;
        }
    });

    const availableClips = new Set(gltf.animations.map(clip => clip.name));
    const missingClips = REQUIRED_CLIPS.filter(name => !availableClips.has(name));
    if (!hasRig || missingClips.length > 0) {
        disposeModel(root);
        const details = [
            !hasRig ? 'a skinned hand/forearm rig' : '',
            missingClips.length ? 'animation clips: ' + missingClips.join(', ') : ''
        ].filter(Boolean).join('; ');
        throw new Error('The hands GLB must contain ' + details + '.');
    }

    root.name = 'Cinematic First-Person Hands';
    root.position.set(0.13, -0.28, -0.43);
    root.rotation.set(0, 0, 0);
    root.scale.setScalar(1);
    root.visible = false;
    root.traverse(object => {
        if (object.isMesh) object.frustumCulled = false;
    });
    camera.add(root);

    const mixer = new THREE.AnimationMixer(root);
    const actions = new Map(gltf.animations.map(clip => [
        clip.name,
        mixer.clipAction(clip)
    ]));
    let currentAction = null;

    function play(name, fadeSeconds = 0.3) {
        const nextAction = actions.get(name);
        if (!nextAction) {
            throw new Error('First-person hands animation is unavailable: ' + name);
        }
        nextAction.reset();
        nextAction.setLoop(
            name === 'Idle' ? THREE.LoopRepeat : THREE.LoopOnce,
            name === 'Idle' ? Infinity : 1
        );
        nextAction.clampWhenFinished = name !== 'Idle';
        nextAction.play();
        if (currentAction && currentAction !== nextAction) {
            currentAction.crossFadeTo(nextAction, fadeSeconds, true);
        } else {
            nextAction.fadeIn(fadeSeconds);
        }
        currentAction = nextAction;
    }

    return {
        root,
        play,
        setVisible(visible) {
            root.visible = visible;
        },
        update(delta) {
            mixer.update(delta);
        },
        dispose() {
            mixer.stopAllAction();
            camera.remove(root);
            disposeModel(root);
        }
    };
}
