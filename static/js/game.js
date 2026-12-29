import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { createTerminal } from './objects/terminal.js';
import { loadModel } from './loaders/modelLoader.js';
import { ChapterManager } from './systems/chapterManager.js';
import { ChapterTransition } from './systems/chapterTransition.js';
import { createChapterDoor } from './objects/chapterDoor.js';
import { createResearchConsole } from './objects/researchConsole.js';
import { createMainframePanel } from './objects/mainframePanel.js';

// ==========================================
// 1. SCENE SETUP
// ==========================================

const scene = new THREE.Scene();
// CHAPTER MANAGEMENT
const chapterManager = new ChapterManager(scene);

// CREATE CHAPTER 1
const chapterGroup = chapterManager.createChapter(
    'CHAPTER 1 - THE TERMINAL'
);

// CREATE CHAPTER 2
const chapter2Group = chapterManager.createChapter(
    'CHAPTER 2 - THE FORGOTTEN FACILITY'
);

// LOAD CHAPTER 1
chapterManager.loadChapter('CHAPTER 1 - THE TERMINAL');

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

// CHAPTER TRANSITION SYSTEM
const chapterTransition = new ChapterTransition(
    chapterManager,
    camera,
    controls
);

const startButton = document.getElementById('start-button');
const startScreen = document.getElementById('start-screen');
const crosshair = document.getElementById('crosshair');

// Terminal interaction elements
const interactionPrompt = document.getElementById('interaction-prompt');
const terminalInterface = document.getElementById('terminal-interface');
const closeTerminal = document.getElementById('close-terminal');
const archiveInterface = document.getElementById('archive-interface');
const closeArchive = document.getElementById('close-archive');
const mainframeInterface = document.getElementById('mainframe-interface');
const closeMainframe = document.getElementById('close-mainframe');

let terminalOpen = false;
let currentChapterName = 'CHAPTER 1 - THE TERMINAL';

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
// CHAPTER 2 - FLOOR
// ==========================================

const chapter2FloorGeometry = new THREE.PlaneGeometry(
    roomWidth,
    roomDepth
);

const chapter2FloorMaterial = new THREE.MeshStandardMaterial({
    color: 0x252525,
    roughness: 0.9
});

const chapter2Floor = new THREE.Mesh(
    chapter2FloorGeometry,
    chapter2FloorMaterial
);

chapter2Floor.rotation.x = -Math.PI / 2;
chapter2Floor.position.y = 0;
chapter2Floor.receiveShadow = true;

chapter2Group.add(chapter2Floor);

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

// CHAPTER 1 EXIT DOOR
const chapter1Door = createChapterDoor(
    chapterGroup,
    { x: 0, y: 0, z: -5.7 }
);

// Chapter 2 return door
const chapter2Door = createChapterDoor(
    chapter2Group,
    { x: 0, y: 0, z: 5.7 }
);

// ==========================================
// CHAPTER 2 - WALLS
// ==========================================

const chapter2WallMaterial = new THREE.MeshStandardMaterial({
    color: 0x292929,
    roughness: 0.85
});

function createChapter2Wall(width, height, depth, x, y, z) {

    const geometry = new THREE.BoxGeometry(
        width,
        height,
        depth
    );

    const wall = new THREE.Mesh(
        geometry,
        chapter2WallMaterial
    );

    wall.position.set(x, y, z);

    wall.castShadow = true;
    wall.receiveShadow = true;

    chapter2Group.add(wall);
}

// Back wall
createChapter2Wall(12, 5, 0.3, 0, 2.5, -6);

// Front wall
createChapter2Wall(12, 5, 0.3, 0, 2.5, 6);

// Left wall
createChapter2Wall(0.3, 5, 12, -6, 2.5, 0);

// Right wall
createChapter2Wall(0.3, 5, 12, 6, 2.5, 0);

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
// CHAPTER 2 - CEILING
// ==========================================

const chapter2CeilingGeometry = new THREE.PlaneGeometry(12, 12);

const chapter2CeilingMaterial = new THREE.MeshStandardMaterial({
    color: 0x151515,
    side: THREE.DoubleSide
});

const chapter2Ceiling = new THREE.Mesh(
    chapter2CeilingGeometry,
    chapter2CeilingMaterial
);

chapter2Ceiling.rotation.x = Math.PI / 2;
chapter2Ceiling.position.y = 5;

chapter2Group.add(chapter2Ceiling);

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
// CHAPTER 2 - LIGHTING
// ==========================================

