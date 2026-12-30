import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { createTerminal } from './objects/terminal.js';
import { loadModel } from './loaders/modelLoader.js';
import { ChapterManager } from './systems/chapterManager.js';
import { ChapterTransition } from './systems/chapterTransition.js';
import { createChapterDoor } from './objects/chapterDoor.js';
import { GameStateManager, CHAPTER_IDS } from './systems/gameState.js';
import { AudioSystem } from './systems/audioSystem.js';
import { FacilityAI } from './systems/facilityAI.js';

// ==========================================
// 1. SCENE SETUP
// ==========================================

const scene = new THREE.Scene();
const gameState = new GameStateManager();
const audioSystem = new AudioSystem();

// CHAPTER MANAGEMENT
const chapterManager = new ChapterManager(scene);

// CREATE CHAPTERS & SECRET ARCHIVE
const chapterGroup = chapterManager.createChapter(CHAPTER_IDS.CH1);
const chapter2Group = chapterManager.createChapter(CHAPTER_IDS.CH2);
const archive405Group = chapterManager.createChapter(CHAPTER_IDS.ARCHIVE_405);
const chapter3Group = chapterManager.createChapter(CHAPTER_IDS.CH3);

// LOAD CHAPTER 1
chapterManager.loadChapter(CHAPTER_IDS.CH1);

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

const keys = {};
function clearKeys() {
    Object.keys(keys).forEach((code) => {
        keys[code] = false;
    });
}

const levelInfo = document.getElementById('level-info');
const objectiveText = document.getElementById('objective-text');
const inventoryHud = document.getElementById('inventory-hud');
const aiBanner = document.getElementById('ai-banner');
const facilityAI = new FacilityAI(aiBanner);
const statusToast = document.getElementById('status-toast');
const terminalTitle = document.getElementById('terminal-title');
const terminalBody = document.getElementById('terminal-body');
const journalInterface = document.getElementById('journal-interface');
const journalBody = document.getElementById('journal-body');
const closeJournal = document.getElementById('close-journal');
const pauseMenu = document.getElementById('pause-menu');
const pauseChapter = document.getElementById('pause-chapter');
const resumeButton = document.getElementById('resume-button');
const pauseJournalButton = document.getElementById('pause-journal-button');
const pauseRestartButton = document.getElementById('pause-restart-button');
const endingScreen = document.getElementById('ending-screen');
const endingLabel = document.getElementById('ending-label');
const endingTitle = document.getElementById('ending-title');
const endingDescription = document.getElementById('ending-description');
const endingMeta = document.getElementById('ending-meta');
const creditsButton = document.getElementById('credits-button');
const creditsScreen = document.getElementById('credits-screen');
const creditsRestartButton = document.getElementById('credits-restart-button');
const replayButton = document.getElementById('replay-button');

const startButton = document.getElementById('start-button');
const continueButton = document.getElementById('continue-button');
const restartButton = document.getElementById('restart-button');
const startSubtitle = document.getElementById('start-subtitle');
const startScreen = document.getElementById('start-screen');
const crosshair = document.getElementById('crosshair');

// Terminal interaction elements
const interactionPrompt = document.getElementById('interaction-prompt');
const terminalInterface = document.getElementById('terminal-interface');
const closeTerminal = document.getElementById('close-terminal');

let terminalOpen = false;
let journalOpen = false;
let pauseOpen = false;
let endingActive = false;
let hasEnteredGame = false;
let toastTimer = null;

function showToast(message) {
    statusToast.textContent = message;
    statusToast.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        statusToast.style.display = 'none';
    }, 3200);
}

