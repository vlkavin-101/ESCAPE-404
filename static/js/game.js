import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { createTerminal } from './objects/terminal.js?v=20261231-bunker1';
import { loadModel } from './loaders/modelLoader.js';
import { ChapterManager } from './systems/chapterManager.js';
import { ChapterTransition } from './systems/chapterTransition.js';
import {
    canEnterChapter,
    CHAPTER_ONE,
    CHAPTER_TWO,
    CHAPTER_THREE,
    CHAPTER_FOUR,
    SECRET_ARCHIVE,
    restoreProgress
} from './systems/chapterProgression.js?v=20270103-lab-direct';
import { createForgottenWing } from './systems/forgottenWing.js?v=20270103-lab-direct';
import { createChapterDoor } from './objects/chapterDoor.js?v=20261231-bunker1';
import { createResearchConsole } from './objects/researchConsole.js';
import { createMainframePanel } from './objects/mainframePanel.js';
import { bunkerMaterials, dressBunkerRoom } from './systems/bunkerEnvironment.js?v=20261231-bunker1';
import { OpeningCinematic } from './systems/openingCinematic.js?v=20270104-cinematic-loading2';
import { MobileControls } from './systems/mobileControls.js?v=20270103-mobile4';

// ==========================================
// 1. SCENE SETUP
// ==========================================

const scene = new THREE.Scene();
const isMobileDevice = window.escape404Orientation.isMobile;
// CHAPTER MANAGEMENT
const chapterManager = new ChapterManager(scene);

// CREATE CHAPTER 1
const chapterGroup = chapterManager.createChapter(
    CHAPTER_ONE
);
const forgottenWingGroup = chapterManager.createChapter(CHAPTER_TWO);
const chapter2Group = chapterManager.createChapter(CHAPTER_THREE);
const chapter3Group = chapterManager.createChapter(CHAPTER_FOUR);
const secretArchiveGroup = chapterManager.createChapter('SECRET ARCHIVE - SUBJECT 405');

scene.background = new THREE.Color(0x080808);

scene.fog = new THREE.Fog(0x101419, 7, 30);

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
    antialias: !isMobileDevice,
    powerPreference: isMobileDevice ? 'low-power' : 'high-performance'
});

renderer.setSize(window.innerWidth, window.innerHeight);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobileDevice ? 1.35 : 2));

renderer.shadowMap.enabled = true;

renderer.shadowMap.type = isMobileDevice ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

document.getElementById('game-container').appendChild(renderer.domElement);

// ==========================================
// 4. FIRST PERSON CONTROLS
// ==========================================

const controls = new PointerLockControls(camera, document.body);
camera.rotation.order = 'YXZ';
let mobileOrientationBlocked = Boolean(window.escape404Orientation.blocked);
let orientationPauseStartedAt = null;
let mobileControls = null;
let gameplayControlsActive = false;

// CHAPTER TRANSITION SYSTEM
const chapterTransition = new ChapterTransition(
    chapterManager,
    camera,
    controls
);


let ambienceContext = null;
let ambienceGain = null;
function startFacilityAudio() {
    if (ambienceContext) {
        if (ambienceContext.state === 'suspended') ambienceContext.resume();
        return { context: ambienceContext, gain: ambienceGain };
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ambienceContext = new AudioCtx();
    const oscillator = ambienceContext.createOscillator();
    ambienceGain = ambienceContext.createGain();
    const filter = ambienceContext.createBiquadFilter();
    oscillator.type='sine'; oscillator.frequency.value=48;
    filter.type='lowpass'; filter.frequency.value=110;
    ambienceGain.gain.value=.018;
    oscillator.connect(filter); filter.connect(ambienceGain); ambienceGain.connect(ambienceContext.destination);
    oscillator.start();
    return { context: ambienceContext, gain: ambienceGain };
}
function playSystemTone(frequency=620,duration=.12) {
    if(!ambienceContext) return;
    const oscillator=ambienceContext.createOscillator();
    const gain=ambienceContext.createGain();
    oscillator.type='triangle'; oscillator.frequency.setValueAtTime(frequency,ambienceContext.currentTime);
    gain.gain.setValueAtTime(.0001,ambienceContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.055,ambienceContext.currentTime+.015);
    gain.gain.exponentialRampToValueAtTime(.0001,ambienceContext.currentTime+duration);
    oscillator.connect(gain); gain.connect(ambienceContext.destination);
    oscillator.start(); oscillator.stop(ambienceContext.currentTime+duration+.02);
}

function playFootstepSound() {
    if (!ambienceContext || ambienceContext.state !== 'running') return;
    const now = ambienceContext.currentTime;
    const oscillator = ambienceContext.createOscillator();
    const gain = ambienceContext.createGain();
    const filter = ambienceContext.createBiquadFilter();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(82 + Math.random() * 22, now);
    oscillator.frequency.exponentialRampToValueAtTime(48, now + 0.075);
    filter.type = 'lowpass';
    filter.frequency.value = 150;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.018, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(ambienceContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.1);
}

const startButton = document.getElementById('start-button');
const startScreen = document.getElementById('start-screen');
const crosshair = document.getElementById('crosshair');
let openingCinematic = null;
let openingSeen = false;

// Terminal interaction elements
const interactionPrompt = document.getElementById('interaction-prompt');
const terminalInterface = document.getElementById('terminal-interface');
const closeTerminal = document.getElementById('close-terminal');
const archiveInterface = document.getElementById('archive-interface');
const closeArchive = document.getElementById('close-archive');
const mainframeInterface = document.getElementById('mainframe-interface');
const closeMainframe = document.getElementById('close-mainframe');
const truthInterface = document.getElementById('truth-interface');
const closeTruth = document.getElementById('close-truth');
const endingInterface = document.getElementById('ending-interface');
const secretInterface = document.getElementById('secret-interface');
const closeSecret = document.getElementById('close-secret');

let terminalOpen = false;
let currentChapterName = CHAPTER_ONE;

function hasGameplayControl() {
    return controls.isLocked || Boolean(mobileControls && mobileControls.enabled);
}

function setGameplayControlsActive(active) {
    gameplayControlsActive = Boolean(active);
    if (mobileControls) {
        mobileControls.setEnabled(gameplayControlsActive && !mobileOrientationBlocked);
    }
    document.body.classList.toggle(
        'mobile-play-active',
        Boolean(isMobileDevice && gameplayControlsActive && !mobileOrientationBlocked)
    );
}

function lockGameplayControls() {
    if (isMobileDevice) {
        startScreen.style.display = 'none';
        setGameplayControlsActive(true);
        return;
    }
    controls.lock();
}

function unlockGameplayControls() {
    if (isMobileDevice) {
        setGameplayControlsActive(false);
        return;
    }
    controls.unlock();
}

function enterGameplayFromOpening() {
    openingSeen = true;
    try {
        localStorage.setItem(OPENING_SEEN_KEY, 'true');
    } catch (error) {
        console.warn('Could not save opening-cinematic completion:', error);
    }
    startScreen.style.display = 'none';
    document.getElementById('developer-intro').style.display = 'none';
    camera.position.set(0, 1.7, 0);
    camera.fov = 75;
    camera.updateProjectionMatrix();
    camera.lookAt(4, 1.5, 0);
    startButton.textContent = 'RESUME';
    requestGameplayPointerLock();
}

function requestGameplayPointerLock() {
    startScreen.style.display = 'none';
    nextFacilityEvent = performance.now() + 18000;
    lastAmbientPulse = clock.elapsedTime;
    if (isMobileDevice) {
        setGameplayControlsActive(true);
        return;
    }
    controls.lock();
    window.setTimeout(() => {
        if (!controls.isLocked) {
            startButton.textContent = 'RESUME';
            startScreen.style.display = 'flex';
        }
    }, 350);
}

startButton.addEventListener('click', () => {
    startFacilityAudio();
    document.getElementById('developer-intro').style.display = 'none';
    if (openingSeen) {
        requestGameplayPointerLock();
        return;
    }
    if (!openingCinematic) {
        console.error('Opening cinematic was not initialized.');
        return;
    }
    openingCinematic.start();
});

controls.addEventListener('lock', () => {
    gameplayControlsActive = true;
    startScreen.style.display = 'none';
    crosshair.style.display = 'block';
});

controls.addEventListener('unlock', () => {

    gameplayControlsActive = false;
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

const floorMaterial = bunkerMaterials.floor;

const floor = new THREE.Mesh(
    floorGeometry,
    floorMaterial
);

floor.rotation.x = -Math.PI / 2;
floor.position.y = 0;

floor.receiveShadow = true;

chapterGroup.add(floor);

// ==========================================
// CHAPTER 3 - FLOOR
// ==========================================

const chapter2FloorGeometry = new THREE.PlaneGeometry(
    roomWidth,
    roomDepth
);

const chapter2FloorMaterial = bunkerMaterials.floor;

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

const wallMaterial = bunkerMaterials.concrete;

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

// Chapter 3 return door
const chapter2Door = createChapterDoor(
    chapter2Group,
    { x: 0, y: 0, z: 5.7 }
);

// Chapter 4 return door: lets players revisit the facility before finalising an ending.
const chapter3ReturnDoor = createChapterDoor(
    chapter3Group,
    { x: 0, y: 0, z: 5.7 }
);

// ==========================================
// CHAPTER 3 - WALLS
// ==========================================

const chapter2WallMaterial = bunkerMaterials.concrete;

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
    color: 0x1b2024,
    metalness: 0.28,
    roughness: 0.88,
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
// CHAPTER 3 - CEILING
// ==========================================

const chapter2CeilingGeometry = new THREE.PlaneGeometry(12, 12);

const chapter2CeilingMaterial = new THREE.MeshStandardMaterial({
    color: 0x1b2024,
    metalness: 0.28,
    roughness: 0.88,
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
    0x9eabb2,
    0.26
);

chapterGroup.add(ambientLight);

const mainLight = new THREE.PointLight(
    0xff3030,
    22,
    15
);

mainLight.position.set(0, 3.8, 0);

mainLight.castShadow = true;

chapterGroup.add(mainLight);

const secondaryLight = new THREE.PointLight(
    0x9fc8dc,
    18,
    12
);

secondaryLight.position.set(3, 3.5, -3);

chapterGroup.add(secondaryLight);

// ==========================================
// CHAPTER 3 - LIGHTING
// ==========================================

const chapter2AmbientLight = new THREE.AmbientLight(
    0x9eabb2,
    0.3
);

chapter2Group.add(chapter2AmbientLight);

const chapter2MainLight = new THREE.PointLight(
    0xff3030,
    20,
    15
);

chapter2MainLight.position.set(0, 3.8, 0);
chapter2MainLight.castShadow = true;

chapter2Group.add(chapter2MainLight);

const chapter2SecondaryLight = new THREE.PointLight(
    0x8bc4e3,
    20,
    15
);

chapter2SecondaryLight.position.set(3, 3.5, -3);

chapter2Group.add(chapter2SecondaryLight);

// ==========================================

// CHAPTER 4 - THE MEMORY CORE CHAMBER
const coreFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12),
    bunkerMaterials.floor);
coreFloor.rotation.x = -Math.PI / 2;
coreFloor.receiveShadow = true;
chapter3Group.add(coreFloor);
const coreWallMat = bunkerMaterials.concrete;
function addCoreWall(w, h, d, x, y, z) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), coreWallMat);
    wall.position.set(x, y, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    chapter3Group.add(wall);
}
addCoreWall(12, 5, .3, 0, 2.5, -6);
addCoreWall(12, 5, .3, 0, 2.5, 6);
addCoreWall(.3, 5, 12, -6, 2.5, 0);
addCoreWall(.3, 5, 12, 6, 2.5, 0);
chapter3Group.add(new THREE.AmbientLight(0x8e9ba8, 0.24));
const coreLight = new THREE.PointLight(0x3d8cff, 44, 18);
coreLight.position.set(0, 4, -1);
coreLight.castShadow = true;
chapter3Group.add(coreLight);
const coreRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, .12, 12, 64),
    new THREE.MeshStandardMaterial({ color: 0x328bff, emissive: 0x0755bb, emissiveIntensity: 2, metalness: .7 }));
