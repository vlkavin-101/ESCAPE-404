export const OPENING_DURATION = 180;

export const NARRATION_SEGMENTS = [
    { sourceStart: 0, sourceEnd: 14.84, timelineStart: 0 },
    { sourceStart: 29.9, sourceEnd: 48.95, timelineStart: 24.84 },
    { sourceStart: 59.95, sourceEnd: 72.25, timelineStart: 50.89 },
    { sourceStart: 94.95, sourceEnd: 106.68, timelineStart: 77.19 },
    { sourceStart: 124.45, sourceEnd: 133.7, timelineStart: 100.92 },
    { sourceStart: 154.4, sourceEnd: 161.33, timelineStart: 124.17 },
    { sourceStart: 179.9, sourceEnd: 194.25, timelineStart: 144.1 },
    { sourceStart: 209.9, sourceEnd: 216.62, timelineStart: 168.45 }
];

export const OPENING_ASSETS = {
    narration: '/static/audio/cinematic/opening-narration.ogg',
    audio: {
        ventilation: '/static/audio/cinematic/ventilation-loop.ogg',
        computerRoom: '/static/audio/cinematic/computer-room.ogg',
        laboratory: '/static/audio/cinematic/laboratory-machinery.ogg',
        radio: '/static/audio/cinematic/radio-chatter.ogg',
        alarm: '/static/audio/cinematic/emergency-alarm.ogg',
        electricalFailure: '/static/audio/cinematic/electrical-failure.ogg',
        blastDoor: '/static/audio/cinematic/blast-door.ogg',
        terminalBoot: '/static/audio/cinematic/terminal-boot.ogg',
        terminalKeys: '/static/audio/cinematic/terminal-keys.ogg',
        impact: '/static/audio/cinematic/metal-impact.ogg'
    },
    models: {
        scientist: '/static/models/cinematic/scientist/Standing%20Idle.glb',
        security: '/static/models/cinematic/security-officer/Standing%20Idle.glb',
        subject: '/static/models/cinematic/experiment-subject/Standing%20Idle.glb'
    },
    scientistAnimations: {
        ConsoleWork: '/static/models/cinematic/scientist/Typing.glb',
        Run: '/static/models/cinematic/scientist/Running.glb'
    },
    securityAnimations: {
        Patrol: '/static/models/cinematic/security-officer/Walking.glb',
        Run: '/static/models/cinematic/security-officer/Running.glb'
    },
    subjectAnimations: {
        Restrained: '/static/models/cinematic/experiment-subject/Restrained.glb'
    }
};

export const CAMERA_KEYS = [
    { time: 0, position: [0, 1.7, 8], target: [0, 2, -1], fov: 72 },
    { time: 10, position: [0, 1.7, 2], target: [3.4, 1.45, -9.6], fov: 64 },
    { time: 20, position: [0, 1.7, -4], target: [4.2, 1.5, -11.2], fov: 62 },
    { time: 26, position: [-0.5, 1.7, -8], target: [-3, 1.8, -13], fov: 70 },
    { time: 36, position: [-0.8, 1.7, -14], target: [-4.5, 1.8, -18], fov: 69 },
    { time: 50, position: [-1.4, 1.7, -19.5], target: [-9, 1.8, -26.2], fov: 66 },
    { time: 63, position: [-1.4, 1.7, -21], target: [-9.4, 1.5, -27.5], fov: 65 },
    { time: 76, position: [-0.8, 1.7, -22.3], target: [-9.6, 1.4, -29], fov: 64 },
    { time: 88, position: [-0.8, 1.7, -22], target: [-8.5, 1.5, -29.5], fov: 65 },
    { time: 96, position: [0, 1.7, -23], target: [0, 2.2, -37], fov: 71 },
    { time: 104, position: [0, 1.7, -28], target: [2, 1.7, -38], fov: 72 },
    { time: 112, position: [0.6, 1.6, -34], target: [3, 1.4, -45], fov: 75 },
    { time: 120, position: [0, 1.15, -41], target: [3.5, 1.7, -49], fov: 74 },
    { time: 128, position: [0, 0.75, -46], target: [4.5, 1.4, -56], fov: 74 },
    { time: 136, position: [0, 0.53, -48], target: [4.5, 1.2, -57], fov: 73 },
    { time: 144, position: [0, 0.7, -45], target: [1, 1.6, -40], fov: 73 },
    { time: 152, position: [0.8, 1.2, -39], target: [-1, 1.8, -30], fov: 70 },
    { time: 160, position: [-0.5, 1.5, -29], target: [-8, 1.5, -27], fov: 68 },
    { time: 166, position: [-0.8, 1.7, -24], target: [-8, 1.5, -27.5], fov: 66 },
    { time: 170, position: [0, 1.6, -26], target: [0, 2.2, -35], fov: 71 },
    { time: 174, position: [0, 1.2, -36], target: [4.5, 1.4, -57], fov: 74 },
    { time: 177, position: [0, 1.2, -43], target: [3.5, 1.4, -56], fov: 74 },
    { time: 179, position: [0, 1.5, -49], target: [3.9, 1.45, -57], fov: 70 },
    { time: OPENING_DURATION, position: [0, 1.7, -51], target: [3.9, 1.45, -57], fov: 70 }
];