function updateHUD() {
    const ch = chapterManager.currentChapter;
    pauseChapter.textContent = ch || '';
    inventoryHud.textContent = `ITEMS: ${gameState.state.inventory.length}`;
    if (ch === CHAPTER_IDS.CH1) {
        levelInfo.innerHTML = 'ESCAPE 404 <span>// CHAPTER 01: THE TERMINAL</span>';
        objectiveText.textContent = gameState.state.solved.ch1
            ? 'OBJECTIVE: EXIT TO CHAPTER 02'
            : gameState.state.power.ch1_breaker
                ? 'OBJECTIVE: FIND VOICE TRANSCRIPT 01 & DECODE MMXLIX'
                : 'OBJECTIVE: RESTORE POWER BREAKER IN TERMINAL [E]';
    } else if (ch === CHAPTER_IDS.CH2) {
        levelInfo.innerHTML = 'ESCAPE 404 <span>// CHAPTER 02: THE FORGOTTEN FACILITY</span>';
        objectiveText.textContent = gameState.state.solved.ch2
            ? 'OBJECTIVE: EXIT TO CHAPTER 03 (OR SUBJECT 405 ARCHIVE)'
            : gameState.state.power.ch2_relay
                ? 'OBJECTIVE: FIND TRIAL OBSERVATION & DECODE 2735 (+7 WHEEL)'
                : 'OBJECTIVE: ENABLE FACILITY RELAY IN TERMINAL [E]';
    } else if (ch === CHAPTER_IDS.ARCHIVE_405) {
        levelInfo.innerHTML = 'ESCAPE 404 <span>// SECRET: SUBJECT 405 ARCHIVE</span>';
        objectiveText.textContent = gameState.state.solved.archive405
            ? 'OBJECTIVE: RETURN TO MEMORY CORE (CHAPTER 03)'
            : 'OBJECTIVE: DECRYPT SUBJECT 405 // SEALED NOTE';
    } else if (ch === CHAPTER_IDS.CH3) {
        levelInfo.innerHTML = 'ESCAPE 404 <span>// CHAPTER 03: THE TRUTH</span>';
        objectiveText.textContent = gameState.state.evidence.personal_memory
            ? 'OBJECTIVE: RESTORE COMPLETE RECORD & CHOOSE ENDING'
            : gameState.state.power.ch3_sync
                ? 'OBJECTIVE: RECOVER PERSONAL MEMORY AT THE CORE TERMINAL'
                : 'OBJECTIVE: SYNC MEMORY CORE POWER IN TERMINAL [E]';
    }
}

function renderJournal() {
    const ev = gameState.state.evidence;
    const entries = [
        {
            found: ev.voice_transcript_01,
            title: 'VOICE TRANSCRIPT 01 (Chapter 1)',
            body: 'Project Mnemosyne // "You are not lost. You are erased." Year marker: MMXLIX → 2049.'
        },
        {
            found: ev.trial_observation,
            title: 'TRIAL OBSERVATION (Chapter 2)',
            body: 'Encrypted trace: 2735. Rotate each digit +7 clockwise on a 0–9 wheel → 9402.'
        },
        {
            found: ev.subject_405_note,
            title: 'SUBJECT 405 // SEALED NOTE (Secret Archive)',
            body: 'Decrypted with code 405. Confirms Subject 404 is the Architect who voluntarily transferred their memory 17 years ago.'
        },
        {
            found: ev.personal_memory,
            title: 'PERSONAL MEMORY (Chapter 3)',
            body: 'Full Architect memory restored. Memory Core ready for final protocol: ESCAPE, EXPOSE, or REBOOT.'
        }
    ];
    const items = gameState.state.inventory;
    const invHtml = items.length
        ? items.map((item) => `<span class="tab-btn active">${item}</span>`).join(' ')
        : '<span style="color:#666; font-size:13px;">No items collected yet.</span>';

    journalBody.innerHTML =
        entries
            .map(
                (e) => `
                <div class="journal-item ${e.found ? 'found' : ''}">
                    <p><strong>${e.found ? '✔' : '🔒'} ${e.title}</strong></p>
                    <p style="color:${e.found ? '#ccc' : '#666'}; font-size:13px; margin-top:4px;">
                        ${e.found ? e.body : 'Not yet recovered.'}
                    </p>
                </div>`
            )
            .join('') +
        `<div class="evidence-box">
            <p style="margin-bottom:8px;"><strong>INVENTORY</strong></p>
            <div class="tab-bar">${invHtml}</div>
        </div>`;
}