coreRing.position.set(0, 2.4, -3.7);
chapter3Group.add(coreRing);
const corePillar = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1.05, 2.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x293747, metalness: .8, roughness: .25 }));
corePillar.position.set(0, 1.1, -3.7);
corePillar.castShadow = true;
chapter3Group.add(corePillar);
const coreScreen = new THREE.Mesh(new THREE.BoxGeometry(1.8, .95, .12),
    new THREE.MeshStandardMaterial({ color: 0x06172a, emissive: 0x087bff, emissiveIntensity: 1.5 }));
coreScreen.position.set(0, 2.4, -3.52);
chapter3Group.add(coreScreen);

// SECRET ARCHIVE // a concealed maintenance chamber unlocked by recovered evidence.
const secretFloor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10),
    bunkerMaterials.floor);
secretFloor.rotation.x = -Math.PI / 2;
secretArchiveGroup.add(secretFloor);
const secretWallMat = bunkerMaterials.concrete;
function secretWall(w,h,d,x,y,z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), secretWallMat);
    mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true;
    secretArchiveGroup.add(mesh);
}
secretWall(10,5,.25,0,2.5,-5);
secretWall(10,5,.25,0,2.5,5);
secretWall(.25,5,10,-5,2.5,0);
secretWall(.25,5,10,5,2.5,0);
secretArchiveGroup.add(new THREE.AmbientLight(0x9ab4c8,.28));
const secretLamp = new THREE.PointLight(0xb72d34,34,16);
secretLamp.position.set(0,4,-1); secretArchiveGroup.add(secretLamp);
const secretConsole = new THREE.Group();
const secretConsoleBody = new THREE.Mesh(new THREE.BoxGeometry(1.5,1.1,.55),
    new THREE.MeshStandardMaterial({color:0x182633,metalness:.7,roughness:.3}));
secretConsoleBody.position.y=.55;
const secretConsoleScreen = new THREE.Mesh(new THREE.BoxGeometry(1.1,.55,.06),
    new THREE.MeshStandardMaterial({color:0x061b2a,emissive:0x168cff,emissiveIntensity:1.8}));
secretConsoleScreen.position.set(0,1.1,.29);
secretConsole.add(secretConsoleBody,secretConsoleScreen);
secretConsole.position.set(0,0,-3.6);
secretArchiveGroup.add(secretConsole);

// Industrial dressing, readable environmental clues, and solid prop collision.
const COLLISION_PLAYER_RADIUS = .32;
function boxObstacle(x, z, width, depth, rotationY = 0) {
    const cosine = Math.abs(Math.cos(rotationY));
    const sine = Math.abs(Math.sin(rotationY));
    return {
        x,
        z,
        hx: (cosine * width + sine * depth) / 2,
        hz: (sine * width + cosine * depth) / 2
    };
}
const INDUSTRIAL_PROP_POSITIONS = new Map([
    [CHAPTER_ONE, [[-2.7, -1.7], [2.2, 2.7]]],
    [CHAPTER_THREE, [[-1.8, 2.3], [2.4, -2.2]]],
    [CHAPTER_FOUR, []],
    ['SECRET ARCHIVE - SUBJECT 405', [[-2.7, 1.7], [2.7, 1.7]]]
]);
function industrialPropObstacles(chapterKey) {
    return (INDUSTRIAL_PROP_POSITIONS.get(chapterKey) || [])
        .map(([x, z]) => boxObstacle(x, z, 1.12, 1.02));
}
const collisionObstacles = new Map([
    [CHAPTER_ONE, [
        boxObstacle(4, 0, 2.5, 1.2, -Math.PI / 2),
        ...industrialPropObstacles(CHAPTER_ONE)
    ]],
    [CHAPTER_THREE, [
        ...industrialPropObstacles(CHAPTER_THREE),
        boxObstacle(-4.45, 0, 1.5, .85, Math.PI / 2),
        boxObstacle(4.45, 0, 1.25, .46, -Math.PI / 2)
    ]],
    [CHAPTER_FOUR, [
        ...industrialPropObstacles(CHAPTER_FOUR),
        { x: 0, z: -3.7, hx: 1.05, hz: 1.05 }
    ]],
    ['SECRET ARCHIVE - SUBJECT 405', [
        ...industrialPropObstacles('SECRET ARCHIVE - SUBJECT 405'),
        boxObstacle(0, -3.58, 1.5, .6)
    ]]
]);
const animatedFans = [];
const emergencyLights = [];
function addIndustrialSet(group, accent, chapterKey) {
    const pipeMat = bunkerMaterials.steel;
    [-4.7,4.7].forEach(x => {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,10,10),pipeMat);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(x,4.45,0); group.add(pipe);
    });
    for(let i=0;i<4;i++) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(1.7,.035,.08),
            new THREE.MeshBasicMaterial({color:accent}));
        strip.position.set(-3.1+i*2.05,4.72,-5.72); group.add(strip);
    }
    const warning = new THREE.PointLight(accent,4,5);
    warning.position.set(-4.8,3.7,-4.8); group.add(warning);
    emergencyLights.push(warning);
    const fan = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.12,12),
        new THREE.MeshStandardMaterial({color:0x8295a5,metalness:.8}));
    hub.rotation.x=Math.PI/2; fan.add(hub);
    for(let b=0;b<4;b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(.12,.9,.045),
            new THREE.MeshStandardMaterial({color:0x536575,metalness:.65}));
        blade.position.y=.48; blade.rotation.z=b*Math.PI/2; fan.add(blade);
    }
    fan.position.set(4.9,3.6,4.4); group.add(fan); animatedFans.push(fan);
    const propPositions = INDUSTRIAL_PROP_POSITIONS.get(chapterKey) || [];
    propPositions.forEach(([x,z]) => {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1,.9,1.0),
            new THREE.MeshStandardMaterial({color:0x27323d,metalness:.45,roughness:.72}));
        crate.position.set(x,.45,z); crate.castShadow=true; crate.receiveShadow=true; group.add(crate);
        const seam = new THREE.Mesh(new THREE.BoxGeometry(1.12,.045,1.02),
            new THREE.MeshBasicMaterial({color:accent}));
        seam.position.set(x,.65,z); group.add(seam);
    });
}
addIndustrialSet(chapterGroup,0xff3d50,CHAPTER_ONE);
addIndustrialSet(chapter2Group,0xff3d50,CHAPTER_THREE);
addIndustrialSet(chapter3Group,0x3d9cff,CHAPTER_FOUR);
addIndustrialSet(secretArchiveGroup,0x3d9cff,'SECRET ARCHIVE - SUBJECT 405');

