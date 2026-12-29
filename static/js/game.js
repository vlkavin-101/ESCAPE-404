import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { createTerminal } from './objects/terminal.js';
import { loadModel } from './loaders/modelLoader.js';
import { ChapterManager } from './systems/chapterManager.js';

// ==========================================
// 1. SCENE SETUP
// ==========================================

const scene = new THREE.Scene();
// CHAPTER MANAGEMENT
const chapterManager = new ChapterManager(scene);

chapterManager.setChapter('CHAPTER 1 - THE TERMINAL');
// CHAPTER 1 OBJECT GROUP
const chapterGroup = chapterManager.chapterGroup;

scene.background = new THREE.Color(0x080808);

scene.fog = new THREE.Fog(0x080808, 5, 22);

// ==========================================
// 2. CAMERA
// ==========================================

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);

camera.position.set(0, 1.7, 0);

// ==========================================
// 3. RENDERER
// ==========================================

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

renderer.shadowMap.enabled = true;

renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.getElementById('game-container').appendChild(renderer.domElement);

// ==========================================
// 4. FIRST PERSON CONTROLS
// ==========================================

const controls = new PointerLockControls(camera, document.body);

const startButton = document.getElementById('start-button');
const startScreen = document.getElementById('start-screen');
const crosshair = document.getElementById('crosshair');

// Terminal interaction elements
const interactionPrompt = document.getElementById('interaction-prompt');
const terminalInterface = document.getElementById('terminal-interface');
const closeTerminal = document.getElementById('close-terminal');

let terminalOpen = false;

startButton.addEventListener('click', () => {
    controls.lock();
});

controls.addEventListener('lock', () => {
    startScreen.style.display = 'none';
    crosshair.style.display = 'block';
});

controls.addEventListener('unlock', () => {

    crosshair.style.display = 'none';
    interactionPrompt.style.display = 'none';

    if (!terminalOpen) {
        startScreen.style.display = 'flex';
    }

});

// ==========================================
// 5. ROOM DIMENSIONS
// ==========================================

const roomWidth = 12;
const roomHeight = 5;
const roomDepth = 12;

// ==========================================
// 6. FLOOR
// ==========================================

const floorGeometry = new THREE.PlaneGeometry(
    roomWidth,
    roomDepth
);

const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0x252525,
    roughness: 0.9
});

const floor = new THREE.Mesh(
    floorGeometry,
    floorMaterial
);

floor.rotation.x = -Math.PI / 2;
floor.position.y = 0;

floor.receiveShadow = true;

chapterGroup.add(floor);

// ==========================================
// 7. WALLS
// ==========================================

const wallMaterial = new THREE.MeshStandardMaterial({
    color: 0x292929,
    roughness: 0.85
});

function createWall(width, height, depth, x, y, z) {

    const geometry = new THREE.BoxGeometry(
        width,
        height,
        depth
    );

    const wall = new THREE.Mesh(
        geometry,
        wallMaterial
    );

    wall.position.set(x, y, z);

    wall.castShadow = true;
    wall.receiveShadow = true;

    chapterGroup.add(wall);

}

// Back wall
createWall(12, 5, 0.3, 0, 2.5, -6);

// Front wall
createWall(12, 5, 0.3, 0, 2.5, 6);

// Left wall
createWall(0.3, 5, 12, -6, 2.5, 0);

// Right wall
createWall(0.3, 5, 12, 6, 2.5, 0);

// ==========================================
// 8. CEILING
// ==========================================

const ceilingGeometry = new THREE.PlaneGeometry(12, 12);

const ceilingMaterial = new THREE.MeshStandardMaterial({
    color: 0x151515,
    side: THREE.DoubleSide
});

const ceiling = new THREE.Mesh(
    ceilingGeometry,
    ceilingMaterial
);

ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = 5;

chapterGroup.add(ceiling);

// ==========================================
// 9. LIGHTING
// ==========================================

const ambientLight = new THREE.AmbientLight(
    0xffffff,
    0.35
);

chapterGroup.add(ambientLight);

const mainLight = new THREE.PointLight(
    0xff3030,
    35,
    15
);

mainLight.position.set(0, 3.8, 0);

mainLight.castShadow = true;

chapterGroup.add(mainLight);

const secondaryLight = new THREE.PointLight(
    0xffffff,
    20,
    12
);

secondaryLight.position.set(3, 3.5, -3);

chapterGroup.add(secondaryLight);

// ==========================================
// 10. PLAYER MOVEMENT
// ==========================================

const keys = {};

document.addEventListener('keydown', (event) => {
    keys[event.code] = true;
});

document.addEventListener('keyup', (event) => {
    keys[event.code] = false;
});

const clock = new THREE.Clock();

function updateMovement(delta) {

    if (!controls.isLocked) return;

    const speed = 4;

    const movement = speed * delta;

    if (keys['KeyW']) {
        controls.moveForward(movement);
    }

    if (keys['KeyS']) {
        controls.moveForward(-movement);
    }

    if (keys['KeyA']) {
        controls.moveRight(-movement);
    }

    if (keys['KeyD']) {
        controls.moveRight(movement);
    }

    // Keep player inside the room

    camera.position.x = THREE.MathUtils.clamp(
        camera.position.x,
        -5.2,
        5.2
    );

    camera.position.z = THREE.MathUtils.clamp(
        camera.position.z,
        -5.2,
        5.2
    );

    camera.position.y = 1.7;

}

// ==========================================
// CHAPTER 2 - LABORATORY MODEL
// ==========================================

loadModel(
    chapterGroup,
    '/static/models/environment/chapter2/laboratory.glb',
    { x: 0, y: 0, z: 0 }
);

// ==========================================
// 11. COMPUTER TERMINAL
// ==========================================

const terminal = createTerminal(chapterGroup);

// ==========================================
// TERMINAL INTERACTION SYSTEM
// ==========================================

const terminalPosition = new THREE.Vector3(0, 1.7, -4);

function checkTerminalDistance() {

    if (!controls.isLocked || terminalOpen) {
        interactionPrompt.style.display = 'none';
        return;
    }

    const distance = camera.position.distanceTo(terminalPosition);

    if (distance < 2.8) {
        interactionPrompt.style.display = 'block';
    } else {
        interactionPrompt.style.display = 'none';
    }

}

// Open terminal using E key
document.addEventListener('keydown', (event) => {

    if (
        event.code === 'KeyE' &&
        controls.isLocked &&
        !terminalOpen
    ) {

        const distance = camera.position.distanceTo(terminalPosition);

        if (distance < 2.8) {

            terminalOpen = true;

            terminalInterface.style.display = 'flex';

            controls.unlock();

        }

    }

});

// Close terminal
closeTerminal.addEventListener('click', () => {

    terminalOpen = false;

    terminalInterface.style.display = 'none';

    interactionPrompt.style.display = 'none';

    crosshair.style.display = 'none';

    startScreen.style.display = 'flex';

});

// ==========================================
// 11. ANIMATION LOOP
// ==========================================

function animate() {

    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    updateMovement(delta);

    checkTerminalDistance();

    renderer.render(scene, camera);

}

animate();

// ==========================================
// 12. WINDOW RESIZE
// ==========================================

window.addEventListener('resize', () => {

    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

});