function openJournal() {
    if (endingActive || terminalOpen) return;
    journalOpen = true;
    pauseOpen = false;
    pauseMenu.style.display = 'none';
    renderJournal();
    journalInterface.style.display = 'flex';
    if (controls.isLocked) controls.unlock();
}

function closeAllModalsAndResume() {
    terminalOpen = false;
    journalOpen = false;
    pauseOpen = false;
    terminalInterface.style.display = 'none';
    journalInterface.style.display = 'none';
    pauseMenu.style.display = 'none';
    startScreen.style.display = 'none';
    updateHUD();
    controls.lock();
}

function restartExperience() {
    gameState.reset();
    chapterManager.loadChapter(CHAPTER_IDS.CH1);
    camera.position.set(0, 1.7, 0);
    clearKeys();
    terminalOpen = false;
    journalOpen = false;
    pauseOpen = false;
    endingActive = false;
    hasEnteredGame = false;
    terminalInterface.style.display = 'none';
    journalInterface.style.display = 'none';
    pauseMenu.style.display = 'none';
    endingScreen.style.display = 'none';
    creditsScreen.style.display = 'none';
    startButton.textContent = 'ENTER THE ROOM';
    startSubtitle.textContent = 'YOU ARE NOT LOST. YOU ARE ERASED.';
    startScreen.style.display = 'flex';
    syncStartScreenSaveUI();
    updateHUD();
    showToast('EXPERIENCE RESET');
}

function syncStartScreenSaveUI() {
    if (gameState.hasSavedGame()) {
        continueButton.style.display = 'inline-block';
        restartButton.style.display = 'inline-block';
    } else {
        continueButton.style.display = 'none';
        restartButton.style.display = 'none';
    }
}

// CHAPTER TRANSITION SYSTEM
const chapterTransition = new ChapterTransition(
    chapterManager,
    camera,
    controls,
    (chapterName, position) => {
        clearKeys();
        gameState.setChapter(chapterName, position);
        updateHUD();
        startButton.textContent = 'ENTER AREA';
        startSubtitle.textContent = `CHECKPOINT SAVED // ${chapterName}`;
        startScreen.style.display = 'flex';
        syncStartScreenSaveUI();
        showToast(`SAVED: ${chapterName}`);
        facilityAI.onChapterEnter(chapterName);
        audioSystem.playAlert();
    }
);

startButton.addEventListener('click', () => {
    audioSystem.ensureStarted();
    audioSystem.playBeep();
    hasEnteredGame = true;
    endingActive = false;
    endingScreen.style.display = 'none';
    creditsScreen.style.display = 'none';
    controls.lock();
    facilityAI.onChapterEnter(chapterManager.currentChapter);
});

continueButton.addEventListener('click', () => {
    audioSystem.ensureStarted();
    audioSystem.playBeep();
    if (gameState.load()) {
        hasEnteredGame = true;
        const { currentChapter, playerPosition, endingReached } = gameState.state;
        chapterManager.loadChapter(currentChapter);
        camera.position.set(playerPosition.x, playerPosition.y, playerPosition.z);
        updateHUD();
        if (endingReached) {
            showEnding(endingReached);
            return;
        }
        startScreen.style.display = 'none';
        controls.lock();
        facilityAI.onChapterEnter(currentChapter);
    }
});

restartButton.addEventListener('click', restartExperience);
pauseRestartButton.addEventListener('click', restartExperience);
replayButton.addEventListener('click', restartExperience);
creditsRestartButton.addEventListener('click', restartExperience);
creditsButton.addEventListener('click', () => {
    endingScreen.style.display = 'none';
    creditsScreen.style.display = 'flex';
});