const chapter2AmbientLight = new THREE.AmbientLight(
    0xffffff,
    0.6
);

chapter2Group.add(chapter2AmbientLight);

const chapter2MainLight = new THREE.PointLight(
    0xff3030,
    35,
    15
);

chapter2MainLight.position.set(0, 3.8, 0);
chapter2MainLight.castShadow = true;

chapter2Group.add(chapter2MainLight);

const chapter2SecondaryLight = new THREE.PointLight(
    0xffffff,
    30,
    15
);

chapter2SecondaryLight.position.set(3, 3.5, -3);

chapter2Group.add(chapter2SecondaryLight);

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
    chapter2Group,
    '/static/models/environment/chapter2/laboratory.glb',
    { x: 0, y: 0, z: 0 }
);

// Chapter 2 research archive interactable
createResearchConsole(chapter2Group);
createMainframePanel(chapter2Group);

// ==========================================
// 11. COMPUTER TERMINAL
// ==========================================

const terminal = createTerminal(chapterGroup);

// ==========================================
// TERMINAL INTERACTION SYSTEM
// ==========================================

const terminalPosition = new THREE.Vector3(4, 1.7, 0);
const doorPosition = new THREE.Vector3(0, 1.7, -4.8);
const chapter2ReturnPosition = new THREE.Vector3(0, 1.7, 4.8);
const archivePosition = new THREE.Vector3(-4.45, 1.7, 0);
const mainframePosition = new THREE.Vector3(4.45, 1.7, 0);
let mainframeUnlocked = false;
let doorUnlocked = false;
let archiveRecovered = false;
const terminalInput = document.getElementById('terminal-password');
const terminalFeedback = document.getElementById('terminal-feedback');
const passwordForm = document.getElementById('password-form');

function updateChapterHud(chapterNumber, objective) {
    document.querySelector('.level-info').innerHTML =
        `ESCAPE 404 <span>// LEVEL 0${chapterNumber}</span>`;
    document.querySelector('.objective').textContent = objective;
    startButton.textContent = 'RESUME';
}

function transitionToChapter(chapterName, position, chapterNumber, objective) {
    currentChapterName = chapterName;
    chapterTransition.switchChapter(chapterName, position);
    updateChapterHud(chapterNumber, objective);
}

function checkTerminalDistance() {
    if (!controls.isLocked || terminalOpen) {
        interactionPrompt.style.display = 'none';
        return;
    }

    if (currentChapterName === 'CHAPTER 1 - THE TERMINAL') {
        const terminalDistance = camera.position.distanceTo(terminalPosition);
        const doorDistance = camera.position.distanceTo(doorPosition);

        if (terminalDistance < 2.8) {
            interactionPrompt.textContent = 'PRESS [E] TO ACCESS TERMINAL';
            interactionPrompt.style.display = 'block';
        } else if (doorDistance < 2.5) {
            interactionPrompt.textContent = doorUnlocked
                ? 'PRESS [E] TO ENTER CHAPTER 2'
                : 'ACCESS DENIED // TERMINAL CLEARANCE REQUIRED';
            interactionPrompt.style.display = 'block';
        } else {
            interactionPrompt.style.display = 'none';
        }
        return;
    }

    if (currentChapterName === 'CHAPTER 2 - THE FORGOTTEN FACILITY') {
        const archiveDistance = camera.position.distanceTo(archivePosition);
        const mainframeDistance = camera.position.distanceTo(mainframePosition);
        const returnDistance = camera.position.distanceTo(chapter2ReturnPosition);

        if (archiveDistance < 2.5) {
            interactionPrompt.textContent = 'PRESS [E] TO ACCESS RESEARCH ARCHIVE';
            interactionPrompt.style.display = 'block';
        } else if (mainframeDistance < 2.5 && !mainframeUnlocked) {
            interactionPrompt.textContent = 'PRESS [E] TO ACCESS MAINFRAME';
            interactionPrompt.style.display = 'block';
        } else if (returnDistance < 2.5) {
            interactionPrompt.textContent = 'PRESS [E] TO RETURN TO THE TERMINAL';
            interactionPrompt.style.display = 'block';
        } else {
            interactionPrompt.style.display = 'none';
        }
    }
}