export const SUBTITLE_CUES = [
    { start: 0, end: 1.34, text: 'Seventeen years ago,' },
    { start: 1.66, end: 6.24, text: 'Beneath the surface, a facility existed that the world was never meant to know about.' },
    { start: 6.84, end: 9.96, text: 'Behind reinforced walls and classified security systems,' },
    { start: 10.32, end: 14.66, text: 'A military research program was attempting something humanity had never achieved.' },
    { start: 24.94, end: 29.96, text: 'The Mnemosyne project was designed to record, preserve and transfer human memories.' },
    { start: 30.72, end: 35.88, text: 'Every experience. Every thought. Every fragment that makes a person who they are.' },
    { start: 36.4, end: 40.1, text: 'To its creators, death was no longer necessarily the end.' },
    { start: 41.1, end: 43.6, text: 'But every experiment has a price.' },
    { start: 50.94, end: 53.02, text: 'Then came the final experiment.' },
    { start: 53.62, end: 58.32, text: 'A transfer that was supposed to prove the system could preserve an entire human consciousness.' },
    { start: 59.02, end: 60.16, text: 'The chamber was sealed.' },
    { start: 60.72, end: 61.76, text: 'The transfer began.' },
    { start: 62.38, end: 63.06, text: 'And then...' },
    { start: 77.52, end: 79.26, text: 'Something went wrong.' },
    { start: 79.94, end: 81.14, text: 'The facility was sealed.' },
    { start: 81.78, end: 82.78, text: 'Records disappeared.' },
    { start: 83.3, end: 84.42, text: 'Personnel vanished.' },
    { start: 84.98, end: 88.62, text: 'The experiment was buried beneath 17 years of silence.' },
    { start: 101.03, end: 103.27, text: '17 years passed.' },
    { start: 103.79, end: 105.45, text: 'The world moved on.' },
    { start: 105.91, end: 109.02, text: 'But beneath the earth, something remained.' },
    { start: 109.43, end: 110.05, text: 'Waiting.' },
    { start: 124.29, end: 126.15, text: 'And now,' },
    { start: 127.13, end: 128.65, text: 'Someone has awakened.' },
    { start: 129.79, end: 130.65, text: 'Subject 404.' },
    { start: 144.2, end: 145.58, text: 'Your memories are restricted.' },
    { start: 146.12, end: 147.78, text: 'The facility is still sealed.' },
    { start: 148.14, end: 152.36, text: 'And somewhere inside these walls lies the truth behind the Mnemosyne incident.' },
    { start: 153.08, end: 154, text: 'Find the records.' },
    { start: 154.56, end: 155.68, text: 'Discover what happened.' },
    { start: 156.08, end: 158.26, text: 'And uncover why you were brought back.' },
    { start: 168.55, end: 170.57, text: 'One more thing, Subject 404.' },
    { start: 171.53, end: 174.91, text: 'Not everything in this facility is as abandoned as it seems.' }
];

export const EVENT_CUES = [
    { time: 0, type: 'sound', value: 'ventilation', loop: true },
    { time: 20, type: 'sound', value: 'impact', position: [5, 1.5, -8] },
    { time: 24.84, type: 'sound', value: 'laboratory', loop: true },
    { time: 30.94, type: 'sound', value: 'radio', position: [-8, 1.8, -22] },
    { time: 52.94, type: 'sound', value: 'computerRoom', loop: true },
    { time: 66.74, type: 'event', value: 'sync-91' },
    { time: 70.44, type: 'event', value: 'sync-97' },
    { time: 77.24, type: 'sound', value: 'electricalFailure', position: [-9, 2, -30] },
    { time: 83.24, type: 'sound', value: 'alarm', loop: true },
    { time: 95.21, type: 'sound', value: 'blastDoor', position: [0, 1.8, -38] },
    { time: 101.47, type: 'sound', value: 'ventilation', loop: true },
    { time: 127.77, type: 'sound', value: 'terminalBoot', position: [4, 1.4, -57] },
    { time: 139.28, type: 'event', value: 'terminal-subject' },
    { time: 144.2, type: 'event', value: 'terminal-objective' },
    { time: 148.2, type: 'sound', value: 'terminalKeys', position: [4, 1.4, -57] },
    { time: 173.55, type: 'event', value: 'terminal-warning' },
    { time: 176.7, type: 'sound', value: 'impact', position: [4, 1.5, -57] },
    { time: OPENING_DURATION, type: 'phase', value: 'handoff' }
];
