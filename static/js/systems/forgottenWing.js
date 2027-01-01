import * as THREE from 'three';
import {
    AUTHENTIC_RECORDING_ID,
    FINAL_AUTHORIZATION_STAGES,
    MEMORY_FRAGMENT_IDS,
    MEMORY_SEQUENCE,
    OBSERVATION_RECORDING_IDS,
    PATIENT_RECORD_ANSWERS,
    PATIENT_RECORD_IDS
} from './chapterProgression.js?v=20270103-lab-direct';
import { bunkerMaterials, dressBunkerCorridor } from './bunkerEnvironment.js?v=20261231-bunker1';

const MEMORY_REVELATION = 'SUBJECT 404 INITIATED THE TRANSFER MANUALLY.';

const PATIENT_DOCUMENTS = [
    { id: '401', position: [-4.25, 0, 1.5], title: 'PATIENT 401 // INTAKE FRAGMENT', text: 'TRANSFER REPORT: mnemonic bridge collapsed during first activation. Outcome: failed memory transfer.' },
    { id: '402', position: [4.25, 0, 0], title: 'PATIENT 402 // IDENTITY REVIEW', text: 'RECONSTRUCTION REPORT: patient rejected the reconstructed identity. Outcome: rejected identity reconstruction.' },
    { id: '403', position: [-4.25, 0, -3.2], title: 'PATIENT 403 // NEURAL TRACE', text: 'NEURAL REPORT: memory blocks separated and would not reintegrate. Outcome: memory fragmentation.' },
    { id: '404', position: [4.25, 0, -5.8], title: 'PATIENT 404 // TRANSFER LOG', text: 'TRANSFER REPORT: complete memory continuity signal confirmed. Outcome: successful memory transfer.' }
];

const RECORDINGS = [
    { id: 'record-01', position: [-3.6, 0, -23], title: 'SLOT 01 // SUBJECT 401', time: '22:14:08', transcript: 'Transfer failed. No stable memory pattern was recovered.' },
    { id: 'record-02', markerType: 'evidence-box', position: [3.6, 0, -23], title: 'SLOT 02 // SUBJECT 402', time: '22:19:41', transcript: 'Identity reconstruction rejected by Subject 402. Playback ends.' },
    { id: 'record-03', markerType: 'evidence-box', position: [-3.6, 0, -27], title: 'SLOT 03 // SECURITY REVIEW', time: '22:31:02', transcript: 'Subject 404 has not entered the transfer chamber. No transfer has been initiated.' },
    { id: 'record-04', position: [3.6, 0, -27], title: 'SLOT 04 // SUBJECT 404', time: '22:32:17', transcript: 'Subject 404 continuity signal is stable. Transfer complete.' }
];

const MEMORY_FRAGMENTS = [
    { id: 'memory-01', position: [-4.2, 0, -34], title: 'FRAGMENT A // REQUEST', text: 'A request for memory deletion was filed under Subject 404.' },
    { id: 'memory-02', markerLabel: 'SUBJECT 402', position: [4.2, 0, -35], title: 'FRAGMENT B // DENIAL', text: 'The request was denied. The review record contains no explanation.' },
    { id: 'memory-03', markerLabel: 'SUBJECT 403', position: [-4.2, 0, -39], title: 'FRAGMENT C // MANUAL ACCESS', text: 'A manual control was activated after the denial was recorded.' },
    { id: 'memory-04', position: [4.2, 0, -41], title: 'FRAGMENT D // TRANSFER', text: 'The transfer began under Subject 404 credentials.' }
];

const DOOR_DEFINITIONS = [
    { id: 'return', z: 6, allows: state => state.entered },
    { id: 'patient', z: -8, allows: state => state.patientRecordsComplete },
    { id: 'observation', z: -20, allows: state => state.patientRecordsComplete },
    { id: 'lab', z: -32, allows: state => state.authenticRecordingIdentified },
    { id: 'records', z: -44, allows: state => state.memorySequenceCompleted },
    { id: 'exit', z: -56, allows: state => state.completed }
];

const CONSOLE_INTERACTIONS = [
    {
        id: 'records',
        position: [0, -2.2],
        modal: '#wing-records-interface',
        prompt: state => state.patientRecordsComplete
            ? 'PATIENT RECORDS // COMPLETED'
            : 'PRESS [E] TO RECONSTRUCT PATIENT RECORDS'
    },
    {
        id: 'observation',
        position: [0, -25],
        modal: '#wing-observation-interface',
        markerLabel: 'OBSERVATION CONSOLE',
        prompt: state => state.authenticRecordingIdentified
            ? 'OBSERVATION RECORDING // VERIFIED'
            : 'PRESS [E] TO COMPARE RECORDINGS'
    },
    {
        id: 'memory',
        position: [0, -38],
        modal: '#wing-memory-interface',
        markerLabel: 'MEMORY SEQUENCE CONSOLE',
        prompt: state => state.memorySequenceCompleted
            ? 'MEMORY SEQUENCE // RESTORED'
            : 'PRESS [E] TO SYNCHRONIZE MEMORIES'
    },
    {
        id: 'authorization',
        position: [0, -50],
        modal: '#wing-authorization-interface',
        markerLabel: 'FINAL AUTHORIZATION CONSOLE',
        prompt: state => state.completed
            ? 'FINAL AUTHORIZATION // COMPLETE'
            : 'PRESS [E] FOR FINAL EXIT AUTHORIZATION'
    }
];