resumeButton.addEventListener('click', closeAllModalsAndResume);
pauseJournalButton.addEventListener('click', openJournal);
closeJournal.addEventListener('click', closeAllModalsAndResume);

controls.addEventListener('lock', () => {
    hasEnteredGame = true;
    pauseOpen = false;
    pauseMenu.style.display = 'none';
    startScreen.style.display = 'none';
    crosshair.style.display = 'block';
});

controls.addEventListener('unlock', () => {
    crosshair.style.display = 'none';
    interactionPrompt.style.display = 'none';

    if (terminalOpen || journalOpen || endingActive) {
        return;
    }

    if (hasEnteredGame) {
        pauseOpen = true;
        pauseMenu.style.display = 'flex';
    } else {
        startScreen.style.display = 'flex';
    }
});

syncStartScreenSaveUI();
updateHUD();
gameState.syncFromServer().then((loaded) => {
    if (loaded) {
        syncStartScreenSaveUI();
        updateHUD();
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

// ==========================================
// 11. ROOM BUILDER FOR ARCHIVE 405 & CHAPTER 3
// ==========================================

function buildSimpleRoom(group, floorColor, wallColor, lightColor) {
    const f = new THREE.Mesh(
        new THREE.PlaneGeometry(roomWidth, roomDepth),
        new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.85 })
    );
    f.rotation.x = -Math.PI / 2;
    f.receiveShadow = true;
    group.add(f);

    const wMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.8 });
    [
        [12, 5, 0.3, 0, 2.5, -6],
        [12, 5, 0.3, 0, 2.5, 6],
        [0.3, 5, 12, -6, 2.5, 0],
        [0.3, 5, 12, 6, 2.5, 0]
    ].forEach(([w, h, d, x, y, z]) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wMat);
        wall.position.set(x, y, z);
        wall.receiveShadow = true;
        group.add(wall);
    });

    const c = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 12),
        new THREE.MeshStandardMaterial({ color: 0x0d0d12, side: THREE.DoubleSide })
    );
    c.rotation.x = Math.PI / 2;
    c.position.y = 5;
    group.add(c);

    group.add(new THREE.AmbientLight(0xffffff, 0.45));
    const pLight = new THREE.PointLight(lightColor, 35, 16);
    pLight.position.set(0, 3.8, 0);
    group.add(pLight);
}

// Chapter 1 Terminal
const terminal = createTerminal(chapterGroup);

// Chapter 2 Terminal & Exit Door (+ side door to Subject 405 Archive)
createTerminal(chapter2Group);
createChapterDoor(chapter2Group, { x: 0, y: 0, z: -5.7 });
const archiveDoorCh2 = createChapterDoor(chapter2Group, { x: 5.7, y: 0, z: 0 });
archiveDoorCh2.rotation.y = -Math.PI / 2;

// Secret Area: Subject 405 Archive
buildSimpleRoom(archive405Group, 0x1a1111, 0x261717, 0xff2222);
createTerminal(archive405Group);
createChapterDoor(archive405Group, { x: 0, y: 0, z: -5.7 });

// Chapter 3: The Truth (Memory Core)
buildSimpleRoom(chapter3Group, 0x161620, 0x20202b, 0xff3030);
createTerminal(chapter3Group);

// ==========================================
// 12. SCOPED INTERACTION SYSTEM
// ==========================================