[
    [chapterGroup, {
        title: '01 // SECURITY CONTROL',
        accent: 0xff4047
    }],
    [chapter2Group, {
        title: '03 // MNEMOSYNE RESEARCH',
        accent: 0x3a9ed0
    }],
    [chapter3Group, {
        title: '04 // MEMORY CORE // RESTRICTED',
        accent: 0x3a9ed0
    }],
    [secretArchiveGroup, {
        width: 10,
        depth: 10,
        title: 'S-405 // CONTAINMENT',
        accent: 0xff3038,
        doorZ: [-4.7, 4.7]
    }]
].forEach(([group, configuration]) => {
    emergencyLights.push(...dressBunkerRoom(group, configuration));
});

// Active surveillance: ceiling-mounted cameras follow the player in every area.
const securityCameras = [];
function addSecurityCamera(group, x, z, accent = 0xff3030) {
    const cameraRig = new THREE.Group();
    const mount = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.32, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x303b46, metalness: 0.8, roughness: 0.3 })
    );
    mount.position.y = -0.16;
    const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.28, 0.62),
        new THREE.MeshStandardMaterial({ color: 0x17212b, metalness: 0.75, roughness: 0.28 })
    );
    housing.position.z = -0.22;
    const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x4ab8ff })
    );
    lens.position.set(0, 0, 0.12);
    const status = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 10, 8),
        new THREE.MeshBasicMaterial({ color: accent })
    );
    status.position.set(0.16, 0.08, 0.12);
    cameraRig.add(mount, housing, lens, status);
    cameraRig.position.set(x, 4.55, z);
    group.add(cameraRig);
    securityCameras.push({ rig: cameraRig, status, phase: Math.random() * Math.PI * 2 });
}
[
    [chapterGroup, -5.25, -5.25], [chapterGroup, 5.25, 5.25],
    [chapter2Group, -5.25, -5.25], [chapter2Group, 5.25, 5.25],
    [chapter3Group, -5.25, -5.25], [chapter3Group, 5.25, 5.25],
    [secretArchiveGroup, -4.25, -4.25], [secretArchiveGroup, 4.25, 4.25]
].forEach(([group, x, z]) => addSecurityCamera(group, x, z));


// 10. PLAYER MOVEMENT
// ==========================================

const keys = {};

if (isMobileDevice) {
    const root = document.getElementById('mobile-controls');
    const dispatchKey = (code, type) => {
        const key = code === 'KeyE' ? 'e' : code === 'KeyJ' ? 'j' : code;
        document.dispatchEvent(new KeyboardEvent(type, { bubbles: true, code, key }));
    };
    mobileControls = new MobileControls({
        root,
        gameContainer: document.getElementById('game-container'),
        onKeyChange: (code, pressed) => { keys[code] = pressed; },
        onInteract: () => {
            dispatchKey('KeyE', 'keydown');
            dispatchKey('KeyE', 'keyup');
        },
        onJournal: () => {
            dispatchKey('KeyJ', 'keydown');
            dispatchKey('KeyJ', 'keyup');
        },
        onPause: () => {
            setGameplayControlsActive(false);
            startButton.textContent = 'RESUME';
            startScreen.style.display = 'flex';
        },
        onLook: (deltaX, deltaY) => {
            camera.rotation.y -= deltaX * 0.003;
            camera.rotation.x = THREE.MathUtils.clamp(
                camera.rotation.x - deltaY * 0.003,
                -Math.PI / 2 + 0.01,
                Math.PI / 2 - 0.01
            );
        }
    });
}

window.addEventListener('escape404:orientationchange', event => {
    mobileOrientationBlocked = event.detail.blocked;
    if (mobileOrientationBlocked) {
        if (orientationPauseStartedAt === null) orientationPauseStartedAt = performance.now();
        setGameplayControlsActive(gameplayControlsActive);
        Object.keys(keys).forEach(code => { keys[code] = false; });
        if (openingCinematic) openingCinematic.setPauseReason('orientation', true);
        if (ambienceContext && ambienceContext.state === 'running') {
            ambienceContext.suspend().catch(error => {
                console.error('Unable to pause game audio for portrait orientation:', error);
            });
        }
        if ('speechSynthesis' in window) window.speechSynthesis.pause();
        return;
    }

    if (orientationPauseStartedAt !== null) {
        nextFacilityEvent += performance.now() - orientationPauseStartedAt;
        orientationPauseStartedAt = null;
    }

    const audioReady = ambienceContext && ambienceContext.state === 'suspended'
        ? ambienceContext.resume()
        : Promise.resolve();
    audioReady.then(() => {
        if (openingCinematic) openingCinematic.setPauseReason('orientation', false);
        if ('speechSynthesis' in window) window.speechSynthesis.resume();
        setGameplayControlsActive(gameplayControlsActive);
    }).catch(error => {
        console.error('Unable to resume game audio after orientation change:', error);
    });
});

document.addEventListener('keydown', (event) => {
    if (mobileOrientationBlocked || (openingCinematic && openingCinematic.blocksGameplayInput)) return;
    keys[event.code] = true;
});

document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyJ' && !event.repeat && hasGameplayControl() && !endingChosen &&
        !(openingCinematic && openingCinematic.blocksGameplayInput)) {
        event.preventDefault();
        toggleJournal();
    }
});

document.addEventListener('keyup', (event) => {
    keys[event.code] = false;
});

const clock = new THREE.Clock();

function playerCollides(x,z) {
    const list = collisionObstacles.get(currentChapterName) || [];
    return list.some(box =>
        Math.abs(x-box.x) < box.hx + COLLISION_PLAYER_RADIUS &&
        Math.abs(z-box.z) < box.hz + COLLISION_PLAYER_RADIUS
    );
}
let footstepCooldown = 0;
function updateMovement(delta) {
    if (!hasGameplayControl() || mobileOrientationBlocked ||
        (openingCinematic && openingCinematic.blocksGameplayInput)) return;
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0; forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
    let dx=0,dz=0;
    if(keys['KeyW']) { dx+=forward.x; dz+=forward.z; }
    if(keys['KeyS']) { dx-=forward.x; dz-=forward.z; }
    if(keys['KeyD']) { dx+=right.x; dz+=right.z; }
    if(keys['KeyA']) { dx-=right.x; dz-=right.z; }
    const magnitude=Math.hypot(dx,dz);
    if (magnitude > 0) {
        footstepCooldown -= delta;
        if (footstepCooldown <= 0) {
            playFootstepSound();
            footstepCooldown = 0.42;
        }
        const step=4*delta/magnitude;
        if (currentChapterName === CHAPTER_TWO) {
            const nextX = THREE.MathUtils.clamp(camera.position.x + dx * step, -5.55, 5.55);
            const nextZ = THREE.MathUtils.clamp(camera.position.z + dz * step, -62.2, 6.2);
            if (!forgottenWing.collides(nextX, camera.position.z, camera.position.x, camera.position.z)) {
                camera.position.x = nextX;
            }
            if (!forgottenWing.collides(camera.position.x, nextZ, camera.position.x, camera.position.z)) {
                camera.position.z = nextZ;
            }
            camera.position.y = 1.7;
            return;
        }
        const roomLimit = currentChapterName === 'SECRET ARCHIVE - SUBJECT 405' ? 4.2 : 5.2;
        const nextX=THREE.MathUtils.clamp(camera.position.x+dx*step,-roomLimit,roomLimit);
        const nextZ=THREE.MathUtils.clamp(camera.position.z+dz*step,-roomLimit,roomLimit);
        if(!playerCollides(nextX,camera.position.z)) camera.position.x=nextX;
        if(!playerCollides(camera.position.x,nextZ)) camera.position.z=nextZ;
    }
    camera.position.y=1.7;
}