// Chapter-aware interaction handler
document.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyE' || event.repeat || !controls.isLocked || terminalOpen) return;

    if (currentChapterName === 'CHAPTER 1 - THE TERMINAL') {
        const terminalDistance = camera.position.distanceTo(terminalPosition);
        const doorDistance = camera.position.distanceTo(doorPosition);

        if (terminalDistance < 2.8) {
            terminalOpen = true;
            terminalInterface.style.display = 'flex';
            terminalInput.focus();
            controls.unlock();
            return;
        }

        if (doorDistance < 2.5 && doorUnlocked) {
            transitionToChapter(
                'CHAPTER 2 - THE FORGOTTEN FACILITY',
                { x: 0, y: 1.7, z: 4.5 },
                2,
                'OBJECTIVE: FIND THE RESEARCH ARCHIVE'
            );
        }
        return;
    }

    if (currentChapterName === 'CHAPTER 2 - THE FORGOTTEN FACILITY') {
        const archiveDistance = camera.position.distanceTo(archivePosition);
        const mainframeDistance = camera.position.distanceTo(mainframePosition);
        const returnDistance = camera.position.distanceTo(chapter2ReturnPosition);

        if (archiveDistance < 2.5) {
            terminalOpen = true;
            archiveInterface.style.display = 'flex';
            controls.unlock();
            if (!archiveRecovered) {
                archiveRecovered = true;
                document.querySelector('.objective').textContent =
                    'OBJECTIVE: USE THE ARCHIVE CHECKSUM AT THE MAINFRAME';
            }
            return;
        }

        if (mainframeDistance < 2.5 && !mainframeUnlocked) {
            terminalOpen = true;
            mainframeInterface.style.display = 'flex';
            document.getElementById('mainframe-code').focus();
            controls.unlock();
            return;
        }

        if (returnDistance < 2.5) {
            transitionToChapter(
                'CHAPTER 1 - THE TERMINAL',
                { x: 0, y: 1.7, z: -4.5 },
                1,
                mainframeUnlocked
                    ? 'CHAPTER 2 COMPLETE: MAINFRAME ACCESS RESTORED'
                    : archiveRecovered
                        ? 'OBJECTIVE: SUBJECT 404 INITIATED THE MEMORY TRANSFER'
                        : 'OBJECTIVE: EXPLORE THE ROOM'
            );
        }
    }
});

// Chapter 1 access code puzzle
passwordForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (terminalInput.value.trim() === '2049') {
        doorUnlocked = true;
        terminalFeedback.textContent = 'ACCESS GRANTED // EXIT DOOR UNLOCKED';
        terminalFeedback.className = 'terminal-success';
        terminalInput.disabled = true;
        passwordForm.querySelector('button').disabled = true;
    } else {
        terminalFeedback.textContent = 'ACCESS DENIED // INCORRECT ACCESS CODE';
        terminalFeedback.className = 'terminal-warning';
        terminalInput.select();
    }
});

// Chapter 2 mainframe checksum puzzle
const mainframeForm = document.getElementById('mainframe-form');
const mainframeCode = document.getElementById('mainframe-code');
const mainframeFeedback = document.getElementById('mainframe-feedback');
mainframeForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!archiveRecovered) {
        mainframeFeedback.textContent = 'ACCESS DENIED // RECOVER THE ARCHIVE FIRST';
        return;
    }
    if (mainframeCode.value.trim() === '9402') {
        mainframeUnlocked = true;
        mainframeFeedback.textContent = 'EXECUTIVE CLEARANCE ACCEPTED // MAINFRAME ACCESS RESTORED';
        mainframeFeedback.className = 'terminal-success';
        mainframeForm.querySelector('button').disabled = true;
        document.querySelector('.objective').textContent =
            'CHAPTER 2 COMPLETE: MAINFRAME ACCESS RESTORED';
    } else {
        mainframeFeedback.textContent = 'ACCESS DENIED // CHECKSUM INVALID';
        mainframeFeedback.className = 'terminal-warning';
        mainframeCode.select();
    }
});
closeMainframe.addEventListener('click', () => {
    terminalOpen = false;
    mainframeInterface.style.display = 'none';
    startScreen.style.display = 'flex';
    startButton.textContent = 'RESUME';
});

// Close terminal
closeTerminal.addEventListener('click', () => {

    terminalOpen = false;

    terminalInterface.style.display = 'none';

    interactionPrompt.style.display = 'none';

    crosshair.style.display = 'none';

    startScreen.style.display = 'flex';
    startButton.textContent = 'RESUME';

});

closeArchive.addEventListener('click', () => {
    terminalOpen = false;
    archiveInterface.style.display = 'none';
    interactionPrompt.style.display = 'none';
    startScreen.style.display = 'flex';
    startButton.textContent = 'RESUME';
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