const DIVIDER_Z_POSITIONS = [-8, -20, -32, -44, -56];
const DESKS = [
    { x: 0, z: -1.5, rotation: 0, screen: true },
    { x: -4.7, z: -12, rotation: Math.PI / 2, screen: false },
    { x: 4.7, z: -16, rotation: Math.PI / 2, screen: false },
    { x: -4.6, z: -24, rotation: Math.PI / 2, screen: true, recordingId: 'record-01' },
    { x: 4.6, z: -28, rotation: Math.PI / 2, screen: true, recordingId: 'record-04' },
    { x: -4.65, z: -36, rotation: Math.PI / 2, screen: true },
    { x: 4.65, z: -40, rotation: Math.PI / 2, screen: true },
    { x: -4.6, z: -49, rotation: Math.PI / 2, screen: false },
    { x: 4.6, z: -53, rotation: Math.PI / 2, screen: false }
];
const PATIENT_BEDS = Array.from({ length: 4 }, (_, room) => {
    const z = -10.5 - room * 2.1;
    return { x: room % 2 ? 4.6 : -4.6, bedZ: z - .7 };
});
const TRANSFER_MACHINES = [-3.2, 3.2];
const PLAYER_COLLISION_RADIUS = .32;
const EVIDENCE_BOX_SIZE = { width: .62, height: .6, depth: .5 };
const EVIDENCE_TABLE_SIZE = { width: 1.05, depth: .85 };
const CONSOLE_TABLE_SIZE = { width: 1.5, depth: 1.1 };
const TABLETOP_HEIGHT = .12;
const TABLETOP_CENTER_Y = .68;
const TABLE_LEG_HEIGHT = .62;
const EVIDENCE_BOX_CENTER_Y = TABLETOP_CENTER_Y + TABLETOP_HEIGHT / 2 + EVIDENCE_BOX_SIZE.height / 2;
const EVIDENCE_LABEL_Y = EVIDENCE_BOX_CENTER_Y + EVIDENCE_BOX_SIZE.height / 2 + .2;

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

function evidenceTableStation(position) {
    return {
        x: position[0],
        z: position[2],
        ...EVIDENCE_TABLE_SIZE
    };
}

function consoleTableStation(position) {
    return {
        x: position[0],
        z: position[1],
        ...CONSOLE_TABLE_SIZE
    };
}

const TABLE_STATIONS = [
    ...PATIENT_DOCUMENTS.map(record => evidenceTableStation(record.position)),
    ...RECORDINGS
        .filter(record => record.markerType === 'evidence-box')
        .map(record => evidenceTableStation(record.position)),
    ...MEMORY_FRAGMENTS
        .filter(fragment => fragment.markerLabel)
        .map(fragment => evidenceTableStation(fragment.position)),
    ...CONSOLE_INTERACTIONS
        .filter(consoleRecord => consoleRecord.markerLabel)
        .map(consoleRecord => consoleTableStation(consoleRecord.position))
];

const STATIC_OBSTACLES = [
    ...DIVIDER_Z_POSITIONS.flatMap(z => [
        boxObstacle(-3.75, z, 4.5, .35),
        boxObstacle(3.75, z, 4.5, .35)
    ]),
    ...TABLE_STATIONS.map(({ x, z, width, depth }) =>
        boxObstacle(x, z, width, depth)
    ),
    ...DESKS.map(({ x, z, rotation }) => boxObstacle(x, z, 1.8, .95, rotation)),
    ...PATIENT_BEDS.map(({ x, bedZ }) =>
        boxObstacle(x, bedZ + .075, 1.5, 2.95)
    ),
    ...TRANSFER_MACHINES.map(x =>
        boxObstacle(x, -37.5, 1.55, 1.7, x < 0 ? -.15 : .15)
    )
];

function makeDefaultState() {
    return {
        entered: false,
        patientRecordsFound: [],
        patientRecordAnswers: {},
        patientRecordDraft: {},
        patientRecordsComplete: false,
        observationRecordingsFound: [],
        recordingSelection: '',
        authenticRecordingAnswer: null,
        authenticRecordingIdentified: false,
        memoryFragmentsFound: [],
        memorySequence: [],
        memorySequenceCompleted: false,
        finalAuthorizationStages: [],
        finalExitAuthorized: false,
        completed: false,
        doorsOpen: [],
        events: {
            lightsSequencePlayed: false,
            emptyRoomSoundPlayed: false,
            silhouettePlayed: false,
            terminalWakePlayed: false,
            finalSequencePlayed: false
        }
    };
}

function makeSign(text, color = '#ff4455') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    context.fillStyle = '#071018';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = color;
    context.lineWidth = 5;
    context.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
    context.font = 'bold 28px monospace';
    context.fillStyle = color;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2, 470);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, .8),
        new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
    );
}

function addRoomLabel(parent, text, x, z, color) {
    const sign = makeSign(text, color);
    sign.position.set(x, 3.8, z);
    parent.add(sign);
}

function addBox(parent, geometry, material, x, y, z, options = {}) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (options.rotationY) mesh.rotation.y = options.rotationY;
    parent.add(mesh);
    return mesh;
}

function addTable(parent, x, z, tabletopMaterial, legMaterial, size) {
    addBox(
        parent,
        new THREE.BoxGeometry(size.width, TABLETOP_HEIGHT, size.depth),
        tabletopMaterial,
        x,
        TABLETOP_CENTER_Y,
        z
    );

    const legX = (size.width - .12) / 2;
    const legZ = (size.depth - .12) / 2;
    for (const offsetX of [-legX, legX]) {
        for (const offsetZ of [-legZ, legZ]) {
            addBox(
                parent,
                new THREE.BoxGeometry(.12, TABLE_LEG_HEIGHT, .12),
                legMaterial,
                x + offsetX,
                TABLE_LEG_HEIGHT / 2,
                z + offsetZ
            );
        }
    }
}