// ==========================================
// CHAPTER 3 - LABORATORY MODEL
// ==========================================

loadModel(
    chapter2Group,
    '/static/models/environment/chapter2/laboratory.glb',
    { x: 0, y: 0, z: 0 },
    bounds => {
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        collisionObstacles.get(CHAPTER_THREE).push({
            x: center.x,
            z: center.z,
            hx: size.x / 2,
            hz: size.z / 2
        });
    }
);

// Chapter 3 research archive interactables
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
const chapter3ReturnPosition = new THREE.Vector3(0, 1.7, 4.8);
const archivePosition = new THREE.Vector3(-4.45, 1.7, 0);
const mainframePosition = new THREE.Vector3(4.45, 1.7, 0);
const corePosition = new THREE.Vector3(0, 1.7, -3.5);
let endingChosen = false;
let mainframeUnlocked = false;
let doorUnlocked = false;
let archiveRecovered = false;
let secretFileDecrypted = false;

// Persistent evidence and progression. Saves locally in this browser.
const SAVE_KEY = 'escape404-progress-v5';
const OPENING_SEEN_KEY = 'escape404-opening-seen-v1';
let savedProgress = {};
try {
    const storedProgress = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    savedProgress = storedProgress && typeof storedProgress === 'object' && !Array.isArray(storedProgress)
        ? storedProgress
        : {};
} catch (_) { savedProgress = {}; }
const savedWing = savedProgress.forgottenWing || {};
openingSeen = Boolean(
    savedProgress.doorUnlocked ||
    savedProgress.archiveRecovered ||
    savedProgress.mainframeUnlocked ||
    savedProgress.secretFileDecrypted ||
    (Array.isArray(savedProgress.collectedClues) && savedProgress.collectedClues.length > 0) ||
    savedWing.entered ||
    savedWing.completed ||
    savedWing.patientRecordsComplete ||
    savedWing.authenticRecordingIdentified ||
    savedWing.memorySequenceCompleted ||
    savedWing.finalExitAuthorized
);
try {
    openingSeen = openingSeen || localStorage.getItem(OPENING_SEEN_KEY) === 'true';
} catch (error) {
    console.warn('Could not read opening-cinematic completion:', error);
}
if (openingSeen) startButton.textContent = 'RESUME';
const restoredProgress = restoreProgress(savedProgress);
const collectedClues = restoredProgress.collectedClues;
doorUnlocked = restoredProgress.doorUnlocked;
archiveRecovered = restoredProgress.archiveRecovered;
mainframeUnlocked = restoredProgress.mainframeUnlocked;
secretFileDecrypted = restoredProgress.secretFileDecrypted;
let forgottenWing;
let forgottenWingProgress = restoredProgress.forgottenWing;
const clueRecords = [
    { id: 'c1_voice', chapter: CHAPTER_ONE, position: new THREE.Vector3(-3.5, 1.7, 3.2), title: 'VOICE TRANSCRIPT 01', body: '“The date survived in the old notation: MMXLIX. Convert the Roman record into the four-digit decimal year. The terminal will accept no guessed date.”' },
    { id: 'c2_trial', chapter: CHAPTER_THREE, position: new THREE.Vector3(0, 1.7, -3.2), title: 'TRIAL OBSERVATION', body: 'SUBJECT 404 initiated the first transfer voluntarily. The review board never authorised it. SECURITY CALIBRATION: rotate every digit seven positions clockwise on a ten-symbol wheel; after 9, wrap to 0.' },
    { id: 'c3_origin', chapter: CHAPTER_FOUR, position: new THREE.Vector3(-3.4, 1.7, 0), title: 'PERSONAL MEMORY', body: 'You designed Mnemosyne to preserve the witnesses. Your own memory was the first archive.' },
    { id: 'c4_subject405', chapter: 'SECRET ARCHIVE - SUBJECT 405', position: new THREE.Vector3(-3.3, 1.7, -1.5), title: 'SUBJECT 405 // SEALED NOTE', body: 'The next subject was not a replacement. It was a contingency: a memory seed designed to awaken if Subject 404 ever chose to reboot Mnemosyne.' }
];

// Visible, glowing evidence markers so clues can be discovered through exploration.
clueRecords.forEach((clue, index) => {
    const targetGroup = chapterManager.chapters.get(clue.chapter);
    if (!targetGroup) return;
    const marker = new THREE.Group();
    const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({
            color: 0x65baff,
            emissive: 0x1677ff,
            emissiveIntensity: 2.2,
            metalness: 0.55,
            roughness: 0.25
        })
    );
    const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.025, 6, 28),
        new THREE.MeshBasicMaterial({ color: 0x4caeff })
    );
    halo.rotation.x = Math.PI / 2;
    marker.add(shard, halo);
    marker.position.copy(clue.position);
    marker.userData.baseY = clue.position.y;
    marker.userData.phase = index * 1.7;
    marker.visible = !collectedClues.has(clue.id);
    targetGroup.add(marker);
    clue.marker = marker;
});
function saveProgress() {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
        doorUnlocked, mainframeUnlocked, archiveRecovered,
        archiveRecoveryVerified: archiveRecovered,
        secretFileDecrypted,
        collectedClues: Array.from(collectedClues),
        forgottenWing: forgottenWing ? forgottenWing.snapshot() : forgottenWingProgress,
        savedAt: new Date().toISOString()
    }));
    const status = document.getElementById('save-status');
    if (status) status.textContent = 'LOCAL SAVE // ' + new Date().toLocaleTimeString();
}

forgottenWing = createForgottenWing(forgottenWingGroup, {
    initialState: forgottenWingProgress,
    ui: document.getElementById('game-ui'),
    onProgress(progress) {
        forgottenWingProgress = progress;
        saveProgress();
    },
    setObjective(objective) {
        if (currentChapterName === CHAPTER_TWO) {
            document.querySelector('.objective').textContent = objective;
        }
    },
    openModal(modal) {
        terminalOpen = true;
        modal.style.display = 'flex';
        unlockGameplayControls();
    },
    closeModal: closeModalAndResume,
    onExit() {
        transitionToChapter(
            CHAPTER_THREE,
            forgottenWing.exitPosition,
            3,
            'OBJECTIVE: SEARCH THE LABORATORY'
        );
    },
    onReturn() {
        transitionToChapter(
            CHAPTER_ONE,
            { x: 0, y: 1.7, z: -4.5 },
            1,
            doorUnlocked ? 'OBJECTIVE: RETURN TO THE TERMINAL' : 'OBJECTIVE: SEARCH THE TERMINAL ROOM'
        );
    },
    showAlert: showFacilityAlert,
    playTone: playSystemTone
});

chapterManager.setChapterAccessPolicy(chapterName => canEnterChapter(chapterName, {
    doorUnlocked,
    archiveRecovered,
    mainframeUnlocked,
    collectedClues,
    forgottenWing: forgottenWing.snapshot()
}));
chapterManager.loadChapter(CHAPTER_ONE);
openingCinematic = new OpeningCinematic({
    scene,
    camera,
    renderer,
    chapterGroup,
    getAudioContext() {
        return ambienceContext ? { context: ambienceContext } : null;
    },
    getFacilityGain() {
        return ambienceGain;
    },
    onEnterGameplay: enterGameplayFromOpening
});
if (mobileOrientationBlocked) openingCinematic.setPauseReason('orientation', true);
function renderJournal() {
    const list = document.getElementById('journal-entries');
    if (!list) return;
    const entries = clueRecords.filter(clue => collectedClues.has(clue.id));
    list.innerHTML = entries.length
        ? entries.map(clue => '<article class="journal-entry"><h3>' + clue.title + '</h3><p>' + clue.body + '</p><small>' + clue.chapter + '</small></article>').join('')
        : '<p class="journal-empty">NO EVIDENCE RECOVERED. SEARCH THE FACILITY.</p>';
    document.getElementById('journal-count').textContent = String(entries.length).padStart(2, '0') + ' / 04';
}
function toggleJournal(forceOpen) {
    const panel = document.getElementById('journal-interface');
    if (!panel) return;
    const isJournalOpen = panel.style.display === 'flex';
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : !isJournalOpen;
    if (shouldOpen && terminalOpen && !isJournalOpen) {
        return;
    }
    panel.style.display = shouldOpen ? 'flex' : 'none';
    if (shouldOpen) {
        renderJournal();
        terminalOpen = true;
        unlockGameplayControls();
    } else {
        terminalOpen = false;
        lockGameplayControls();
    }
}