const interactables = [
    {
        chapter: CHAPTER_IDS.CH1,
        type: 'terminal',
        position: new THREE.Vector3(0, 1.7, -4),
        radius: 2.8,
        prompt: 'PRESS [E] TO ACCESS TERMINAL (CH. 01)'
    },
    {
        chapter: CHAPTER_IDS.CH1,
        type: 'door_ch1_exit',
        position: new THREE.Vector3(0, 1.7, -5.5),
        radius: 2.6,
        prompt: 'PRESS [E] TO EXIT TO CHAPTER 02'
    },
    {
        chapter: CHAPTER_IDS.CH2,
        type: 'terminal',
        position: new THREE.Vector3(0, 1.7, -4),
        radius: 2.8,
        prompt: 'PRESS [E] TO ACCESS FACILITY TERMINAL (CH. 02)'
    },
    {
        chapter: CHAPTER_IDS.CH2,
        type: 'door_ch2_exit',
        position: new THREE.Vector3(0, 1.7, -5.5),
        radius: 2.6,
        prompt: 'PRESS [E] TO ENTER CHAPTER 03 (MEMORY CORE)'
    },
    {
        chapter: CHAPTER_IDS.CH2,
        type: 'door_archive_405',
        position: new THREE.Vector3(5.0, 1.7, 0),
        radius: 2.8,
        prompt: 'PRESS [E] TO ENTER SUBJECT 405 ARCHIVE'
    },
    {
        chapter: CHAPTER_IDS.ARCHIVE_405,
        type: 'terminal',
        position: new THREE.Vector3(0, 1.7, -4),
        radius: 2.8,
        prompt: 'PRESS [E] TO ACCESS SUBJECT 405 TERMINAL'
    },
    {
        chapter: CHAPTER_IDS.ARCHIVE_405,
        type: 'door_archive_return',
        position: new THREE.Vector3(0, 1.7, -5.5),
        radius: 2.6,
        prompt: 'PRESS [E] TO RETURN TO MEMORY CORE (CH. 03)'
    },
    {
        chapter: CHAPTER_IDS.CH3,
        type: 'terminal',
        position: new THREE.Vector3(0, 1.7, -4),
        radius: 2.8,
        prompt: 'PRESS [E] TO ACCESS MEMORY CORE (CH. 03)'
    }
];

function getActiveInteractable() {
    const ch = chapterManager.currentChapter;
    let closest = null;
    let closestDist = Infinity;
    for (const item of interactables) {
        if (item.chapter !== ch) continue;
        const dist = camera.position.distanceTo(item.position);
        if (dist < item.radius && dist < closestDist) {
            closest = item;
            closestDist = dist;
        }
    }
    return closest;
}

const ENDINGS = {
    ESCAPE: {
        label: 'ENDING 01 // ESCAPE',
        title: 'ESCAPE',
        description:
            'You seal Project Mnemosyne behind you and walk out of the underground facility into 2049. You are free—but the truth stays buried.'
    },
    EXPOSE: {
        label: 'ENDING 02 // EXPOSE',
        title: 'EXPOSE',
        description:
            'You broadcast the complete Mnemosyne archive—including Subject 405—to the outside world. The Architect’s mistake can never be erased again.'
    },
    REBOOT: {
        label: 'ENDING 03 // REBOOT',
        title: 'REBOOT',
        description:
            'You initiate a full memory cycle reset. Tomorrow, another Subject 404 will wake up before the terminal with only fragments of who they were.'
    }
};

function showEnding(endingId) {
    const ending = ENDINGS[endingId] || ENDINGS.ESCAPE;
    endingActive = true;
    terminalOpen = false;
    journalOpen = false;
    pauseOpen = false;
    terminalInterface.style.display = 'none';
    journalInterface.style.display = 'none';
    pauseMenu.style.display = 'none';
    startScreen.style.display = 'none';
    interactionPrompt.style.display = 'none';

    if (controls.isLocked) controls.unlock();

    gameState.setEnding(endingId);
    endingLabel.textContent = ending.label;
    endingTitle.textContent = ending.title;
    endingDescription.textContent = ending.description;
    endingMeta.textContent = `EVIDENCE RECOVERED: ${gameState.getEvidenceCount()}/4 | SUBJECT 405 NOTE: ${
        gameState.state.evidence.subject_405_note ? 'DECRYPTED' : 'MISSING'
    }`;
    endingScreen.style.display = 'flex';
    syncStartScreenSaveUI();
}