function buildEnvironment(parent) {
    const wallMaterial = bunkerMaterials.concrete;
    const floorMaterial = bunkerMaterials.floor;
    const glassMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x27404c, metalness: .2, roughness: .16, transparent: true, opacity: .3
    });
    const redMaterial = new THREE.MeshStandardMaterial({
        color: 0x26090c, emissive: 0x7d121d, emissiveIntensity: 1.2,
        metalness: .6, roughness: .35
    });
    const blueMaterial = new THREE.MeshStandardMaterial({
        color: 0x061627, emissive: 0x1387dd, emissiveIntensity: 1.25,
        metalness: .3, roughness: .32
    });
    const trimMaterial = bunkerMaterials.edge;
    const tabletopMaterial = new THREE.MeshStandardMaterial({
        color: 0x252f38, metalness: .72, roughness: .58
    });
    const lights = [];

    const floor = addBox(parent, new THREE.BoxGeometry(12, .24, 70), floorMaterial, 0, -.12, -28);
    floor.receiveShadow = true;
    addBox(parent, new THREE.BoxGeometry(.4, 5, 70), wallMaterial, -6, 2.5, -28);
    addBox(parent, new THREE.BoxGeometry(.4, 5, 70), wallMaterial, 6, 2.5, -28);
    addBox(parent, new THREE.BoxGeometry(12, .25, 70), wallMaterial, 0, 5, -28);
    addBox(parent, new THREE.BoxGeometry(12, 5, .4), wallMaterial, 0, 2.5, 7);
    addBox(parent, new THREE.BoxGeometry(12, 5, .4), wallMaterial, 0, 2.5, -63);

    DIVIDER_Z_POSITIONS.forEach(z => {
        addBox(parent, new THREE.BoxGeometry(4.5, 5, .35), wallMaterial, -3.75, 2.5, z);
        addBox(parent, new THREE.BoxGeometry(4.5, 5, .35), wallMaterial, 3.75, 2.5, z);
        addBox(parent, new THREE.BoxGeometry(3, .7, .35), wallMaterial, 0, 4.65, z);
    });

    addRoomLabel(parent, '01 // RECEPTION', 0, 5.1, '#ff5868');
    addRoomLabel(parent, '02 // PATIENT CORRIDOR', 0, -8.7, '#ec5364');
    addRoomLabel(parent, '03 // OBSERVATION', 0, -20.7, '#85c8ed');
    addRoomLabel(parent, '04 // EXPERIMENT LAB', 0, -32.7, '#55b6ff');
    addRoomLabel(parent, '05 // RECORDS ARCHIVE', 0, -44.7, '#ff5968');

    const lightPositions = [
        [0, 3.8, -2, 0xff293c, 30, 12], [0, 3.8, -10, 0xff1e35, 18, 12],
        [0, 3.8, -16, 0xb51b33, 18, 12], [0, 3.8, -23, 0x49a8ff, 22, 12],
        [0, 3.8, -29, 0x3a9dff, 20, 12], [0, 3.8, -35, 0x178bff, 26, 13],
        [0, 3.8, -41, 0x227bd8, 24, 13], [0, 3.8, -47, 0xff3048, 22, 12],
        [0, 3.8, -53, 0xff263c, 24, 12], [0, 3.8, -60, 0xff3048, 18, 10]
    ];
    lightPositions.forEach(([x, y, z, color, intensity, distance], index) => {
        const light = new THREE.PointLight(color, intensity, distance);
        light.position.set(x, y, z);
        light.castShadow = index % 3 === 0;
        parent.add(light);
        lights.push({ light, baseIntensity: intensity, phase: index * 1.13 });
        const fixture = addBox(parent, new THREE.BoxGeometry(1.7, .08, .3), trimMaterial, x, 4.75, z);
        fixture.material = index >= 5 && index <= 6 ? blueMaterial : redMaterial;
    });
    parent.add(new THREE.AmbientLight(0x7c8794, .18));
    dressBunkerCorridor(parent, {
        dividerZ: DIVIDER_Z_POSITIONS,
        roomLabels: [
            { text: '01 // RECEPTION // TRIAGE', z: 5.1 },
            { text: '02 // PATIENT CONTAINMENT', z: -14.1 },
            { text: '03 // OBSERVATION', z: -26.1 },
            { text: '04 // EXPERIMENT LAB', z: -38.1 },
            { text: '05 // RECORDS ARCHIVE', z: -50.1 }
        ],
        accent: 0xff3a42
    }).forEach(light => {
        lights.push({
            light,
            baseIntensity: light.userData.baseIntensity,
            phase: light.userData.flickerPhase
        });
    });

    DESKS.forEach(({ x, z, rotation, screen, recordingId }) => {
        addBox(parent, new THREE.BoxGeometry(1.8, .15, .95), trimMaterial, x, .95, z, { rotationY: rotation });
        addBox(parent, new THREE.BoxGeometry(.2, .9, .2), wallMaterial, x, .48, z, { rotationY: rotation });
        if (screen) {
            const monitor = addBox(parent, new THREE.BoxGeometry(1.1, .7, .12), blueMaterial, x, 1.45, z - .25, { rotationY: rotation });
            monitor.userData.isScreen = true;
        }
        if (recordingId) {
            const recording = RECORDINGS.find(item => item.id === recordingId);
            const label = makeSign(recording.title, '#65baff');
            label.scale.set(.25, .25, 1);
            label.position.set(x, 1.92, z - .25);
            label.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
            parent.add(label);
        }
    });

    PATIENT_BEDS.forEach(({ x, bedZ }, room) => {
        const z = -10.5 - room * 2.1;
        addBox(parent, new THREE.BoxGeometry(.12, 2.1, 1.4), trimMaterial, -5.72, 1.8, z);
        addBox(parent, new THREE.BoxGeometry(.08, 1.55, 1.05), glassMaterial, -5.64, 1.85, z);
        addBox(parent, new THREE.BoxGeometry(.12, 2.1, 1.4), trimMaterial, 5.72, 1.8, z - 1);
        addBox(parent, new THREE.BoxGeometry(.08, 1.55, 1.05), glassMaterial, 5.64, 1.85, z - 1);
        const bed = addBox(parent, new THREE.BoxGeometry(1.5, .22, 2.8), trimMaterial, x, .65, bedZ);
        bed.material = new THREE.MeshStandardMaterial({ color: 0x303a42, metalness: .35, roughness: .8 });
        addBox(parent, new THREE.BoxGeometry(1.25, .16, .6), wallMaterial, x, .84, z + .55);
        const monitor = addBox(parent, new THREE.BoxGeometry(.62, .42, .08), blueMaterial, x, 1.6, z + .42);
        monitor.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
        addBox(parent, new THREE.BoxGeometry(.12, .48, .12), trimMaterial, x, 1.28, z + .42);
    });

    PATIENT_DOCUMENTS.forEach(record => {
        const [x, , z] = record.position;
        addTable(parent, x, z, tabletopMaterial, trimMaterial, EVIDENCE_TABLE_SIZE);
        addBox(
            parent,
            new THREE.BoxGeometry(EVIDENCE_BOX_SIZE.width, EVIDENCE_BOX_SIZE.height, EVIDENCE_BOX_SIZE.depth),
            blueMaterial,
            x,
            EVIDENCE_BOX_CENTER_Y,
            z
        );
        const label = makeSign('SUBJECT ' + record.id, '#65baff');
        label.scale.set(.2, .2, 1);
        label.position.set(x, EVIDENCE_LABEL_Y, z);
        label.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
        parent.add(label);
    });

    RECORDINGS.filter(record => record.markerType === 'evidence-box').forEach(record => {
        const [x, , z] = record.position;
        addTable(parent, x, z, tabletopMaterial, trimMaterial, EVIDENCE_TABLE_SIZE);
        addBox(
            parent,
            new THREE.BoxGeometry(EVIDENCE_BOX_SIZE.width, EVIDENCE_BOX_SIZE.height, EVIDENCE_BOX_SIZE.depth),
            blueMaterial,
            x,
            EVIDENCE_BOX_CENTER_Y,
            z
        );
        const label = makeSign(record.title, '#65baff');
        label.scale.set(.25, .25, 1);
        label.position.set(x, EVIDENCE_LABEL_Y, z);
        label.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
        parent.add(label);
    });

    MEMORY_FRAGMENTS.filter(fragment => fragment.markerLabel).forEach(fragment => {
        const [x, , z] = fragment.position;
        addTable(parent, x, z, tabletopMaterial, trimMaterial, EVIDENCE_TABLE_SIZE);
        addBox(
            parent,
            new THREE.BoxGeometry(EVIDENCE_BOX_SIZE.width, EVIDENCE_BOX_SIZE.height, EVIDENCE_BOX_SIZE.depth),
            blueMaterial,
            x,
            EVIDENCE_BOX_CENTER_Y,
            z
        );
        const label = makeSign(fragment.markerLabel, '#65baff');
        label.scale.set(.2, .2, 1);
        label.position.set(x, EVIDENCE_LABEL_Y, z);
        label.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
        parent.add(label);
    });

    CONSOLE_INTERACTIONS.filter(consoleRecord => consoleRecord.markerLabel).forEach(consoleRecord => {
        const [x, z] = consoleRecord.position;
        addTable(parent, x, z, tabletopMaterial, trimMaterial, CONSOLE_TABLE_SIZE);
        addBox(parent, new THREE.BoxGeometry(.9, .6, .7), blueMaterial, x, EVIDENCE_BOX_CENTER_Y, z);
        const label = makeSign(consoleRecord.markerLabel, '#65baff');
        label.scale.set(.3, .3, 1);
        label.position.set(x, EVIDENCE_LABEL_Y, z);
        parent.add(label);
    });

    const machineMaterial = new THREE.MeshStandardMaterial({
        color: 0x25323d, metalness: .75, roughness: .3
    });
    const coilMaterial = new THREE.MeshStandardMaterial({
        color: 0x124168, emissive: 0x158fff, emissiveIntensity: 1.8, metalness: .7
    });
    for (let x of TRANSFER_MACHINES) {
        const machine = addBox(parent, new THREE.BoxGeometry(1.55, 2.5, 1.7), machineMaterial, x, 1.25, -37.5);
        addBox(parent, new THREE.TorusGeometry(.62, .08, 10, 32), coilMaterial, x, 2.2, -36.55);
        addBox(parent, new THREE.BoxGeometry(.45, .35, .2), blueMaterial, x, 2.8, -37.5);
        machine.rotation.y = x < 0 ? -.15 : .15;
    }

    const silhouette = new THREE.Group();
    const silhouetteMaterial = new THREE.MeshBasicMaterial({ color: 0x020407 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(.22, .34, 1.05, 8), silhouetteMaterial);
    torso.position.y = 1.05;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 8), silhouetteMaterial);
    head.position.y = 1.72;
    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, .8, 6), silhouetteMaterial);
    leftLeg.position.set(-.16, .3, 0);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = .16;
    silhouette.add(torso, head, leftLeg, rightLeg);
    silhouette.position.set(-5.3, .05, -24.8);
    silhouette.visible = false;
    parent.add(silhouette);

    const doors = new Map();
    DOOR_DEFINITIONS.forEach(definition => {
        const frame = new THREE.Group();
        const frameMaterial = new THREE.MeshStandardMaterial({
            color: 0x414951, metalness: .85, roughness: .32
        });
        const panel = new THREE.Mesh(new THREE.BoxGeometry(2.85, 3.1, .2), bunkerMaterials.darkSteel);
        panel.position.y = 1.55;
        const warningStripe = new THREE.Mesh(new THREE.BoxGeometry(2.55, .14, .035), redMaterial);
        warningStripe.position.set(0, .34, .118);
        panel.add(warningStripe);
        for (const x of [-1.22, 1.22]) {
            const brace = new THREE.Mesh(new THREE.BoxGeometry(.12, 2.72, .035), bunkerMaterials.edge);
            brace.position.set(x, 0, .118);
            panel.add(brace);
        }
        frame.add(panel);
        addBox(frame, new THREE.BoxGeometry(.18, 3.4, .32), frameMaterial, -1.55, 1.7, 0);
        addBox(frame, new THREE.BoxGeometry(.18, 3.4, .32), frameMaterial, 1.55, 1.7, 0);
        addBox(frame, new THREE.BoxGeometry(3.28, .18, .32), frameMaterial, 0, 3.3, 0);
        frame.position.z = definition.z;
        parent.add(frame);
        doors.set(definition.id, { definition, frame, panel });
    });

    return { lights, silhouette, doors, blueMaterial };
}