const gameStartedAt = Date.now();
let endingCinematic = null;
let creditsTimer = null;
const terminalInput = document.getElementById('terminal-password');
const terminalFeedback = document.getElementById('terminal-feedback');
const passwordForm = document.getElementById('password-form');
const archiveForm = document.getElementById('archive-form');
const archiveCode = document.getElementById('archive-code');
const archiveFeedback = document.getElementById('archive-feedback');

function restrictToFourDigits(input) {
    input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(0, 4);
    });
    input.addEventListener('keydown', (event) => {
        if (event.key.length === 1 && !/[0-9]/.test(event.key)) {
            event.preventDefault();
        }
    });
}
restrictToFourDigits(terminalInput);
restrictToFourDigits(archiveCode);

if (archiveRecovered) {
    archiveFeedback.textContent = 'TRACE VERIFIED // ARCHIVE RECORD RECOVERED';
    archiveFeedback.className = 'terminal-success';
    archiveCode.value = '9402';
    archiveCode.disabled = true;
    archiveForm.querySelector('button').disabled = true;
}


function updateChapterHud(chapterNumber, objective) {
    document.querySelector('.level-info').innerHTML =
        `ESCAPE 404 <span>// LEVEL 0${chapterNumber}</span>`;
    document.querySelector('.objective').textContent = objective;
    startButton.textContent = 'RESUME';
}

function transitionToChapter(chapterName, position, chapterNumber, objective) {
    if (!chapterTransition.switchChapter(chapterName, position)) {
        const denialMessages = {
            [CHAPTER_TWO]: 'ACCESS DENIED // DECODE THE TERMINAL FIRST',
            [CHAPTER_THREE]: 'FACILITY ACCESS DENIED // COMPLETE THE FORGOTTEN WING FIRST',
            [CHAPTER_FOUR]: 'CORE ACCESS DENIED // EXECUTIVE RECORD INCOMPLETE',
            [SECRET_ARCHIVE]: 'SEALED ARCHIVE // PRIOR EVIDENCE REQUIRED'
        };
        showFacilityAlert(denialMessages[chapterName] || 'ACCESS DENIED // CHAPTER UNAVAILABLE');
        return false;
    }
    startFacilityAudio();
    playSystemTone(520,.2);
    currentChapterName = chapterName;
    updateChapterHud(chapterNumber, objective);
    if (chapterName === CHAPTER_TWO) forgottenWing.enter();
    return true;
}

function checkTerminalDistance() {
    if (!hasGameplayControl() || mobileOrientationBlocked || terminalOpen ||
        (openingCinematic && openingCinematic.blocksGameplayInput)) {
        interactionPrompt.style.display = 'none';
        return;
    }

    if (currentChapterName === CHAPTER_ONE) {
        const nearbyClue = clueRecords.find(clue => clue.chapter === currentChapterName && !collectedClues.has(clue.id) && camera.position.distanceTo(clue.position) < 2.1);
        if (nearbyClue) {
            interactionPrompt.textContent = 'PRESS [E] TO RECOVER ' + nearbyClue.title;
            interactionPrompt.style.display = 'block';
            return;
        }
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

    if (currentChapterName === CHAPTER_TWO) {
        const prompt = forgottenWing.prompt(camera.position);
        interactionPrompt.textContent = prompt;
        interactionPrompt.style.display = prompt ? 'block' : 'none';
        return;
    }

    if (currentChapterName === CHAPTER_THREE) {
        const nearbyClue = clueRecords.find(clue => clue.chapter === currentChapterName && !collectedClues.has(clue.id) && camera.position.distanceTo(clue.position) < 2.1);
        if (nearbyClue) {
            interactionPrompt.textContent = 'PRESS [E] TO RECOVER ' + nearbyClue.title;
            interactionPrompt.style.display = 'block';
            return;
        }
        const archiveDistance = camera.position.distanceTo(archivePosition);
        const mainframeDistance = camera.position.distanceTo(mainframePosition);
        const returnDistance = camera.position.distanceTo(chapter3ReturnPosition);
        const secretDoorDistance = camera.position.distanceTo(new THREE.Vector3(0,1.7,-4.7));
        if (mainframeUnlocked && collectedClues.has('c1_voice') && collectedClues.has('c2_trial') && secretDoorDistance < 2.4) {
            interactionPrompt.textContent = 'PRESS [E] TO ENTER THE SEALED ARCHIVE';
            interactionPrompt.style.display = 'block';
            return;
        }

        if (archiveDistance < 2.5) {
            interactionPrompt.textContent = 'PRESS [E] TO ACCESS RESEARCH ARCHIVE';
            interactionPrompt.style.display = 'block';
        } else if (mainframeDistance < 2.5 && !mainframeUnlocked) {
            interactionPrompt.textContent = 'PRESS [E] TO ACCESS MAINFRAME';
            interactionPrompt.style.display = 'block';
        } else if (mainframeDistance < 2.5 && mainframeUnlocked) {
            interactionPrompt.textContent = 'PRESS [E] TO ENTER THE CORE CHAMBER';
            interactionPrompt.style.display = 'block';
        } else if (returnDistance < 2.5) {
            interactionPrompt.textContent = 'PRESS [E] TO RETURN TO THE FORGOTTEN WING';
            interactionPrompt.style.display = 'block';
        } else {
            interactionPrompt.style.display = 'none';
        }
        return;
    }
    if (currentChapterName === 'SECRET ARCHIVE - SUBJECT 405') {
        const clue = clueRecords.find(item => item.chapter === currentChapterName && !collectedClues.has(item.id) && camera.position.distanceTo(item.position) < 2.1);
        if (clue) { interactionPrompt.textContent = 'PRESS [E] TO RECOVER ' + clue.title; interactionPrompt.style.display='block'; return; }
        const consoleDistance = camera.position.distanceTo(new THREE.Vector3(0,1.7,-3.6));
        const exitDistance = camera.position.distanceTo(new THREE.Vector3(0,1.7,4.4));
        interactionPrompt.textContent = consoleDistance < 2.5 ? 'PRESS [E] TO READ SEALED SUBJECT FILE' : exitDistance < 2.5 ? 'PRESS [E] TO RETURN TO FACILITY' : '';
        interactionPrompt.style.display = interactionPrompt.textContent ? 'block' : 'none';
        return;
    }
    if (currentChapterName === CHAPTER_FOUR) {
        const nearbyClue = clueRecords.find(clue => clue.chapter === currentChapterName && !collectedClues.has(clue.id) && camera.position.distanceTo(clue.position) < 2.1);
        if (nearbyClue) {
            interactionPrompt.textContent = 'PRESS [E] TO RECOVER ' + nearbyClue.title;
            interactionPrompt.style.display = 'block';
            return;
        }
        const nearCore = camera.position.distanceTo(corePosition) < 3;
        const returnToFacility = camera.position.distanceTo(new THREE.Vector3(0, 1.7, 4.8)) < 2.5;
        interactionPrompt.textContent = nearCore
            ? (collectedClues.has('c3_origin') ? 'PRESS [E] TO ACCESS THE MEMORY CORE' : 'MEMORY CORE SEALED // RECOVER PERSONAL MEMORY')
            : returnToFacility ? 'PRESS [E] TO RETURN TO THE FACILITY' : '';
        interactionPrompt.style.display = interactionPrompt.textContent ? 'block' : 'none';
    }
}

// Chapter-aware interaction handler
document.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyE' || event.repeat || !hasGameplayControl() ||
        mobileOrientationBlocked || terminalOpen ||
        (openingCinematic && openingCinematic.blocksGameplayInput)) return;

    const clueToCollect = clueRecords.find(clue =>
        clue.chapter === currentChapterName &&
        !collectedClues.has(clue.id) &&
        camera.position.distanceTo(clue.position) < 2.1
    );
    if (clueToCollect) {
        event.preventDefault();
        event.stopImmediatePropagation();
        collectedClues.add(clueToCollect.id);
        playSystemTone(880,.18);
        if (clueToCollect.marker) clueToCollect.marker.visible = false;
        saveProgress();
        renderJournal();
        interactionPrompt.textContent = 'EVIDENCE RECOVERED // PRESS J TO REVIEW';
        return;
    }

    if (currentChapterName === CHAPTER_ONE) {
        const terminalDistance = camera.position.distanceTo(terminalPosition);
        const doorDistance = camera.position.distanceTo(doorPosition);

        if (terminalDistance < 2.8) {
            event.preventDefault();
            terminalOpen = true;
            terminalInterface.style.display = 'flex';
            unlockGameplayControls();
            window.setTimeout(() => terminalInput.focus(), 100);
            return;
        }

        if (doorDistance < 2.5 && doorUnlocked) {
            transitionToChapter(
                CHAPTER_TWO,
                { x: 0, y: 1.7, z: 4.5 },
                2,
                'OBJECTIVE: RECONSTRUCT THE FORGOTTEN WING RECORDS'
            );
        }
        return;
    }

    if (currentChapterName === CHAPTER_TWO) {
        forgottenWing.interact(camera.position);
        return;
    }

    if (currentChapterName === CHAPTER_THREE) {
        const archiveDistance = camera.position.distanceTo(archivePosition);
        const mainframeDistance = camera.position.distanceTo(mainframePosition);
        const returnDistance = camera.position.distanceTo(chapter3ReturnPosition);

        if (archiveDistance < 2.5) {
            terminalOpen = true;
            archiveInterface.style.display = 'flex';
            unlockGameplayControls();
            if (!archiveRecovered) window.setTimeout(() => archiveCode.focus(), 100);
            return;
        }

        if (mainframeDistance < 2.5 && mainframeUnlocked) {
            transitionToChapter(CHAPTER_FOUR, { x: 0, y: 1.7, z: 4.4 }, 4, 'OBJECTIVE: CONFRONT THE MEMORY CORE');
            return;
        }
        if (mainframeDistance < 2.5 && !mainframeUnlocked) {
            event.preventDefault();
            terminalOpen = true;
            mainframeInterface.style.display = 'flex';
            unlockGameplayControls();
            window.setTimeout(() => mainframeCode.focus(), 100);
            return;
        }

        if (returnDistance < 2.5) {
            transitionToChapter(
                CHAPTER_TWO,
                { x: 0, y: 1.7, z: -55.1 },
                2,
                'OBJECTIVE: RETURN TO THE LABORATORY'
            );
        }
    }
    if (currentChapterName === CHAPTER_THREE && mainframeUnlocked &&
        collectedClues.has('c1_voice') && collectedClues.has('c2_trial') &&
        camera.position.distanceTo(new THREE.Vector3(0,1.7,-4.7)) < 2.4) {
        transitionToChapter(SECRET_ARCHIVE,{x:0,y:1.7,z:4.3},3,'SECRET OBJECTIVE: RECOVER THE SUBJECT 405 FILE');
        return;
    }
    if (currentChapterName === 'SECRET ARCHIVE - SUBJECT 405') {
        if(camera.position.distanceTo(new THREE.Vector3(0,1.7,-3.6))<2.5) {
            terminalOpen=true; secretInterface.style.display='flex'; unlockGameplayControls(); return;
        }
        if(camera.position.distanceTo(new THREE.Vector3(0,1.7,4.4))<2.5) {
            transitionToChapter(CHAPTER_THREE,{x:0,y:1.7,z:-4.2},3,'OBJECTIVE: ENTER THE MEMORY CORE');
            return;
        }
    }
    if (currentChapterName === CHAPTER_FOUR) {
        const returnDistance = camera.position.distanceTo(new THREE.Vector3(0, 1.7, 4.8));
        if (returnDistance < 2.5) {
            transitionToChapter(
                CHAPTER_THREE,
                { x: 0, y: 1.7, z: -4.2 },
                3,
                'OBJECTIVE: COMPLETE ANY MISSING ARCHIVE EVIDENCE'
            );
            return;
        }
        if (camera.position.distanceTo(corePosition) < 3) {
            if (!collectedClues.has('c3_origin')) {
                showFacilityAlert('CORE ACCESS DENIED // RECOVER PERSONAL MEMORY');
                return;
            }
            terminalOpen = true;
            truthInterface.style.display = 'flex';
            unlockGameplayControls();
        }
    }
});