function openTerminalModal() {
    terminalOpen = true;
    journalOpen = false;
    pauseOpen = false;
    journalInterface.style.display = 'none';
    pauseMenu.style.display = 'none';
    interactionPrompt.style.display = 'none';
    terminalInterface.style.display = 'flex';
    renderTerminalContent();
    controls.unlock();
}

function renderTerminalContent() {
    const ch = chapterManager.currentChapter;
    const ev = gameState.state.evidence;
    const solved = gameState.state.solved;

    if (ch === CHAPTER_IDS.CH1) {
        terminalTitle.textContent = 'CHAPTER 01 // THE TERMINAL';
        terminalBody.innerHTML = `
            <p>> PROJECT MNEMOSYNE // SUBJECT 404</p>
            <p class="terminal-highlight">YOU ARE NOT LOST. YOU ARE ERASED.</p>
            <div class="evidence-box">
                <p>> EVIDENCE: <strong>VOICE TRANSCRIPT 01</strong> (${ev.voice_transcript_01 ? 'RECOVERED' : 'AVAILABLE'})</p>
                <p style="font-size:13px; color:#ccc; margin-top:4px;">"Remember the year the Architect went under: <strong>MMXLIX</strong>."</p>
                <button id="ch1-ev-btn" class="ui-btn secondary-btn" style="margin-top:8px;" ${ev.voice_transcript_01 ? 'disabled' : ''}>
                    ${ev.voice_transcript_01 ? 'SAVED TO JOURNAL [J]' : 'COLLECT VOICE TRANSCRIPT 01'}
                </button>
            </div>
            <div class="terminal-form">
                <input id="ch1-code" class="terminal-input" type="text" placeholder="Decode MMXLIX..." ${solved.ch1 ? 'disabled' : ''}>
                <button id="ch1-submit" class="ui-btn primary-btn" ${solved.ch1 ? 'disabled' : ''}>${solved.ch1 ? 'UNLOCKED' : 'UNLOCK EXIT'}</button>
            </div>
            <p id="ch1-feedback" class="${solved.ch1 ? 'terminal-success' : 'terminal-warning'}" style="margin-top:10px;">
                ${solved.ch1 ? '> EXIT DOOR UNLOCKED. PROCEED TO CHAPTER 02.' : '> EXIT DOOR: LOCKED'}
            </p>
        `;
        document.getElementById('ch1-ev-btn').addEventListener('click', () => {
            gameState.collectEvidence('voice_transcript_01');
            showToast('COLLECTED: VOICE TRANSCRIPT 01');
            renderTerminalContent();
        });
        document.getElementById('ch1-submit').addEventListener('click', () => {
            const val = (document.getElementById('ch1-code').value || '').trim();
            const fb = document.getElementById('ch1-feedback');
            if (val === '2049') {
                gameState.markSolved('ch1');
                updateHUD();
                showToast('CH. 01 EXIT UNLOCKED');
                renderTerminalContent();
            } else {
                fb.className = 'terminal-warning';
                fb.textContent = '> INVALID CODE. Decode Roman numeral MMXLIX.';
            }
        });
        return;
    }

    if (ch === CHAPTER_IDS.CH2) {
        terminalTitle.textContent = 'CHAPTER 02 // THE FORGOTTEN FACILITY';
        terminalBody.innerHTML = `
            <p>> FACILITY TERMINAL // OFFLINE 17 YEARS</p>
            <div class="evidence-box">
                <p>> EVIDENCE: <strong>TRIAL OBSERVATION</strong> (${ev.trial_observation ? 'RECOVERED' : 'AVAILABLE'})</p>
                <p style="font-size:13px; color:#ccc; margin-top:4px;">Encrypted trace: <strong>2735</strong>. Rotate each digit <strong>+7 clockwise</strong> on a 0–9 wheel.</p>
                <button id="ch2-ev-btn" class="ui-btn secondary-btn" style="margin-top:8px;" ${ev.trial_observation ? 'disabled' : ''}>
                    ${ev.trial_observation ? 'SAVED TO JOURNAL [J]' : 'COLLECT TRIAL OBSERVATION'}
                </button>
            </div>
            <div class="terminal-form">
                <input id="ch2-code" class="terminal-input" type="text" placeholder="Enter decoded 4-digit code..." ${solved.ch2 ? 'disabled' : ''}>
                <button id="ch2-submit" class="ui-btn primary-btn" ${solved.ch2 ? 'disabled' : ''}>${solved.ch2 ? 'UNLOCKED' : 'UNLOCK CHAPTER 3 & ARCHIVE'}</button>
            </div>
            <p id="ch2-feedback" class="${solved.ch2 ? 'terminal-success' : 'terminal-warning'}" style="margin-top:10px;">
                ${solved.ch2 ? '> CHAPTER 3 & SUBJECT 405 ARCHIVE (EAST DOOR) UNLOCKED.' : '> ACCESS: LOCKED'}
            </p>
        `;
        document.getElementById('ch2-ev-btn').addEventListener('click', () => {
            gameState.collectEvidence('trial_observation');
            showToast('COLLECTED: TRIAL OBSERVATION');
            renderTerminalContent();
        });
        document.getElementById('ch2-submit').addEventListener('click', () => {
            const val = (document.getElementById('ch2-code').value || '').trim();
            const fb = document.getElementById('ch2-feedback');
            if (val === '9402') {
                gameState.markSolved('ch2');
                updateHUD();
                showToast('CH. 03 & SUBJECT 405 ARCHIVE UNLOCKED');
                renderTerminalContent();
            } else {
                fb.className = 'terminal-warning';
                fb.textContent = '> INVALID CODE. Shift each digit of 2735 by +7 (mod 10).';
            }
        });
        return;
    }

    if (ch === CHAPTER_IDS.ARCHIVE_405) {
        terminalTitle.textContent = 'SECRET AREA // SUBJECT 405 ARCHIVE';
        terminalBody.innerHTML = `
            <p>> CLASSIFIED SEALED RECORD DETECTED</p>
            <p>> FILE: <strong>SUBJECT 405 // SEALED NOTE</strong></p>
            <div class="terminal-form">
                <input id="a405-code" class="terminal-input" type="text" placeholder="Enter decryption code..." ${solved.archive405 ? 'disabled' : ''}>
                <button id="a405-submit" class="ui-btn primary-btn" ${solved.archive405 ? 'disabled' : ''}>${solved.archive405 ? 'DECRYPTED' : 'DECRYPT NOTE'}</button>
            </div>
            <p id="a405-feedback" class="${solved.archive405 ? 'terminal-success' : 'terminal-warning'}" style="margin-top:10px;">
                ${solved.archive405 ? '> DECRYPTED: Subject 404 is the Architect who voluntarily transferred their memory.' : '> STATUS: ENCRYPTED (Hint: Subject ID)'}
            </p>
        `;
        document.getElementById('a405-submit').addEventListener('click', () => {
            const val = (document.getElementById('a405-code').value || '').trim();
            const fb = document.getElementById('a405-feedback');
            if (val === '405') {
                gameState.markSolved('archive405');
                gameState.collectEvidence('subject_405_note');
                updateHUD();
                showToast('DECRYPTED: SUBJECT 405 // SEALED NOTE');
                renderTerminalContent();
            } else {
                fb.className = 'terminal-warning';
                fb.textContent = '> ACCESS DENIED. Enter code 405.';
            }
        });
        return;
    }

    // Chapter 3 - The Truth
    terminalTitle.textContent = 'CHAPTER 03 // THE TRUTH (MEMORY CORE)';
    terminalBody.innerHTML = `
        <p>> MEMORY CORE ONLINE // EVIDENCE: <strong>${gameState.getEvidenceCount()}/4</strong></p>
        <div class="evidence-box">
            <p>> <strong>PERSONAL MEMORY</strong>: ${ev.personal_memory ? 'RESTORED' : 'READY TO RECOVER'}</p>
            <button id="ch3-ev-btn" class="ui-btn secondary-btn" style="margin-top:8px;" ${ev.personal_memory ? 'disabled' : ''}>
                ${ev.personal_memory ? 'COMPLETE RECORD RESTORED' : 'RECOVER PERSONAL MEMORY'}
            </button>
        </div>
        <p style="margin-top:16px;">> CHOOSE FINAL PROTOCOL:</p>
        <div class="terminal-actions">
            <button id="end-escape" class="ui-btn primary-btn">ESCAPE</button>
            <button id="end-expose" class="ui-btn secondary-btn">EXPOSE</button>
            <button id="end-reboot" class="ui-btn ghost-btn">REBOOT</button>
        </div>
    `;
    document.getElementById('ch3-ev-btn').addEventListener('click', () => {
        gameState.collectEvidence('personal_memory');
        updateHUD();
        showToast('RECOVERED: PERSONAL MEMORY');
        renderTerminalContent();
    });
    document.getElementById('end-escape').addEventListener('click', () => showEnding('ESCAPE'));
    document.getElementById('end-expose').addEventListener('click', () => showEnding('EXPOSE'));
    document.getElementById('end-reboot').addEventListener('click', () => showEnding('REBOOT'));
}