export function createForgottenWing(parent, options) {
    const state = {
        ...makeDefaultState(),
        ...(options.initialState || {})
    };
    state.events = { ...makeDefaultState().events, ...(options.initialState?.events || {}) };
    state.doorsOpen = [...(options.initialState?.doorsOpen || [])];
    state.patientRecordsFound = [...(options.initialState?.patientRecordsFound || [])];
    state.patientRecordAnswers = { ...(options.initialState?.patientRecordAnswers || {}) };
    state.patientRecordDraft = { ...(options.initialState?.patientRecordDraft || {}) };
    state.observationRecordingsFound = [...(options.initialState?.observationRecordingsFound || [])];
    state.memoryFragmentsFound = [...(options.initialState?.memoryFragmentsFound || [])];
    state.memorySequence = [...(options.initialState?.memorySequence || [])];
    state.finalAuthorizationStages = [...(options.initialState?.finalAuthorizationStages || [])];

    const environment = buildEnvironment(parent);
    const { lights, silhouette, doors } = environment;
    const ui = options.ui;
    let lockdownUntil = 0;
    let blackoutUntil = 0;
    let silhouetteUntil = 0;
    let finalStoryTimer = null;
    let lastSavedObjective = '';

    function snapshot() {
        return {
            entered: state.entered,
            patientRecordsFound: [...state.patientRecordsFound],
            patientRecordAnswers: { ...state.patientRecordAnswers },
            patientRecordDraft: { ...state.patientRecordDraft },
            patientRecordsComplete: state.patientRecordsComplete,
            observationRecordingsFound: [...state.observationRecordingsFound],
            recordingSelection: state.recordingSelection,
            authenticRecordingAnswer: state.authenticRecordingAnswer,
            authenticRecordingIdentified: state.authenticRecordingIdentified,
            memoryFragmentsFound: [...state.memoryFragmentsFound],
            memorySequence: [...state.memorySequence],
            memorySequenceCompleted: state.memorySequenceCompleted,
            finalAuthorizationStages: [...state.finalAuthorizationStages],
            finalExitAuthorized: state.finalExitAuthorized,
            completed: state.completed,
            doorsOpen: [...state.doorsOpen],
            events: { ...state.events }
        };
    }

    function changed() {
        doors.forEach((door, id) => {
            const open = state.doorsOpen.includes(id);
            door.panel.visible = !open;
            door.frame.rotation.y = open ? Math.PI / 2 : 0;
            door.frame.userData.open = open;
        });
        options.onProgress(snapshot());
        updateObjective();
    }

    function updateObjective() {
        const objective = !state.patientRecordsComplete
            ? 'THE FORGOTTEN WING // RECONSTRUCT THE FOUR PATIENT RECORDS'
            : !state.authenticRecordingIdentified
                ? 'THE FORGOTTEN WING // IDENTIFY THE FALSIFIED OBSERVATION RECORDING'
                : !state.memorySequenceCompleted
                    ? 'THE FORGOTTEN WING // RESTORE THE MEMORY SEQUENCE'
                    : !state.completed
                        ? 'THE FORGOTTEN WING // COMPLETE FINAL EXIT AUTHORIZATION'
                        : 'CHAPTER 2 COMPLETE // PROCEED TO THE LABORATORY';
        if (objective !== lastSavedObjective) {
            lastSavedObjective = objective;
            options.setObjective(objective);
        }
    }

    function playVoice(text) {
        if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = .86;
        utterance.pitch = .82;
        utterance.volume = .65;
        window.speechSynthesis.speak(utterance);
    }

    function showEvent(text, voiceText = text) {
        options.showAlert(text, 5200);
        playVoice(voiceText);
        options.playTone(160, .65);
    }

    function openModal(element) {
        options.openModal(element);
    }

    function closeModal(element) {
        options.closeModal(element);
    }

    function closeAllWingModals() {
        ui.querySelectorAll('.wing-modal').forEach(element => {
            if (element.style.display === 'flex') closeModal(element);
        });
    }

    function gateIsUnlocked(id) {
        const door = doors.get(id);
        return Boolean(door && door.definition.allows(state));
    }

    function gateAt(position) {
        let closest = null;
        let distance = 2.15;
        doors.forEach((door, id) => {
            const candidate = Math.hypot(position.x, position.z - door.definition.z);
            if (candidate < distance) {
                closest = { id, door, distance: candidate };
                distance = candidate;
            }
        });
        return closest;
    }

    function doorPrompt(id) {
        if (id === 'return') {
            options.onReturn();
            return;
        }
        const labels = {
            patient: 'PATIENT CORRIDOR',
            observation: 'OBSERVATION ROOM',
            lab: 'EXPERIMENT LAB',
            records: 'RECORDS ARCHIVE'
        };
        const door = doors.get(id);
        if (!gateIsUnlocked(id)) {
            const requirements = {
                patient: 'RECONSTRUCT THE PATIENT RECORDS FIRST',
                observation: 'RECONSTRUCT THE PATIENT RECORDS FIRST',
                lab: 'IDENTIFY THE AUTHENTIC RECORDING FIRST',
                records: 'RESTORE THE MEMORY SEQUENCE FIRST',
                exit: 'COMPLETE FINAL EXIT AUTHORIZATION FIRST'
            };
            options.showAlert('ACCESS DENIED // ' + requirements[id]);
            return;
        }
        if (id === 'exit') {
            options.onExit();
            return;
        }
        if (!state.doorsOpen.includes(id)) {
            state.doorsOpen.push(id);
            door.frame.rotation.y = Math.PI / 2;
            options.playTone(340, .25);
            options.showAlert('SECURITY DOOR OPEN // ' + labels[id]);
            changed();
        } else {
            options.showAlert('DOOR ALREADY OPEN // ' + labels[id]);
        }
    }

    function revealPatientDocument(documentRecord) {
        if (!state.patientRecordsFound.includes(documentRecord.id)) {
            state.patientRecordsFound.push(documentRecord.id);
            changed();
        }
        ui.querySelector('#wing-evidence-title').textContent = documentRecord.title;
        ui.querySelector('#wing-evidence-copy').textContent = documentRecord.text;
        openModal(ui.querySelector('#wing-evidence-interface'));
    }

    function revealRecording(recording) {
        if (!state.observationRecordingsFound.includes(recording.id)) {
            state.observationRecordingsFound.push(recording.id);
            changed();
        }
        ui.querySelector('#wing-evidence-title').textContent = recording.title + ' // ' + recording.time;
        ui.querySelector('#wing-evidence-copy').textContent = recording.transcript;
        openModal(ui.querySelector('#wing-evidence-interface'));
    }

    function revealMemoryFragment(fragment) {
        if (!state.memoryFragmentsFound.includes(fragment.id)) {
            state.memoryFragmentsFound.push(fragment.id);
            changed();
        }
        ui.querySelector('#wing-evidence-title').textContent = fragment.title;
        ui.querySelector('#wing-evidence-copy').textContent = fragment.text;
        openModal(ui.querySelector('#wing-evidence-interface'));
    }

    function isNearRecord(position, record) {
        return Math.hypot(
            position.x - record.position[0],
            position.z - record.position[2]
        ) < 2.1;
    }

    function enter() {
        if (!state.entered) {
            state.entered = true;
            changed();
        }
        if (!state.events.lightsSequencePlayed) {
            state.events.lightsSequencePlayed = true;
            changed();
            blackoutUntil = performance.now() + 1900;
            showEvent(
                'FACILITY SECURITY NOTICE // LIGHTS OFFLINE // SECURITY DOOR SEALED BEHIND YOU',
                'Facility security notice. Unregistered subject detected. Subject identification: four zero four. Previous location: memory containment. Status: deceased.'
            );
            window.setTimeout(() => {
                state.doorsOpen = Array.from(new Set([...state.doorsOpen, 'patient']));
                changed();
                options.showAlert('FORWARD SECURITY DOOR OPEN // THE FORGOTTEN WING', 4200);
            }, 2000);
        }
        lastSavedObjective = '';
        updateObjective();
    }

    function interact(position) {
        const gate = gateAt(position);
        if (gate) {
            doorPrompt(gate.id);
            return true;
        }

        const documentRecord = PATIENT_DOCUMENTS.find(record =>
            !state.patientRecordsFound.includes(record.id) &&
            isNearRecord(position, record)
        );
        if (documentRecord) {
            revealPatientDocument(documentRecord);
            return true;
        }
        const recording = RECORDINGS.find(item =>
            !state.observationRecordingsFound.includes(item.id) &&
            Math.hypot(position.x - item.position[0], position.z - item.position[2]) < 2.1
        );
        if (recording) {
            revealRecording(recording);
            return true;
        }
        const fragment = MEMORY_FRAGMENTS.find(item =>
            !state.memoryFragmentsFound.includes(item.id) &&
            Math.hypot(position.x - item.position[0], position.z - item.position[2]) < 2.1
        );
        if (fragment) {
            revealMemoryFragment(fragment);
            return true;
        }

        const consoleRecord = CONSOLE_INTERACTIONS.find(item =>
            Math.hypot(position.x - item.position[0], position.z - item.position[1]) < 2.6
        );
        if (consoleRecord) {
            openModal(ui.querySelector(consoleRecord.modal));
            return true;
        }

        options.showAlert('NO INTERACTIVE RECORD WITHIN REACH');
        return true;
    }

    function prompt(position) {
        const gate = gateAt(position);
        if (gate) {
            if (gate.id === 'return') return 'PRESS [E] TO RETURN TO THE TERMINAL';
            if (gate.id === 'exit' && state.doorsOpen.includes('exit')) {
                return 'PRESS [E] TO ENTER THE LABORATORY';
            }
            return state.doorsOpen.includes(gate.id)
                ? 'PRESS [E] TO PASS // DOOR OPEN'
                : gateIsUnlocked(gate.id)
                    ? 'PRESS [E] TO OPEN SECURITY DOOR'
                    : 'SECURITY DOOR LOCKED // ' + ({
                        patient: 'RECONSTRUCT PATIENT RECORDS',
                        observation: 'RECONSTRUCT PATIENT RECORDS',
                        lab: 'IDENTIFY FALSIFIED RECORDING',
                        records: 'RESTORE MEMORY SEQUENCE',
                        exit: 'COMPLETE FINAL AUTHORIZATION'
                    }[gate.id]);
        }
        if (PATIENT_DOCUMENTS.some(record =>
            !state.patientRecordsFound.includes(record.id) &&
            isNearRecord(position, record)
        )) return 'PRESS [E] TO RECOVER PATIENT RECORD FRAGMENT';
        if (RECORDINGS.some(item =>
            !state.observationRecordingsFound.includes(item.id) &&
            Math.hypot(position.x - item.position[0], position.z - item.position[2]) < 2.1
        )) return 'PRESS [E] TO RECOVER OBSERVATION RECORDING';
        if (MEMORY_FRAGMENTS.some(item =>
            !state.memoryFragmentsFound.includes(item.id) &&
            Math.hypot(position.x - item.position[0], position.z - item.position[2]) < 2.1
        )) return 'PRESS [E] TO RECOVER MEMORY FRAGMENT';
        const nearbyConsole = CONSOLE_INTERACTIONS.find(item =>
            Math.hypot(position.x - item.position[0], position.z - item.position[1]) < 2.6
        );
        return nearbyConsole ? nearbyConsole.prompt(state) : '';
    }

    function collides(x, z, previousX, previousZ) {
        if (Math.abs(x) > 5.55 || z > 6.2 || z < -62.2) return true;
        for (const obstacle of STATIC_OBSTACLES) {
            if (Math.abs(x - obstacle.x) < obstacle.hx + PLAYER_COLLISION_RADIUS &&
                Math.abs(z - obstacle.z) < obstacle.hz + PLAYER_COLLISION_RADIUS) return true;
        }

        for (const door of doors.values()) {
            if (state.doorsOpen.includes(door.definition.id)) continue;
            const boundary = door.definition.z;
            if (Math.abs(z - boundary) < .48 && Math.abs(x) < 1.72 &&
                (previousZ <= boundary && z >= boundary || previousZ >= boundary && z <= boundary)) return true;
        }
        return false;
    }

    function distanceTo(position, x, z) {
        return Math.hypot(position.x - x, position.z - z);
    }

    function playRecording(id) {
        const recording = RECORDINGS.find(item => item.id === id);
        if (!recording || !state.observationRecordingsFound.includes(id)) {
            options.showAlert('RECORDING UNAVAILABLE // RECOVER THE SLOT FIRST');
            return;
        }
        ui.querySelector('#wing-recording-playback').textContent =
            recording.title + ' // ' + recording.time + '\n' + recording.transcript;
        playVoice(recording.transcript);
        options.playTone(id === AUTHENTIC_RECORDING_ID ? 690 : 430, .18);
    }

    function submitPatientRecords(event) {
        event.preventDefault();
        const feedback = ui.querySelector('#wing-records-feedback');
        if (!PATIENT_RECORD_IDS.every(id => state.patientRecordsFound.includes(id))) {
            feedback.textContent = 'INCOMPLETE // RECOVER ALL FOUR PATIENT RECORD FRAGMENTS FIRST';
            feedback.className = 'terminal-warning';
            return;
        }
        const answers = {};
        PATIENT_RECORD_IDS.forEach(id => {
            answers[id] = ui.querySelector(`#patient-record-${id}`).value;
            state.patientRecordDraft[id] = answers[id];
        });
        if (!PATIENT_RECORD_IDS.every(id => answers[id] === PATIENT_RECORD_ANSWERS[id])) {
            feedback.textContent = 'RECONSTRUCTION FAILED // COMPARE EACH INTAKE, IDENTITY, NEURAL AND TRANSFER REPORT';
            feedback.className = 'terminal-warning';
            state.patientRecordDraft = answers;
            options.onProgress(snapshot());
            return;
        }
        state.patientRecordAnswers = answers;
        state.patientRecordsComplete = true;
        feedback.textContent = 'RECORDS RECONSTRUCTED // SUBJECTS 401–404 ACCOUNTED FOR';
        feedback.className = 'terminal-success';
        options.playTone(760, .3);
        changed();
    }

    function submitRecording(event) {
        event.preventDefault();
        const feedback = ui.querySelector('#wing-observation-feedback');
        if (!OBSERVATION_RECORDING_IDS.every(id => state.observationRecordingsFound.includes(id))) {
            feedback.textContent = 'INCOMPLETE // RECOVER AND COMPARE ALL FOUR RECORDING SLOTS';
            feedback.className = 'terminal-warning';
            return;
        }
        const selection = ui.querySelector('#wing-recording-choice').value;
        state.recordingSelection = selection;
        if (selection !== AUTHENTIC_RECORDING_ID) {
            feedback.textContent = 'SECURITY LOCKDOWN // TIMESTAMP AND PATIENT RECORD CONTRADICTION DETECTED';
            feedback.className = 'terminal-warning';
            lockdownUntil = performance.now() + 3500;
            options.showAlert('SECURITY LOCKDOWN // MANUAL RECOVERY IN 3 SECONDS', 3500);
            options.playTone(105, .8);
            window.setTimeout(() => options.showAlert('SECURITY RECOVERY COMPLETE // OBSERVATION ROOM ACCESS RESTORED'), 3500);
            options.onProgress(snapshot());
            return;
        }
        state.authenticRecordingAnswer = selection;
        state.authenticRecordingIdentified = true;
        feedback.textContent = 'AUTHENTIC RECORDING VERIFIED // SLOT 03 WAS MANIPULATED';
        feedback.className = 'terminal-success';
        options.playTone(880, .28);
        changed();
    }

    function submitMemorySequence(event) {
        event.preventDefault();
        const feedback = ui.querySelector('#wing-memory-feedback');
        if (!MEMORY_FRAGMENT_IDS.every(id => state.memoryFragmentsFound.includes(id))) {
            feedback.textContent = 'INCOMPLETE // RECOVER ALL FOUR MEMORY FRAGMENTS FIRST';
            feedback.className = 'terminal-warning';
            return;
        }
        const sequence = [1, 2, 3, 4].map(index => ui.querySelector(`#memory-order-${index}`).value);
        state.memorySequence = sequence;
        if (!MEMORY_SEQUENCE.every((id, index) => sequence[index] === id)) {
            feedback.textContent = 'SYNCHRONIZATION FAILED // REQUEST → DENIAL → MANUAL ACCESS → TRANSFER';
            feedback.className = 'terminal-warning';
            options.onProgress(snapshot());
            return;
        }
        state.memorySequenceCompleted = true;
        feedback.textContent = 'MEMORY SYNCHRONIZED // SUBJECT 404 INITIATED THE TRANSFER MANUALLY.';
        feedback.className = 'terminal-success';
        ui.querySelector('#wing-memory-revelation').style.display = 'block';
        showEvent(
            'MEMORY RESTORED // SUBJECT 404 REQUESTED MEMORY DELETION. THE REQUEST WAS DENIED. SUBJECT 404 INITIATED THE TRANSFER MANUALLY.',
            'Subject four zero four requested memory deletion. The request was denied. Subject four zero four initiated the transfer manually.'
        );
        options.playTone(920, .4);
        changed();
    }

    function submitFinalAuthorization(event) {
        event.preventDefault();
        const feedback = ui.querySelector('#wing-authorization-feedback');
        const required = [
            ['records', state.patientRecordsComplete, '#auth-records'],
            ['recording', state.authenticRecordingIdentified, '#auth-recording'],
            ['memory', state.memorySequenceCompleted, '#auth-memory']
        ];
        const incomplete = required.find(([, solved, selector]) => !solved || !ui.querySelector(selector).checked);
        if (incomplete) {
            feedback.textContent = 'AUTHORIZATION INCOMPLETE // VERIFY EACH RECOVERED EVIDENCE STAGE';
            feedback.className = 'terminal-warning';
            return;
        }
        state.finalAuthorizationStages = FINAL_AUTHORIZATION_STAGES.slice();
        state.finalExitAuthorized = true;
        state.completed = true;
        state.doorsOpen = Array.from(new Set([...state.doorsOpen, 'exit']));
        feedback.textContent = 'FINAL AUTHORIZATION ACCEPTED // EXIT DOOR RELEASED';
        feedback.className = 'terminal-success';
        changed();
        playFinalSequence();
    }

    function playFinalSequence() {
        if (state.events.finalSequencePlayed) {
            openModal(ui.querySelector('#wing-final-interface'));
            return;
        }
        state.events.finalSequencePlayed = true;
        options.onProgress(snapshot());
        options.playTone(90, .7);
        options.showAlert('FOOTSTEPS DETECTED BEHIND YOU', 2400);
        silhouette.visible = true;
        silhouetteUntil = performance.now() + 1900;
        finalStoryTimer = window.setTimeout(() => {
            silhouette.visible = false;
            showEvent(
                'MEMORY RESTORATION COMPLETE // WELCOME BACK, SUBJECT 404. YOU DID NOT ESCAPE THE EXPERIMENT. YOU REQUESTED IT.',
                'Memory restoration complete. Welcome back, Subject four zero four. You did not escape the experiment. You requested it.'
            );
            window.setTimeout(() => {
                ui.querySelector('#wing-final-text').textContent =
                    'MEMORY RESTORATION COMPLETE.\n\nWELCOME BACK, SUBJECT 404.\n\nYOU DID NOT ESCAPE THE EXPERIMENT.\n\nYOU REQUESTED IT.\n\nCHAPTER 2 COMPLETE.\nPROCEED TO THE LABORATORY.';
                openModal(ui.querySelector('#wing-final-interface'));
            }, 1800);
        }, 1900);
    }

    function bind() {
        ui.querySelector('#wing-records-form').addEventListener('submit', submitPatientRecords);
        ui.querySelector('#wing-observation-form').addEventListener('submit', submitRecording);
        ui.querySelector('#wing-memory-form').addEventListener('submit', submitMemorySequence);
        ui.querySelector('#wing-authorization-form').addEventListener('submit', submitFinalAuthorization);
        ui.querySelectorAll('[data-wing-play]').forEach(button => {
            button.addEventListener('click', () => playRecording(button.dataset.wingPlay));
        });
        ui.querySelectorAll('.wing-modal [data-wing-close]').forEach(button => {
            button.addEventListener('click', () => closeModal(button.closest('.wing-modal')));
        });
        ui.querySelector('#wing-final-proceed').addEventListener('click', () => {
            closeModal(ui.querySelector('#wing-final-interface'));
            options.onExit();
        });
        ui.querySelectorAll('#patient-record-401, #patient-record-402, #patient-record-403, #patient-record-404').forEach(select => {
            select.value = state.patientRecordDraft[select.dataset.subject] || '';
            select.addEventListener('change', () => {
                state.patientRecordDraft[select.dataset.subject] = select.value;
                options.onProgress(snapshot());
            });
        });
        ui.querySelector('#wing-recording-choice').value = state.recordingSelection || '';
        ui.querySelector('#wing-recording-choice').addEventListener('change', event => {
            state.recordingSelection = event.target.value;
            options.onProgress(snapshot());
        });
        [1, 2, 3, 4].forEach(index => {
            const select = ui.querySelector(`#memory-order-${index}`);
            select.value = state.memorySequence[index - 1] || '';
            select.addEventListener('change', () => {
                state.memorySequence[index - 1] = select.value;
                options.onProgress(snapshot());
            });
        });
        ui.querySelectorAll('#auth-records, #auth-recording, #auth-memory').forEach(input => {
            input.checked = state.finalAuthorizationStages.includes(input.value);
            input.addEventListener('change', () => {
                state.finalAuthorizationStages = Array.from(ui.querySelectorAll('#auth-records, #auth-recording, #auth-memory'))
                    .filter(item => item.checked)
                    .map(item => item.value);
                options.onProgress(snapshot());
            });
        });
        if (state.patientRecordsComplete) {
            ui.querySelector('#wing-records-feedback').textContent = 'RECORDS RECONSTRUCTED // SUBJECTS 401–404 ACCOUNTED FOR';
            ui.querySelector('#wing-records-feedback').className = 'terminal-success';
        }
        if (state.authenticRecordingIdentified) {
            ui.querySelector('#wing-observation-feedback').textContent = 'AUTHENTIC RECORDING VERIFIED // SLOT 03 WAS MANIPULATED';
            ui.querySelector('#wing-observation-feedback').className = 'terminal-success';
        }
        if (state.memorySequenceCompleted) {
            ui.querySelector('#wing-memory-feedback').textContent = 'MEMORY SYNCHRONIZED // SUBJECT 404 INITIATED THE TRANSFER MANUALLY.';
            ui.querySelector('#wing-memory-feedback').className = 'terminal-success';
            ui.querySelector('#wing-memory-revelation').style.display = 'block';
        }
        if (state.completed) {
            ui.querySelector('#wing-authorization-feedback').textContent = 'FINAL AUTHORIZATION ACCEPTED // EXIT DOOR RELEASED';
            ui.querySelector('#wing-authorization-feedback').className = 'terminal-success';
            if (state.events.finalSequencePlayed) {
                ui.querySelector('#wing-final-text').textContent =
                    'MEMORY RESTORATION COMPLETE.\n\nWELCOME BACK, SUBJECT 404.\n\nYOU DID NOT ESCAPE THE EXPERIMENT.\n\nYOU REQUESTED IT.\n\nCHAPTER 2 COMPLETE.\nPROCEED TO THE LABORATORY.';
            }
        }
    }

    function update(delta, playerPosition) {
        const now = performance.now();
        const blackout = now < blackoutUntil;
        lights.forEach(({ light, baseIntensity, phase }) => {
            const flicker = .93 + Math.sin(now * .003 + phase) * .07;
            light.intensity = blackout ? .05 : baseIntensity * flicker;
        });
        if (now > silhouetteUntil) silhouette.visible = false;
        if (lockdownUntil && now > lockdownUntil) lockdownUntil = 0;
        if (!state.entered || !playerPosition) return;
        if (!state.events.emptyRoomSoundPlayed && distanceTo(playerPosition, 0, -14) < 3.3) {
            state.events.emptyRoomSoundPlayed = true;
            options.playTone(76, .9);
            options.showAlert('PATIENT ROOM // MOVEMENT DETECTED BEHIND THE DOOR', 3800);
            playVoice('Is someone there?');
            changed();
        }
        if (!state.events.silhouettePlayed && distanceTo(playerPosition, 0, -22) < 3.2) {
            state.events.silhouettePlayed = true;
            silhouette.visible = true;
            silhouetteUntil = now + 2400;
            options.showAlert('OBSERVATION GLASS // UNREGISTERED MOVEMENT', 3200);
            options.playTone(210, .35);
            window.setTimeout(() => { silhouette.visible = false; }, 2450);
            changed();
        }
        if (!state.events.terminalWakePlayed && distanceTo(playerPosition, 0, -37) < 3.5) {
            state.events.terminalWakePlayed = true;
            options.showAlert('LAB TERMINAL ACTIVATED // MEMORY BUFFER FOUND', 4000);
            options.playTone(690, .2);
            changed();
        }
    }

    bind();
    changed();

    return {
        enter,
        interact,
        prompt,
        update,
        collides,
        snapshot,
        get isLockedDown() { return performance.now() < lockdownUntil; },
        get exitPosition() { return new THREE.Vector3(0, 1.7, 4.4); },
        dispose() {
            if (finalStoryTimer) window.clearTimeout(finalStoryTimer);
            window.speechSynthesis?.cancel();
        }
    };
}