// Chapter 1 access code puzzle
if (doorUnlocked) {
    terminalFeedback.textContent = 'ACCESS GRANTED // EXIT DOOR UNLOCKED';
    terminalFeedback.className = 'terminal-success';
    terminalInput.value = '2049';
    terminalInput.disabled = true;
    passwordForm.querySelector('button').disabled = true;
}
passwordForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!collectedClues.has('c1_voice')) {
        terminalFeedback.textContent = 'ACCESS DENIED // RECOVER VOICE TRANSCRIPT 01 BEFORE DECODING';
        terminalFeedback.className = 'terminal-warning';
        return;
    }
    if (terminalInput.value.trim() === '2049') {
        doorUnlocked = true;
        playSystemTone(740,.3);
        saveProgress();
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

archiveForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (archiveRecovered) return;

    if (!collectedClues.has('c2_trial')) {
        archiveFeedback.textContent = 'ACCESS DENIED // RECOVER THE TRIAL OBSERVATION FIRST';
        archiveFeedback.className = 'terminal-warning';
        return;
    }

    if (archiveCode.value.trim() === '9402') {
        archiveRecovered = true;
        playSystemTone(820, .3);
        saveProgress();
        archiveFeedback.textContent = 'TRACE VERIFIED // ARCHIVE RECORD RECOVERED';
        archiveFeedback.className = 'terminal-success';
        archiveCode.disabled = true;
        archiveForm.querySelector('button').disabled = true;
        document.querySelector('.objective').textContent =
            'OBJECTIVE: USE THE ARCHIVE CHECKSUM AT THE MAINFRAME';
    } else {
        archiveFeedback.textContent = 'ACCESS DENIED // TRACE DOES NOT MATCH THE RECOVERY NOTE';
        archiveFeedback.className = 'terminal-warning';
        archiveCode.select();
    }
});

// Chapter 2 mainframe checksum puzzle
const secretForm = document.getElementById('secret-form');
const secretCode = document.getElementById('secret-code');
const secretFeedback = document.getElementById('secret-feedback');
restrictToFourDigits(secretCode);
if (secretFileDecrypted) {
    document.getElementById('subject405-reveal').style.display = 'block';
    document.querySelector('.objective').textContent = 'SUBJECT 405 RECORD RESTORED // RETURN TO THE MEMORY CORE';
    secretFeedback.textContent = 'SEALED RECORD DECRYPTED // SUBJECT 405 CONFIRMED';
    secretFeedback.className = 'terminal-success';
    secretCode.value = '405';
    secretCode.disabled = true;
    secretForm.querySelector('button').disabled = true;
}
secretForm.addEventListener('submit',(event)=>{
    event.preventDefault();
    if (!collectedClues.has('c4_subject405')) {
        secretFeedback.textContent='DECRYPTION BLOCKED // RECOVER THE SUBJECT 405 SEALED NOTE';
        secretFeedback.className='terminal-warning';
        return;
    }
    if(secretCode.value.trim()==='405') {
        secretFileDecrypted = true;
        document.getElementById('subject405-reveal').style.display = 'block';
        document.querySelector('.objective').textContent = 'SUBJECT 405 RECORD RESTORED // RETURN TO THE MEMORY CORE';
        secretFeedback.textContent='SEALED RECORD DECRYPTED // SUBJECT 405 CONFIRMED';
        playSystemTone(1040,.45);
        secretFeedback.className='terminal-success';
        secretCode.disabled = true;
        secretForm.querySelector('button').disabled=true;
        saveProgress();
    } else {
        secretFeedback.textContent='ACCESS DENIED // SUBJECT IDENTIFIER INVALID';
        secretFeedback.className='terminal-warning';
        secretCode.select();
    }
});

const mainframeForm = document.getElementById('mainframe-form');
const mainframeCode = document.getElementById('mainframe-code');
const mainframeFeedback = document.getElementById('mainframe-feedback');
restrictToFourDigits(mainframeCode);
if (mainframeUnlocked) {
    mainframeFeedback.textContent = 'EXECUTIVE CLEARANCE ACCEPTED // MAINFRAME ACCESS RESTORED';
    mainframeFeedback.className = 'terminal-success';
    mainframeCode.value = '9402';
    mainframeCode.disabled = true;
    mainframeForm.querySelector('button').disabled = true;
}

mainframeForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!archiveRecovered) {
        mainframeFeedback.textContent = 'ACCESS DENIED // RECOVER THE RESEARCH ARCHIVE FIRST';
        mainframeFeedback.className = 'terminal-warning';
        return;
    }
    if (!collectedClues.has('c2_trial')) {
        mainframeFeedback.textContent = 'ACCESS DENIED // TRIAL OBSERVATION CALIBRATION KEY NOT RECOVERED';
        mainframeFeedback.className = 'terminal-warning';
        return;
    }
    if (mainframeCode.value.trim() === '9402') {
        mainframeUnlocked = true;
        playSystemTone(980,.35);
        saveProgress();
        mainframeFeedback.textContent = 'EXECUTIVE CLEARANCE ACCEPTED // MAINFRAME ACCESS RESTORED';
        mainframeFeedback.className = 'terminal-success';
        mainframeCode.disabled = true;
        mainframeForm.querySelector('button').disabled = true;
        document.querySelector('.objective').textContent =
            'CHAPTER 3 CLEARANCE ACCEPTED // CORE ACCESS RESTORED';
    } else {
        mainframeFeedback.textContent = 'ACCESS DENIED // CHECKSUM INVALID';
        mainframeFeedback.className = 'terminal-warning';
        mainframeCode.select();
    }
});
function closeModalAndResume(modal) {
    modal.style.display = 'none';
    terminalOpen = false;
    interactionPrompt.style.display = 'none';
    startScreen.style.display = 'none';
    // Restore the active input mode without exposing the pause screen.
    lockGameplayControls();
}

closeTruth.addEventListener('click', () => closeModalAndResume(truthInterface));

function formatPlayTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
}

function beginEnding(endingKey) {
    if (endingChosen) return;
    if (!collectedClues.has('c3_origin')) {
        showFacilityAlert('FINAL OVERRIDE DENIED // RECOVER PERSONAL MEMORY');
        truthInterface.style.display = 'none';
        terminalOpen = false;
        lockGameplayControls();
        return;
    }
    if (!collectedClues.has('c4_subject405')) {
        // Return to the Chapter 3 facility first. The player can then
        // enter the sealed archive through its normal doorway and retain control.
        truthInterface.style.display = 'none';
        terminalOpen = false;
        transitionToChapter(
            CHAPTER_THREE,
            { x: 0, y: 1.7, z: -4.2 },
            3,
            'MANDATORY EVIDENCE: ENTER THE SEALED ARCHIVE, RECOVER THE NOTE, THEN DECRYPT 405'
        );
        startScreen.style.display = 'none';
        lockGameplayControls();
        // If the browser rejects the pointer-lock request, expose the normal
        // RESUME control instead of leaving the player in a frozen, hidden state.
        window.setTimeout(() => {
            if (!isMobileDevice && !controls.isLocked) {
                startButton.textContent = 'RESUME';
                startScreen.style.display = 'flex';
            }
        }, 350);
        showFacilityAlert('FINAL OVERRIDE LOCKED // SUBJECT 405 EVIDENCE REQUIRED', 4200);
        return;
    }
    if (!secretFileDecrypted) {
        // Never teleport directly into a modal/console area from the ending
        // click. Return to the Chapter 3 facility and let the player enter the
        // archive through its normal, controllable doorway.
        truthInterface.style.display = 'none';
        terminalOpen = false;
        const returned = transitionToChapter(
            CHAPTER_THREE,
            { x: 0, y: 1.7, z: -4.2 },
            3,
            'MANDATORY EVIDENCE: ENTER THE SEALED ARCHIVE AND DECRYPT THE SUBJECT 405 RECORD'
        );
        if (returned) {
            startScreen.style.display = 'none';
            lockGameplayControls();
            window.setTimeout(() => {
                if (!isMobileDevice && !controls.isLocked) {
                    startButton.textContent = 'RESUME';
                    startScreen.style.display = 'flex';
                }
            }, 350);
            showFacilityAlert('FINAL OVERRIDE LOCKED // SUBJECT 405 FILE NOT DECRYPTED', 4200);
        }
        return;
    }
    endingChosen = true;
    terminalOpen = true;
    unlockGameplayControls();
    interactionPrompt.style.display = 'none';

    const endingDetails = {
        escape: {
            title: 'ENDING 01 // THE LAST MEMORY',
            text: 'You sever the continuity link. The Memory Core falls silent, and the facility releases its final lock. You walk into the unknown carrying the memories that belong to you.',
            objective: 'ENDING 01 COMPLETE // THE LINK IS DESTROYED',
            color: 0xff3434
        },
        expose: {
            title: 'ENDING 02 // THE TRUTH GETS OUT',
            text: 'You send the recovered archive beyond the facility walls. Every hidden trial, every erased witness, every lie is now public. The world finally knows what happened beneath it.',
            objective: 'ENDING 02 COMPLETE // TRANSMISSION CONFIRMED',
            color: 0x45b7ff
        },
        reboot: {
            title: 'ENDING 03 // SUBJECT 405',
            text: 'You preserve Mnemosyne and initiate a new cycle. The chamber resets. A fresh identity appears on the monitor: SUBJECT 405. The experiment was never really over.',
            objective: 'ENDING 03 COMPLETE // NEW CYCLE INITIATED',
            color: 0x9d70ff
        }
    };

    const ending = endingDetails[endingKey];
    if (!ending) return;

    document.getElementById('ending-title').textContent = ending.title;
    document.getElementById('ending-result').textContent = ending.text;
    document.querySelector('.objective').textContent = ending.objective;
    document.getElementById('ending-interface').style.display = 'flex';
    document.getElementById('credits-interface').style.display = 'none';
    document.getElementById('ending-progress').textContent = 'INITIATING FINAL SEQUENCE...';

    endingCinematic = { key: endingKey, color: ending.color, startedAt: performance.now() };
    if (endingKey === 'escape') {
        coreScreen.material.emissive.setHex(0xff2222);
        coreLight.color.setHex(0xff3030);
    } else if (endingKey === 'expose') {
        coreScreen.material.emissive.setHex(0x40c8ff);
        coreLight.color.setHex(0x40aaff);
    } else {
        coreScreen.material.emissive.setHex(0x9d70ff);
        coreLight.color.setHex(0x8750ff);
    }

    creditsTimer = window.setTimeout(() => {
        const elapsed = Date.now() - gameStartedAt;
        document.getElementById('stat-ending').textContent = ending.title.replace(/^ENDING 0[1-3] \/\/ /, '');
        document.getElementById('stat-time').textContent = formatPlayTime(elapsed);
        document.getElementById('stat-chapters').textContent = '4 / 4';
        document.getElementById('ending-interface').style.display = 'none';
        document.getElementById('credits-interface').style.display = 'flex';
    }, 11000);
}

document.querySelectorAll('[data-ending]').forEach((button) => {
    button.addEventListener('click', () => beginEnding(button.dataset.ending));
});

document.getElementById('skip-credits').addEventListener('click', () => {
    if (creditsTimer) window.clearTimeout(creditsTimer);
    const endingName = document.getElementById('ending-title').textContent;
    document.getElementById('stat-ending').textContent = endingName.replace(/^ENDING 0[1-3] \/\/ /, '');
    document.getElementById('stat-time').textContent = formatPlayTime(Date.now() - gameStartedAt);
    document.getElementById('stat-chapters').textContent = '4 / 4';
    document.getElementById('ending-interface').style.display = 'none';
    document.getElementById('credits-interface').style.display = 'flex';
});

document.getElementById('play-again-button').addEventListener('click', () => {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(OPENING_SEEN_KEY);
    window.location.reload();
});

document.getElementById('close-journal').addEventListener('click', () => toggleJournal(false));
renderJournal();
if (savedProgress.savedAt) {
    const saveStatus = document.getElementById('save-status');
    if (saveStatus) saveStatus.textContent = 'LOCAL SAVE RESTORED';
}

closeMainframe.addEventListener('click', () => closeModalAndResume(mainframeInterface));

// Close terminal
closeTerminal.addEventListener('click', () => closeModalAndResume(terminalInterface));

closeArchive.addEventListener('click', () => closeModalAndResume(archiveInterface));
closeSecret.addEventListener('click', () => closeModalAndResume(secretInterface));