function checkInteractables() {
    if (!controls.isLocked || terminalOpen || journalOpen || pauseOpen || endingActive) {
        interactionPrompt.style.display = 'none';
        return;
    }
    const active = getActiveInteractable();
    if (active) {
        interactionPrompt.textContent = active.prompt;
        interactionPrompt.style.display = 'block';
    } else {
        interactionPrompt.style.display = 'none';
    }
}

document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyJ' && !terminalOpen && !endingActive) {
        if (journalOpen) {
            closeAllModalsAndResume();
        } else if (hasEnteredGame) {
            openJournal();
        }
        return;
    }

    if (event.code !== 'KeyE' || !controls.isLocked || terminalOpen || journalOpen || endingActive) {
        return;
    }

    const active = getActiveInteractable();
    if (!active) return;

    if (active.type === 'terminal') {
        openTerminalModal();
    } else if (active.type === 'door_ch1_exit') {
        if (!gameState.state.solved.ch1) {
            showToast('LOCKED: DECODE MMXLIX (2049) FIRST');
            return;
        }
        chapterTransition.switchChapter(CHAPTER_IDS.CH2, { x: 0, y: 1.7, z: 4 });
    } else if (active.type === 'door_ch2_exit') {
        if (!gameState.state.solved.ch2) {
            showToast('LOCKED: DECODE 2735 (+7 WHEEL) FIRST');
            return;
        }
        chapterTransition.switchChapter(CHAPTER_IDS.CH3, { x: 0, y: 1.7, z: 4 });
    } else if (active.type === 'door_archive_405') {
        if (!gameState.state.archive405Unlocked) {
            showToast('LOCKED: COMPLETE CHAPTER 2 TERMINAL FIRST');
            return;
        }
        chapterTransition.switchChapter(CHAPTER_IDS.ARCHIVE_405, { x: 0, y: 1.7, z: 4 });
    } else if (active.type === 'door_archive_return') {
        chapterTransition.switchChapter(CHAPTER_IDS.CH3, { x: 0, y: 1.7, z: 4 });
    }
});

closeTerminal.addEventListener('click', closeAllModalsAndResume);

// ==========================================
// 13. ANIMATION LOOP
// ==========================================

function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    updateMovement(delta);
    checkInteractables();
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