// LIVING FACILITY SYSTEMS
const livingDust = [];
function createDustField(group, count=70) {
    const positions = new Float32Array(count * 3), phases = [];
    for (let i=0;i<count;i++) {
        positions[i*3]=(Math.random()-.5)*10;
        positions[i*3+1]=.35+Math.random()*4.1;
        positions[i*3+2]=(Math.random()-.5)*10;
        phases.push(Math.random()*Math.PI*2);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const points=new THREE.Points(geometry,new THREE.PointsMaterial({color:0x9bb6c8,size:.025,transparent:true,opacity:.32,depthWrite:false}));
    group.add(points); livingDust.push({points,phases});
}
[chapterGroup,forgottenWingGroup,chapter2Group,chapter3Group,secretArchiveGroup].forEach(group=>createDustField(group));
const horrorOverlay=document.createElement('div');
horrorOverlay.id='facility-alert';
horrorOverlay.innerHTML='<span>MNEMOSYNE // INTERNAL NOTICE</span><strong></strong>';
document.getElementById('game-ui').appendChild(horrorOverlay);
let nextFacilityEvent=performance.now()+18000, alertTimeout=null, lastAmbientPulse=0;
function showFacilityAlert(message,duration=2600) {
    horrorOverlay.querySelector('strong').textContent=message;
    horrorOverlay.classList.add('active');
    window.clearTimeout(alertTimeout);
    alertTimeout=window.setTimeout(()=>horrorOverlay.classList.remove('active'),duration);
}
function playDistantSignal() {
    if(!ambienceContext) return;
    const now=ambienceContext.currentTime, osc=ambienceContext.createOscillator(), gain=ambienceContext.createGain(), filter=ambienceContext.createBiquadFilter();
    osc.type='sawtooth'; osc.frequency.setValueAtTime(76+Math.random()*24,now);
    osc.frequency.exponentialRampToValueAtTime(42,now+1.8);
    filter.type='lowpass'; filter.frequency.value=180;
    gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(.025,now+.25); gain.gain.exponentialRampToValueAtTime(.0001,now+2);
    osc.connect(filter); filter.connect(gain); gain.connect(ambienceContext.destination);
    osc.start(now); osc.stop(now+2.05);
}
function triggerFacilityEvent() {
    const eventSets = {
        [CHAPTER_ONE]: ['MOTION DETECTED BEHIND THE TERMINAL.', 'CAMERA 01 // SUBJECT MOVEMENT CONFIRMED.', 'WELCOME BACK, SUBJECT 404. WE KEPT YOUR ROOM.', 'UNREGISTERED FOOTSTEPS DETECTED.'],
        [CHAPTER_TWO]: ['PATIENT ROOM // MOVEMENT DETECTED BEHIND THE DOOR.', 'CAMERA 07 // TRACKING LOST.', 'STAFF CLEARANCE REVOKED 17 YEARS AGO.', 'AUDIO TRACE FOUND // SOURCE: LOWER LAB.'],
        [CHAPTER_THREE]: ['ARCHIVE DOOR OPENED // NO ENTRY LOGGED.', 'CAMERA 07 // TRACKING LOST.', 'STAFF CLEARANCE REVOKED 17 YEARS AGO.', 'AUDIO TRACE FOUND // SOURCE: LOWER LAB.'],
        [CHAPTER_FOUR]: ['CORE TELEMETRY MATCHES YOUR HEARTBEAT.', 'MEMORY SIGNATURE RECOGNISED // SUBJECT 404.', 'THE ORIGINAL IS STILL INSIDE.', 'CONTINUITY SYSTEM: AWAITING YOUR DECISION.'],
        'SECRET ARCHIVE - SUBJECT 405': ['SECONDARY SUBJECT SIGNAL DETECTED.', 'THIS ROOM WAS BUILT FOR YOU TO FIND.', 'SUBJECT 405 // CONTINGENCY RECORD ACTIVE.', 'SURVEILLANCE FEED: DO NOT TRUST THE IMAGE.']
    };
    const events = eventSets[currentChapterName] || ['CONTAINMENT STATUS: REVIEWING.'];
    showFacilityAlert(events[Math.floor(Math.random()*events.length)]);
    playDistantSignal();
    const activeLights=currentChapterName===CHAPTER_ONE?[mainLight,secondaryLight]
        :currentChapterName===CHAPTER_THREE?[chapter2MainLight,chapter2SecondaryLight]
        :currentChapterName===CHAPTER_FOUR?[coreLight]:[secretLamp];
    activeLights.forEach(light=>{
        const original=light.intensity; light.intensity=.15;
        window.setTimeout(()=>{light.intensity=original*.35;},110);
        window.setTimeout(()=>{light.intensity=original;},260);
    });
    nextFacilityEvent=performance.now()+26000+Math.random()*26000;
}

// ==========================================
// 11. ANIMATION LOOP
// ==========================================

function animate() {

    requestAnimationFrame(animate);
    if (mobileOrientationBlocked) return;

    const delta = Math.min(clock.getDelta(), 0.05);

    if (openingCinematic) openingCinematic.update(delta);
    updateMovement(delta);
    if (!openingCinematic || !openingCinematic.blocksGameplayInput) {
        forgottenWing.update(delta, camera.position);
    }
    livingDust.forEach(({points,phases})=>{
        const attr=points.geometry.attributes.position;
        for(let i=0;i<phases.length;i++){
            attr.array[i*3+1]+=Math.sin(clock.elapsedTime*.7+phases[i])*.0009;
            attr.array[i*3]+=Math.cos(clock.elapsedTime*.35+phases[i])*.0005;
        }
        attr.needsUpdate=true;
    });
    if(hasGameplayControl()&&!terminalOpen&&!endingChosen&&performance.now()>nextFacilityEvent) triggerFacilityEvent();
    if(hasGameplayControl()&&!terminalOpen&&clock.elapsedTime-lastAmbientPulse>13){
        lastAmbientPulse=clock.elapsedTime;
        if(Math.random()>.55) playDistantSignal();
    }
    securityCameras.forEach(({ rig, status, phase }) => {
        rig.lookAt(camera.position.x, camera.position.y, camera.position.z);
        status.material.color.setHex(Math.sin(clock.elapsedTime * 2.4 + phase) > 0.15 ? 0xff3030 : 0x341015);
    });
    animatedFans.forEach((fan,index)=>{ fan.rotation.z += delta*(index%2 ? -1.1 : 1.1); });
    emergencyLights.forEach((light,index)=>{ light.intensity = 2.5 + (Math.sin(clock.elapsedTime*3.1+index)*.5+.5)*2.8; });
    mainLight.intensity = 20 + Math.sin(clock.elapsedTime*1.7)*1.8;
    chapter2MainLight.intensity = 18 + Math.sin(clock.elapsedTime*1.45+1)*1.8;

    checkTerminalDistance();

    clueRecords.forEach((clue, index) => {
        if (clue.marker && clue.marker.visible) {
            clue.marker.rotation.y += delta * 0.8;
            clue.marker.position.y = clue.marker.userData.baseY + Math.sin(clock.elapsedTime * 1.8 + clue.marker.userData.phase) * 0.12;
        }
    });

    if (endingCinematic) {
        const elapsed = (performance.now() - endingCinematic.startedAt) / 1000;
        const pulse = 0.65 + Math.sin(elapsed * 4) * 0.35;
        coreRing.rotation.y += delta * (endingCinematic.key === 'reboot' ? 3.8 : 0.9);
        coreRing.rotation.z += delta * (endingCinematic.key === 'escape' ? 0.15 : 0.55);
        coreLight.intensity = endingCinematic.key === 'escape'
            ? Math.max(0.2, 65 * (1 - Math.min(elapsed / 8, 0.98)))
            : 45 + pulse * 55;
        coreRing.material.emissiveIntensity = endingCinematic.key === 'escape'
            ? Math.max(0.05, 2 * (1 - Math.min(elapsed / 8, 0.98)))
            : 1.5 + pulse * 2.5;
        coreRing.scale.setScalar(endingCinematic.key === 'reboot' ? 1 + pulse * 0.12 : 1);
        if (elapsed > 2) {
            document.getElementById('ending-progress').textContent =
                endingCinematic.key === 'escape' ? 'MEMORY LINK: OFFLINE // EXIT SEAL: RELEASED'
                : endingCinematic.key === 'expose' ? 'UPLINK: BROADCASTING // ARCHIVE: PUBLIC'
                : 'MNEMOSYNE: RESTARTING // NEXT SUBJECT: 405';
        }
    }

    secretLamp.intensity = 32 + Math.sin(clock.elapsedTime*2.2)*3;
    if (!openingCinematic || !openingCinematic.render()) {
        renderer.render(scene, camera);
    }

}

animate();

// ==========================================
// 12. WINDOW RESIZE
// ==========================================

window.addEventListener('resize', () => {

    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobileDevice ? 1.35 : 2));
    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
    if (openingCinematic) {
        openingCinematic.resize(window.innerWidth, window.innerHeight);
    }

});