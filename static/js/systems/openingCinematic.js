import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { bunkerMaterials, dressBunkerCorridor } from './bunkerEnvironment.js?v=20261231-bunker1';
import {
    CAMERA_KEYS,
    EVENT_CUES,
    NARRATION_SEGMENTS,
    OPENING_ASSETS,
    OPENING_DURATION,
    SUBTITLE_CUES
} from './openingCinematicTimeline.js?v=20270103-opening-retime';

const REQUIRED_ACTOR_CLIPS = {
    scientist: ['Idle', 'ConsoleWork', 'Run'],
    security: ['Idle', 'Patrol', 'Run'],
    subject: ['Restrained']
};
const AMBIENT_LOOP_NAMES = new Set(['ventilation', 'computerRoom', 'laboratory']);

const GRADE_SHADER = {
    uniforms: {
        tDiffuse: { value: null },
        time: { value: 0 },
        strength: { value: 0.24 }
    },
    vertexShader: [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
    ].join('\n'),
    fragmentShader: [
        'uniform sampler2D tDiffuse;',
        'uniform float time;',
        'uniform float strength;',
        'varying vec2 vUv;',
        'void main() {',
        '  vec4 source = texture2D(tDiffuse, vUv);',
        '  vec3 color = source.rgb;',
        '  float luminance = dot(color, vec3(0.299, 0.587, 0.114));',
        '  color = mix(color, vec3(luminance * 0.82, luminance * 0.94, luminance), strength * 0.18);',
        '  vec2 centered = vUv * 2.0 - 1.0;',
        '  float vignette = 1.0 - smoothstep(0.35, 1.55, dot(centered, centered)) * strength * 0.32;',
        '  float grain = fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;',
        '  color = color * vignette + grain * 0.008 * strength;',
        '  gl_FragColor = vec4(color, source.a);',
        '}'
    ].join('\n')
};

function boxGeometry(width, height, depth, cache, owned) {
    const key = [width, height, depth].join(':');
    if (!cache.has(key)) {
        const geometry = new THREE.BoxGeometry(width, height, depth);
        cache.set(key, geometry);
        owned.add(geometry);
    }
    return cache.get(key);
}

function addBox(parent, size, position, material, cache, owned, rotationY = 0) {
    const mesh = new THREE.Mesh(
        boxGeometry(size[0], size[1], size[2], cache, owned),
        material
    );
    mesh.position.set(position[0], position[1], position[2]);
    mesh.rotation.y = rotationY;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

function disposeGLTF(gltf) {
    if (!gltf || !gltf.scene) return;
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    gltf.scene.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        const list = Array.isArray(object.material)
            ? object.material
            : object.material ? [object.material] : [];
        list.forEach(material => {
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

function smoothstep(value) {
    const clamped = THREE.MathUtils.clamp(value, 0, 1);
    return clamped * clamped * (3 - 2 * clamped);
}

function loadGLTF(url) {
    return new GLTFLoader().loadAsync(url).catch(error => {
        throw new Error('Unable to load model ' + url + ': ' + error.message);
    });
}

function getMixamoClip(gltf, sourceUrl, targetScene, rigName = 'scientist') {
    if (gltf.animations.length !== 1 || gltf.animations[0].name !== 'mixamo.com') {
        throw new Error(sourceUrl + ' must contain exactly one animation named mixamo.com.');
    }

    const sourceClip = gltf.animations[0];
    const unresolvedTargets = new Set();
    sourceClip.tracks.forEach(track => {
        const { nodeName } = THREE.PropertyBinding.parseTrackName(track.name);
        const sourceTarget = THREE.PropertyBinding.findNode(gltf.scene, nodeName);
        const baseTarget = THREE.PropertyBinding.findNode(targetScene, nodeName);
        if (!sourceTarget || !baseTarget ||
            (sourceTarget.isBone && !baseTarget.isBone)) {
            unresolvedTargets.add(nodeName || track.name);
        }
    });

    if (unresolvedTargets.size) {
        throw new Error(
            sourceUrl + ' contains animation tracks that do not bind to the base ' + rigName + ' rig: ' +
            [...unresolvedTargets].slice(0, 8).join(', ')
        );
    }

    return sourceClip.clone();
}

export async function loadScientistModel(baseUrl, animationUrls, onAssetLoaded = null) {
    const base = await loadGLTF(baseUrl);
    try {
        if (onAssetLoaded) onAssetLoaded();
        let hasSkinnedMesh = false;
        base.scene.traverse(object => {
            if (object.isSkinnedMesh && object.skeleton && object.skeleton.bones.length) {
                hasSkinnedMesh = true;
            }
        });
        if (!hasSkinnedMesh) {
            throw new Error(baseUrl + ' must contain a skinned character mesh.');
        }

        const idle = getMixamoClip(base, baseUrl, base.scene);
        idle.name = 'Idle';
        const animations = [idle];

        for (const [clipName, sourceUrl] of Object.entries(animationUrls)) {
            const source = await loadGLTF(sourceUrl);
            try {
                if (onAssetLoaded) onAssetLoaded();
                const clip = getMixamoClip(source, sourceUrl, base.scene);
                clip.name = clipName;
                animations.push(clip);
            } finally {
                disposeGLTF(source);
            }
        }

        base.animations = animations;
        return base;
    } catch (error) {
        disposeGLTF(base);
        throw error;
    }
}

export async function loadSecurityOfficerModel(baseUrl, animationUrls, onAssetLoaded = null) {
    const base = await loadGLTF(baseUrl);
    try {
        if (onAssetLoaded) onAssetLoaded();
        let hasSkinnedMesh = false;
        base.scene.traverse(object => {
            if (object.isSkinnedMesh && object.skeleton && object.skeleton.bones.length) {
                hasSkinnedMesh = true;
            }
        });
        if (!hasSkinnedMesh) {
            throw new Error(baseUrl + ' must contain a skinned character mesh.');
        }

        const idle = getMixamoClip(base, baseUrl, base.scene, 'security officer');
        idle.name = 'Idle';
        const animations = [idle];

        for (const [clipName, sourceUrl] of Object.entries(animationUrls)) {
            const source = await loadGLTF(sourceUrl);
            try {
                if (onAssetLoaded) onAssetLoaded();
                const clip = getMixamoClip(source, sourceUrl, base.scene, 'security officer');
                clip.name = clipName;
                animations.push(clip);
            } finally {
                disposeGLTF(source);
            }
        }

        base.animations = animations;
        return base;
    } catch (error) {
        disposeGLTF(base);
        throw error;
    }
}

export async function loadExperimentSubjectModel(baseUrl, animationUrls, onAssetLoaded = null) {
    const base = await loadGLTF(baseUrl);
    try {
        if (onAssetLoaded) onAssetLoaded();
        let hasSkinnedMesh = false;
        base.scene.traverse(object => {
            if (object.isSkinnedMesh && object.skeleton && object.skeleton.bones.length) {
                hasSkinnedMesh = true;
            }
        });
        if (!hasSkinnedMesh) {
            throw new Error(baseUrl + ' must contain a skinned character mesh.');
        }

        const animations = [];
        for (const [clipName, sourceUrl] of Object.entries(animationUrls)) {
            const source = await loadGLTF(sourceUrl);
            try {
                if (onAssetLoaded) onAssetLoaded();
                const clip = getMixamoClip(source, sourceUrl, base.scene, 'experiment subject');
                clip.name = clipName;
                animations.push(clip);
            } finally {
                disposeGLTF(source);
            }
        }

        base.animations = animations;
        return base;
    } catch (error) {
        disposeGLTF(base);
        throw error;
    }
}

async function loadAudioBuffer(context, url) {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) {
        throw new Error('Unable to load audio ' + url + ' (HTTP ' + response.status + ')');
    }
    const bytes = await response.arrayBuffer();
    try {
        return await context.decodeAudioData(bytes);
    } catch (error) {
        throw new Error('Unable to decode audio ' + url + ': ' + error.message);
    }
}

function makeSeamlessLoopBuffer(context, buffer) {
    const fadeSamples = Math.round(buffer.sampleRate * 0.08);
    if (buffer.length <= fadeSamples * 2) {
        throw new Error('Ambient loop is too short to prepare a seamless loop.');
    }

    const loopBuffer = context.createBuffer(
        buffer.numberOfChannels,
        buffer.length - fadeSamples,
        buffer.sampleRate
    );
    const tailStart = buffer.length - fadeSamples;

    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
        const source = buffer.getChannelData(channel);
        const output = loopBuffer.getChannelData(channel);
        output.set(source.subarray(fadeSamples, tailStart), 0);

        for (let index = 0; index < fadeSamples; index += 1) {
            const amount = index / (fadeSamples - 1);
            const tail = source[tailStart + index];
            const head = source[index];
            output[buffer.length - fadeSamples * 2 + index] =
                tail * (1 - amount) + head * amount;
        }
    }

    return loopBuffer;
}

function createTextTexture(lines, options, ownedTextures) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 512;
    const context = canvas.getContext('2d');
    context.fillStyle = options.background || '#071017';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = options.accent || '#bd303b';
    context.lineWidth = 12;
    context.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const list = Array.isArray(lines) ? lines : [lines];
    list.forEach((line, index) => {
        const isHeading = index === 0;
        context.fillStyle = isHeading ? '#e5edf2' : '#9eb6c5';
        context.font = (isHeading ? 'bold 34px' : '24px') + ' monospace';
        context.fillText(line, canvas.width / 2, 100 + index * 62, canvas.width - 72);
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    ownedTextures.add(texture);
    return { canvas, context, texture };
}

function setMonitorText(monitor, lines, options, ownedTextures) {
    const { canvas, context, texture } = monitor;
    context.fillStyle = options.background || '#071017';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = options.accent || '#bd303b';
    context.lineWidth = 12;
    context.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
    const list = Array.isArray(lines) ? lines : [lines];
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    list.forEach((line, index) => {
        const isHeading = index === 0;
        context.fillStyle = isHeading ? '#e5edf2' : '#9eb6c5';
        context.font = (isHeading ? 'bold 34px' : '24px') + ' monospace';
        context.fillText(line, canvas.width / 2, 100 + index * 62, canvas.width - 72);
    });
    texture.needsUpdate = true;
    ownedTextures.add(texture);
}

export class OpeningCinematic {
    constructor({
        scene,
        camera,
        renderer,
        chapterGroup,
        getAudioContext,
        getFacilityGain,
        onEnterGameplay
    }) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
        this.chapterGroup = chapterGroup;
        this.getAudioContext = getAudioContext;
        this.getFacilityGain = getFacilityGain;
        this.onEnterGameplay = onEnterGameplay;
        this.ui = document.getElementById('opening-cinematic-ui');
        this.status = document.getElementById('opening-cinematic-status');
        this.loadingScreen = document.getElementById('opening-cinematic-loading');
        this.loadingProgress = document.getElementById('opening-loading-progress');
        this.loadingProgressFill = document.getElementById('opening-loading-progress-fill');
        this.loadingPercentage = document.getElementById('opening-loading-percentage');
        this.loadingAssetCount = document.getElementById('opening-loading-asset-count');
        this.loadingStatus = document.getElementById('opening-loading-status');
        this.subtitle = document.getElementById('opening-subtitle');
        this.skipButton = document.getElementById('opening-skip');
        this.retryButton = document.getElementById('opening-retry');
        this.continueButton = document.getElementById('opening-continue');
        this.wakeButton = document.getElementById('opening-wake');
        this.fade = document.getElementById('opening-fade');
        this.developerIntro = document.getElementById('developer-intro');
        this.startScreen = document.getElementById('start-screen');

        const requiredElements = [
            this.ui, this.status, this.loadingScreen, this.loadingProgress,
            this.loadingProgressFill, this.loadingPercentage, this.loadingAssetCount,
            this.loadingStatus, this.subtitle, this.skipButton,
            this.retryButton, this.continueButton, this.wakeButton, this.fade
        ];
        if (requiredElements.some(element => !element)) {
            throw new Error('Opening cinematic UI is incomplete in game.html.');
        }

        this.state = 'idle';
        this.requestId = 0;
        this.completedAssetTasks = 0;
        this.totalAssetTasks = 0;
        this.pendingAssetTasks = { audio: 0, model: 0 };
        this.loadingFadeResolve = null;
        this.elapsed = 0;
        this.nextEvent = 0;
        this.currentSubtitle = -1;
        this.context = null;
        this.narrationOffset = 0;
        this.narrationStartedAt = null;
        this.narrationGain = null;
        this.effectsGain = null;
        this.ambientGain = null;
        this.loopSource = null;
        this.loopName = '';
        this.activeSources = new Set();
        this.actorMixers = [];
        this.actorAssets = [];
        this.pauseReasons = new Set();
        this.stage = null;
        this.composer = null;
        this.gradePass = null;
        this.outputPass = null;
        this.phase = 'active';
        this.screenMonitors = new Map();
        this.ownedGeometries = new Set();
        this.ownedMaterials = new Set();
        this.ownedTextures = new Set();
        this.geometryCache = new Map();
        this.dust = null;
        this.sparks = null;
        this.sparksMaterial = null;
        this.sparksGeometry = null;
        this.blastDoor = null;
        this.emergencyLights = [];
        this.redEmergencyLight = null;
        this.savedSceneFog = null;
        this.savedBackground = null;
        this.savedChapterVisibility = true;
        this.boundVisibility = () => this.handleVisibilityChange();
        this.boundKeydown = event => this.handleKeydown(event);

        this.skipButton.addEventListener('click', () => this.skip());
        this.retryButton.addEventListener('click', () => this.start());
        this.continueButton.addEventListener('click', () => this.skip());
        this.wakeButton.addEventListener('click', () => this.wake());
        document.addEventListener('keydown', this.boundKeydown);
        document.addEventListener('visibilitychange', this.boundVisibility);
    }

    get blocksGameplayInput() {
        return !['idle', 'complete'].includes(this.state);
    }

    get isPlaying() {
        return ['playing', 'paused', 'transitioning', 'ready'].includes(this.state);
    }

    setLoadingProgress(status, isReady = false) {
        const progress = isReady
            ? 100
            : this.totalAssetTasks
                ? Math.min(95, Math.floor(95 * this.completedAssetTasks / this.totalAssetTasks))
                : 0;
        this.loadingProgressFill.style.width = progress + '%';
        this.loadingProgress.setAttribute('aria-valuenow', String(progress));
        this.loadingProgress.setAttribute('aria-valuetext', progress + ' percent');
        this.loadingPercentage.textContent = progress + '%';
        this.loadingAssetCount.textContent =
            this.completedAssetTasks + ' / ' + this.totalAssetTasks + ' ASSETS';
        this.loadingStatus.textContent = status;
    }

    recordAssetLoaded(requestId, type) {
        if (requestId !== this.requestId || this.state !== 'loading') return;
        this.completedAssetTasks += 1;
        this.pendingAssetTasks[type] = Math.max(0, this.pendingAssetTasks[type] - 1);
        const status = this.pendingAssetTasks.audio > 0
            ? 'LOADING AUDIO RECORDS'
            : this.pendingAssetTasks.model > 0
                ? 'RETRIEVING CHARACTER DATA'
                : 'PREPARING FACILITY ENVIRONMENT';
        this.setLoadingProgress(status);
    }

    showLoadingScreen() {
        this.loadingScreen.hidden = false;
        this.loadingScreen.classList.remove('is-fading');
        this.completedAssetTasks = 0;
        this.totalAssetTasks = 0;
        this.pendingAssetTasks = { audio: 0, model: 0 };
        this.setLoadingProgress('INITIALIZING CLASSIFIED ARCHIVE');
    }

    hideLoadingScreen() {
        if (this.loadingFadeResolve) {
            this.loadingFadeResolve();
            return;
        }
        this.loadingScreen.hidden = true;
        this.loadingScreen.classList.remove('is-fading');
    }

    async fadeOutLoadingScreen() {
        if (this.loadingScreen.hidden) return;
        await new Promise(resolve => {
            let timeoutId;
            const finish = () => {
                if (this.loadingFadeResolve !== finish) return;
                window.clearTimeout(timeoutId);
                this.loadingScreen.removeEventListener('transitionend', onTransitionEnd);
                this.loadingScreen.hidden = true;
                this.loadingScreen.classList.remove('is-fading');
                this.loadingFadeResolve = null;
                resolve();
            };
            const onTransitionEnd = event => {
                if (event.target === this.loadingScreen && event.propertyName === 'opacity') finish();
            };
            this.loadingFadeResolve = finish;
            this.loadingScreen.addEventListener('transitionend', onTransitionEnd);
            requestAnimationFrame(() => {
                if (this.loadingFadeResolve === finish) {
                    this.loadingScreen.classList.add('is-fading');
                }
            });
            timeoutId = window.setTimeout(finish, 450);
        });
    }

    async start() {
        if (!['idle', 'error'].includes(this.state)) return;
        const requestId = ++this.requestId;
        this.state = 'loading';
        this.elapsed = 0;
        this.nextEvent = 0;
        this.currentSubtitle = -1;
        this.ui.hidden = false;
        this.showLoadingScreen();
        this.setControlVisibility({ retry: false, continue: false, wake: false, skip: true });
        this.status.textContent = 'INITIALIZING CLASSIFIED ARCHIVE';
        this.subtitle.textContent = '';
        this.startScreen.style.display = 'none';
        if (this.developerIntro) this.developerIntro.style.display = 'none';

        const audio = this.getAudioContext();
        if (!audio || !audio.context) {
            this.showAssetError(['Web Audio API is unavailable in this browser.']);
            return;
        }
        this.context = audio.context;
        if (audio.gain && this.context.state === 'running') {
            audio.gain.gain.setTargetAtTime(0, this.context.currentTime, 0.15);
        }
        try {
            await this.context.resume();
        } catch (error) {
            if (requestId !== this.requestId) return;
            this.showAssetError(['Audio could not be activated: ' + error.message]);
            return;
        }
        if (requestId !== this.requestId) return;

        const audioEntries = [
            ['narration', OPENING_ASSETS.narration],
            ...Object.entries(OPENING_ASSETS.audio)
        ];
        const modelEntries = Object.entries(OPENING_ASSETS.models);
        const modelAssetCount =
            modelEntries.length +
            Object.keys(OPENING_ASSETS.scientistAnimations).length +
            Object.keys(OPENING_ASSETS.securityAnimations).length +
            Object.keys(OPENING_ASSETS.subjectAnimations).length;
        this.totalAssetTasks = audioEntries.length + modelAssetCount;
        this.pendingAssetTasks = { audio: audioEntries.length, model: modelAssetCount };
        this.setLoadingProgress('LOADING AUDIO RECORDS');
        const onModelAssetLoaded = () => this.recordAssetLoaded(requestId, 'model');
        const tasks = [
            ...audioEntries.map(([name, url]) => [
                'audio:' + name,
                loadAudioBuffer(this.context, url).then(buffer => {
                    this.recordAssetLoaded(requestId, 'audio');
                    return buffer;
                })
            ]),
            ...modelEntries.map(([name, url]) => [
                'model:' + name,
                name === 'scientist'
                    ? loadScientistModel(url, OPENING_ASSETS.scientistAnimations, onModelAssetLoaded)
                    : name === 'security'
                        ? loadSecurityOfficerModel(url, OPENING_ASSETS.securityAnimations, onModelAssetLoaded)
                        : name === 'subject'
                            ? loadExperimentSubjectModel(url, OPENING_ASSETS.subjectAnimations, onModelAssetLoaded)
                            : loadGLTF(url).then(gltf => {
                                onModelAssetLoaded();
                                return gltf;
                            })
            ])
        ];
        const results = await Promise.allSettled(tasks.map(([, promise]) => promise));
        if (requestId !== this.requestId) {
            this.disposeLoadResults(tasks, results);
            return;
        }

        const loaded = new Map();
        const failures = [];
        results.forEach((result, index) => {
            const [name] = tasks[index];
            if (result.status === 'fulfilled') {
                loaded.set(name, result.value);
            } else {
                failures.push(result.reason && result.reason.message
                    ? result.reason.message
                    : String(result.reason));
            }
        });
        const narration = loaded.get('audio:narration');
        if (narration && (narration.duration < 238 || narration.duration > 242)) {
            failures.push(
                'Narration must be 240 seconds ±2 seconds to match the timed camera and captions; found ' +
                narration.duration.toFixed(1) + ' seconds.'
            );
        }
        Object.entries(REQUIRED_ACTOR_CLIPS).forEach(([name, clips]) => {
            const gltf = loaded.get('model:' + name);
            if (!gltf) return;
            const available = new Set(gltf.animations.map(clip => clip.name));
            const missing = clips.filter(clip => !available.has(clip));
            if (missing.length) {
                failures.push(
                    OPENING_ASSETS.models[name] + ' is missing required clips: ' +
                    missing.join(', ') + '.'
                );
            }
        });

        if (failures.length) {
            this.disposeLoadedAssets(loaded);
            this.showAssetError(failures);
            return;
        }

        this.buffers = new Map(
            [...loaded.entries()]
                .filter(([name]) => name.startsWith('audio:'))
                .map(([name, buffer]) => {
                    const audioName = name.slice(6);
                    return [
                        audioName,
                        AMBIENT_LOOP_NAMES.has(audioName)
                            ? makeSeamlessLoopBuffer(this.context, buffer)
                            : buffer
                    ];
                })
        );
        this.actorAssets = [
            loaded.get('model:scientist'),
            loaded.get('model:security'),
            loaded.get('model:subject')
        ];
        try {
            this.setLoadingProgress('PREPARING FACILITY ENVIRONMENT');
            await new Promise(resolve => requestAnimationFrame(resolve));
            if (requestId !== this.requestId) return;
            this.buildStage();
            this.installActors();
            this.installPostProcessing();
            this.savedSceneFog = this.scene.fog;
            this.savedBackground = this.scene.background;
            this.savedChapterVisibility = this.chapterGroup.visible;
            this.chapterGroup.visible = false;
            this.scene.fog = new THREE.Fog(0x151b20, 40, 120);
            this.scene.background = new THREE.Color(0x080b0f);
            this.stage.visible = true;
            this.scene.add(this.stage);
            this.setLoadingProgress('SYNCHRONIZING CINEMATIC TIMELINE');
            await new Promise(resolve => requestAnimationFrame(resolve));
            if (requestId !== this.requestId) return;
            this.setLoadingProgress('RECORD READY', true);
            await this.fadeOutLoadingScreen();
            if (requestId !== this.requestId) return;
            this.phase = 'active';
            this.state = 'playing';
            this.elapsed = 0;
            this.nextEvent = 0;
            this.status.textContent = 'CLASSIFIED RECORD // 17 YEARS BEFORE SUBJECT 404 AWAKENED';
            this.setControlVisibility({ retry: false, continue: false, wake: false, skip: true });
            this.startNarration(0);
            this.setFacilityGain(0);
            this.applyPauseState();
        } catch (error) {
            this.cleanupScene();
            this.showAssetError(['Cinematic scene setup failed: ' + error.message]);
        }
    }

    disposeLoadResults(tasks, results) {
        results.forEach((result, index) => {
            if (result.status !== 'fulfilled') return;
            const [name] = tasks[index];
            if (name.startsWith('model:')) disposeGLTF(result.value);
        });
    }

    disposeLoadedAssets(loaded) {
        ['scientist', 'security', 'subject'].forEach(name => {
            const gltf = loaded.get('model:' + name);
            if (gltf) disposeGLTF(gltf);
        });
    }

    showAssetError(messages) {
        this.state = 'error';
        this.hideLoadingScreen();
        this.stopAudio();
        this.cleanupScene();
        this.setFacilityGain(0.018);
        this.status.textContent =
            'CINEMATIC ASSETS ARE NOT READY. Required audio or character assets could not be loaded.';
        this.subtitle.textContent = messages.join('\n');
        this.setControlVisibility({ retry: true, continue: true, wake: false, skip: false });
    }

    setControlVisibility({ retry, continue: continueWithoutCinematic, wake, skip }) {
        this.retryButton.hidden = !retry;
        this.continueButton.hidden = !continueWithoutCinematic;
        this.wakeButton.hidden = !wake;
        this.skipButton.hidden = !skip;
    }

    setFacilityGain(value) {
        const gain = this.getFacilityGain();
        if (!gain || !this.context || this.context.state !== 'running') return;
        gain.gain.setTargetAtTime(value, this.context.currentTime, 0.25);
    }

    buildStage() {
        this.stage = new THREE.Group();
        this.stage.name = 'Opening Cinematic - Temporary Bunker Set';

        const floor = addBox(
            this.stage, [12, 0.22, 74], [0, -0.12, -25],
            bunkerMaterials.floor, this.geometryCache, this.ownedGeometries
        );
        floor.receiveShadow = true;
        addBox(this.stage, [12, 0.18, 74], [0, 5.02, -25],
            bunkerMaterials.darkSteel, this.geometryCache, this.ownedGeometries);
        addBox(this.stage, [0.32, 5, 31], [-6, 2.5, -5.5],
            bunkerMaterials.concrete, this.geometryCache, this.ownedGeometries);
        addBox(this.stage, [0.32, 5, 32], [-6, 2.5, -46],
            bunkerMaterials.concrete, this.geometryCache, this.ownedGeometries);
        addBox(this.stage, [0.32, 5, 74], [6, 2.5, -25],
            bunkerMaterials.concrete, this.geometryCache, this.ownedGeometries);
        addBox(this.stage, [0.32, 5, 5], [-6, 2.5, -19.5],
            bunkerMaterials.concrete, this.geometryCache, this.ownedGeometries);
        addBox(this.stage, [0.32, 5, 32], [-14, 2.5, -36],
            bunkerMaterials.concrete, this.geometryCache, this.ownedGeometries);
        addBox(this.stage, [8, 0.22, 12], [-10, -0.12, -26],
            bunkerMaterials.floor, this.geometryCache, this.ownedGeometries);
        addBox(this.stage, [8, 0.18, 12], [-10, 5.02, -26],
            bunkerMaterials.darkSteel, this.geometryCache, this.ownedGeometries);

        this.emergencyLights = dressBunkerCorridor(this.stage, {
            width: 12,
            height: 5,
            startZ: 10,
            endZ: -62,
            dividerZ: [-17, -34, -48],
            roomLabels: [
                { text: 'MNEMOSYNE RESEARCH', z: -16 },
                { text: 'SUBJECT OBSERVATION', z: -31 },
                { text: 'SECURITY // RESTRICTED', z: -47 }
            ],
            accent: 0x78b5d5
        });

        const cinematicGlass = new THREE.MeshPhysicalMaterial({
            color: 0xb9cbd4,
            metalness: 0.04,
            roughness: 0.18,
            transparent: true,
            opacity: 0.08,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        this.ownedMaterials.add(cinematicGlass);

        const window = new THREE.Mesh(
            new THREE.PlaneGeometry(7.4, 3.2),
            cinematicGlass
        );
        window.position.set(-5.78, 2.55, -25.5);
        window.rotation.y = Math.PI / 2;
        this.stage.add(window);
        const windowFrameMaterial = bunkerMaterials.edge;
        [-9.3, -5.6, -1.9].forEach(z => {
            addBox(this.stage, [0.24, 3.5, 0.22], [-5.7, 2.45, z],
                windowFrameMaterial, this.geometryCache, this.ownedGeometries);
        });
        [0.78, 4.18].forEach(y => {
            addBox(this.stage, [0.24, 0.2, 7.7], [-5.7, y, -25.5],
                windowFrameMaterial, this.geometryCache, this.ownedGeometries);
        });

        const podFrame = new THREE.Mesh(
            new THREE.CylinderGeometry(0.82, 0.82, 3.2, 24, 1, true),
            bunkerMaterials.edge
        );
        podFrame.rotation.x = Math.PI / 2;
        podFrame.position.set(-10, 1.48, -27);
        podFrame.castShadow = false;
        this.stage.add(podFrame);
        this.ownedGeometries.add(podFrame.geometry);
        const podGlass = new THREE.Mesh(
            new THREE.CylinderGeometry(0.76, 0.76, 2.8, 24, 1, true),
            cinematicGlass
        );
        podGlass.rotation.x = Math.PI / 2;
        podGlass.position.copy(podFrame.position);
        this.stage.add(podGlass);
        this.ownedGeometries.add(podGlass.geometry);

        this.blastDoor = addBox(
            this.stage, [3.8, 3.7, 0.42], [0, 4.65, -16],
            bunkerMaterials.darkSteel, this.geometryCache, this.ownedGeometries
        );
        addBox(this.stage, [4.1, 0.18, 0.58], [0, 3.82, -16],
            bunkerMaterials.red, this.geometryCache, this.ownedGeometries);
        addBox(this.stage, [2.4, 0.16, 0.52], [0, 1.2, -16],
            bunkerMaterials.edge, this.geometryCache, this.ownedGeometries);

        this.redEmergencyLight = new THREE.PointLight(0xff2635, 0, 22, 2);
        this.redEmergencyLight.position.set(0, 3.6, -25);
        this.stage.add(this.redEmergencyLight);
        this.stage.add(new THREE.AmbientLight(0xb9cbd7, 3.4));
        this.stage.add(new THREE.HemisphereLight(0xc3d3de, 0x35312d, 1.5));

        const fluorescentMaterial = new THREE.MeshStandardMaterial({
            color: 0x9ecde0,
            emissive: 0x5ca5ce,
            emissiveIntensity: 1.8,
            metalness: 0.08,
            roughness: 0.32
        });
        this.ownedMaterials.add(fluorescentMaterial);
        [-8, -24, -40, -56].forEach(z => {
            addBox(
                this.stage, [1.05, 0.08, 0.3], [0, 4.77, z],
                fluorescentMaterial, this.geometryCache, this.ownedGeometries
            );
            const fluorescentLight = new THREE.PointLight(0xb9e8ff, 24, 26, 1.4);
            fluorescentLight.position.set(0, 4.38, z);
            this.stage.add(fluorescentLight);
        });

        const facilityFill = new THREE.DirectionalLight(0xb9cbd7, 2.4);
        facilityFill.position.set(-2, 8, 3);
        facilityFill.target.position.set(0, 0, -30);
        this.stage.add(facilityFill, facilityFill.target);

        const labBlueLight = new THREE.PointLight(0x71bfff, 8, 25, 2);
        labBlueLight.position.set(-9.5, 3.1, -25);
        this.stage.add(labBlueLight);
        this.labBlueLight = labBlueLight;
        const labCharacterLight = new THREE.PointLight(0xb7e5ff, 55, 12, 1.5);
        labCharacterLight.position.set(-9, 4.35, -25);
        this.stage.add(labCharacterLight);
        const securityCharacterLight = new THREE.PointLight(0xffddb5, 55, 12, 1.5);
        securityCharacterLight.position.set(4.2, 4.3, -11.2);
        this.stage.add(securityCharacterLight);
        const terminalLight = new THREE.PointLight(0x6bbdff, 0, 12, 2);
        terminalLight.position.set(4.5, 1.8, -56.5);
        this.stage.add(terminalLight);
        this.terminalLight = terminalLight;

        this.screenMonitors.set('main', this.createMonitor(
            [5.72, 1.85, -57], [0, -Math.PI / 2, 0],
            ['MNEMOSYNE // SYSTEMS', 'MEMORY RECORDING: ACTIVE', 'TRANSFER: AUTHORIZED'],
            '#267eac'
        ));
        this.screenMonitors.set('classification', this.createMonitor(
            [5.72, 3.25, -2.6], [0, -Math.PI / 2, 0],
            ['MNEMOSYNE RESEARCH DIVISION', 'RESTRICTED MILITARY FACILITY', 'RESEARCH LOG // 2049'],
            '#bd303b'
        ));
        this.screenMonitors.set('glass', this.createMonitor(
            [-5.58, 2.5, -21.2], [0, Math.PI / 2, 0],
            ['PROJECT MNEMOSYNE', 'MEMORY TRANSFER: AUTHORIZED', 'SUBJECT STATUS: RESTRICTED'],
            '#2584b8'
        ));
        addBox(this.stage, [1.15, 1.1, 0.9], [5.25, 0.62, -57],
            bunkerMaterials.darkSteel, this.geometryCache, this.ownedGeometries);
        addBox(this.stage, [0.96, 0.06, 0.5], [5.2, 1.19, -56.72],
            bunkerMaterials.steel, this.geometryCache, this.ownedGeometries);

        this.debris = new THREE.Group();
        this.debris.name = 'Cinematic Abandoned-State Debris';
        [
            [[1.1, 0.18, 0.65], [-3.6, 0.12, -43], 0.16],
            [[0.55, 0.5, 0.62], [3.4, 0.26, -48], -0.24],
            [[1.4, 0.1, 0.45], [1.4, 0.08, -38], 0.42],
            [[0.8, 0.34, 0.65], [-3.8, 0.19, -53], 0.08]
        ].forEach(([size, position, rotation]) => {
            const debris = addBox(
                this.debris, size, position, bunkerMaterials.darkSteel,
                this.geometryCache, this.ownedGeometries, rotation
            );
            debris.visible = true;
        });
        this.debris.visible = false;
        this.stage.add(this.debris);

        this.createDust();
        this.createSparks();
        this.drawScreens('active');
    }

    createMonitor(position, rotation, lines, accent) {
        const material = new THREE.MeshBasicMaterial({
            map: createTextTexture(lines, { accent }, this.ownedTextures).texture,
            toneMapped: false,
            side: THREE.DoubleSide
        });
        this.ownedMaterials.add(material);
        const geometry = new THREE.PlaneGeometry(2.15, 1.45);
        this.ownedGeometries.add(geometry);
        const screen = new THREE.Mesh(geometry, material);
        screen.position.set(position[0], position[1], position[2]);
        screen.rotation.set(rotation[0], rotation[1], rotation[2]);
        this.stage.add(screen);
        const texture = material.map;
        return { canvas: texture.image, context: texture.image.getContext('2d'), texture, accent };
    }

    drawScreens(phase) {
        const monitor = this.screenMonitors.get('main');
        const glassMonitor = this.screenMonitors.get('glass');
        if (!monitor || !glassMonitor) return;
        const screens = {
            active: {
                main: ['MNEMOSYNE // SYSTEMS', 'MEMORY RECORDING: ACTIVE', 'TRANSFER: AUTHORIZED'],
                glass: ['PROJECT MNEMOSYNE', 'NEURAL SYNCHRONIZATION: 74%', 'SUBJECT STATUS: RESTRICTED']
            },
            experiment: {
                main: ['MEMORY TRANSFER INITIALIZED', 'NEURAL SYNCHRONIZATION: 74%', 'CONTINUITY SYSTEM: ACTIVE'],
                glass: ['PROJECT MNEMOSYNE', 'MEMORY TRANSFER: ACTIVE', 'SUBJECT STATUS: RESTRICTED']
            },
            sync91: {
                main: ['MEMORY TRANSFER INITIALIZED', 'NEURAL SYNCHRONIZATION: 91%', 'CONTINUITY SYSTEM: ACTIVE'],
                glass: ['PROJECT MNEMOSYNE', 'MEMORY TRANSFER: ACTIVE', 'SUBJECT STATUS: RESTRICTED']
            },
            sync97: {
                main: ['MEMORY TRANSFER INITIALIZED', 'NEURAL SYNCHRONIZATION: 97%', 'CONTINUITY SYSTEM: ACTIVE'],
                glass: ['PROJECT MNEMOSYNE', 'MEMORY TRANSFER: ACTIVE', 'SUBJECT STATUS: RESTRICTED']
            },
            failure: {
                main: ['CRITICAL SYSTEM FAILURE', 'MEMORY TRANSFER: UNSTABLE', 'FACILITY LOCKDOWN INITIATED'],
                glass: ['NEURAL SYNCHRONIZATION: LOST', 'TRANSFER: UNSTABLE', 'CONTAINMENT FAILURE']
            },
            abandoned: {
                main: ['POWER RESTORATION INITIATED', 'SYSTEM REBOOT…', '17 YEARS OF INACTIVITY DETECTED'],
                glass: ['ARCHIVE OFFLINE', 'RECORDS: CORRUPTED', 'PERSONNEL: UNACCOUNTED FOR']
            },
            subject: {
                main: ['SUBJECT DATABASE ACCESSED', 'SUBJECT 404 DETECTED', 'STATUS: ALIVE // LAST ACTIVITY: 17 YEARS AGO'],
                glass: ['MEMORY STATUS: RESTRICTED', 'FACILITY ACCESS: LIMITED', 'SYSTEM INTEGRITY: COMPROMISED']
            },
            objective: {
                main: ['RECOVER THE ARCHIVED RECORDS', 'RESTORE FACILITY ACCESS', 'UNCOVER THE MNEMOSYNE INCIDENT'],
                glass: ['CLASSIFIED DATABASE', 'SUBJECT 405', 'ACCESS DENIED']
            },
            warning: {
                main: ['YOU ARE NOT LOST.', 'YOU ARE ERASED.', 'WELCOME BACK, SUBJECT 404.'],
                glass: ['CLASSIFIED DATABASE', 'SUBJECT 405', 'ACCESS DENIED']
            }
        };
        const content = screens[phase] || screens.active;
        setMonitorText(monitor, content.main, { accent: monitor.accent }, this.ownedTextures);
        setMonitorText(glassMonitor, content.glass, { accent: glassMonitor.accent }, this.ownedTextures);
    }

    createDust() {
        const count = 280;
        const positions = new Float32Array(count * 3);
        this.dustPhases = new Float32Array(count);
        for (let index = 0; index < count; index += 1) {
            positions[index * 3] = (Math.random() - 0.5) * 11;
            positions[index * 3 + 1] = 0.35 + Math.random() * 4.1;
            positions[index * 3 + 2] = 8 - Math.random() * 68;
            this.dustPhases[index] = Math.random() * Math.PI * 2;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const material = new THREE.PointsMaterial({
            color: 0xb9c8ce,
            size: 0.026,
            transparent: true,
            opacity: 0.26,
            depthWrite: false,
            sizeAttenuation: true
        });
        this.ownedGeometries.add(geometry);
        this.ownedMaterials.add(material);
        this.dust = new THREE.Points(geometry, material);
        this.stage.add(this.dust);
    }

    createSparks() {
        const count = 96;
        const positions = new Float32Array(count * 3);
        for (let index = 0; index < count; index += 1) {
            positions[index * 3] = -9 + (Math.random() - 0.5) * 1.4;
            positions[index * 3 + 1] = 1.4 + Math.random() * 2;
            positions[index * 3 + 2] = -27 + (Math.random() - 0.5) * 1.4;
        }
        this.sparksGeometry = new THREE.BufferGeometry();
        this.sparksGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.sparksMaterial = new THREE.PointsMaterial({
            color: 0xffaa62,
            size: 0.05,
            transparent: true,
            opacity: 0.9,
            depthWrite: false
        });
        this.ownedGeometries.add(this.sparksGeometry);
        this.ownedMaterials.add(this.sparksMaterial);
        this.sparks = new THREE.Points(this.sparksGeometry, this.sparksMaterial);
        this.sparks.visible = false;
        this.stage.add(this.sparks);
    }

    installActors() {
        const [scientistAsset, securityAsset, subjectAsset] = this.actorAssets;
        const patrolClip = securityAsset.animations.find(clip => clip.name === 'Patrol');
        const hipsPositionTrack = patrolClip && patrolClip.tracks.find(
            track => track.name === 'mixamorigHips.position'
        );
        if (!patrolClip || !hipsPositionTrack || hipsPositionTrack.values.length < 6) {
            throw new Error('The security officer Patrol clip is missing root stride data.');
        }
        const valueSize = hipsPositionTrack.getValueSize();
        const lastValue = hipsPositionTrack.values.length - valueSize;
        const localStride = new THREE.Vector3(
            hipsPositionTrack.values[lastValue] - hipsPositionTrack.values[0],
            0,
            hipsPositionTrack.values[lastValue + 2] - hipsPositionTrack.values[2]
        );
        if (localStride.lengthSq() < 0.01 || patrolClip.duration <= 0) {
            throw new Error('The security officer Patrol clip has invalid root stride data.');
        }
        const actors = [
            {
                asset: scientistAsset, key: 'scientist',
                position: [-9.6, 0, -23.6], rotationY: -Math.PI / 2, scale: 1
            },
            {
                asset: scientistAsset, key: 'scientist',
                position: [-9.3, 0, -28.3], rotationY: -Math.PI / 2, scale: 1
            },
            {
                asset: securityAsset, key: 'security',
                position: [4.6, 0, -11.2], rotationY: Math.PI, scale: 1,
                patrol: {
                    stepsPerLeg: 4,
                    turnDuration: 1.1,
                    minZ: -17.9,
                    maxZ: -11.1
                }
            },
            {
                asset: subjectAsset, key: 'subject',
                position: [-10, 0.6, -27], rotationY: 0, scale: 1
            }
        ];

        actors.forEach(({ asset, key, position, rotationY, scale, patrol = null }) => {
            const root = key === 'scientist' && this.actorMixers.some(actor => actor.key === key)
                ? cloneSkeleton(asset.scene)
                : asset.scene;
            root.userData.openingActor = key;
            root.position.set(position[0], position[1], position[2]);
            root.rotation.y = rotationY;
            root.scale.setScalar(scale);
            root.visible = true;
            root.traverse(object => {
                if (object.isMesh) object.frustumCulled = false;
            });
            this.stage.add(root);
            const mixer = new THREE.AnimationMixer(root);
            const actions = new Map(asset.animations.map(clip => [
                clip.name,
                mixer.clipAction(clip)
            ]));
            const patrolState = patrol ? {
                ...patrol,
                localStride,
                cycleDuration: patrolClip.duration,
                phase: 'walking',
                cycleElapsed: 0,
                stepsOnLeg: 0,
                turnElapsed: 0,
                turnStartYaw: rotationY
            } : null;
            this.actorMixers.push({
                key, root, mixer, actions, asset, patrol: patrolState, rotationY
            });
        });
        this.playActorClip('scientist', 'ConsoleWork');
        this.playActorClip('security', 'Patrol');
        this.playActorClip('subject', 'Restrained');
    }

    playActorClip(key, clipName) {
        this.actorMixers
            .filter(actor => actor.key === key)
            .forEach(actor => {
                const action = actor.actions.get(clipName);
                if (!action) return;
                actor.actions.forEach(existing => {
                    if (existing !== action) existing.fadeOut(0.2);
                });
                actor.currentClip = clipName;
                action.reset();
                action.setLoop(
                    clipName === 'Idle' || clipName === 'ConsoleWork' ||
                    clipName === 'Patrol' || clipName === 'Restrained'
                        ? THREE.LoopRepeat : THREE.LoopOnce,
                    clipName === 'Idle' || clipName === 'ConsoleWork' ||
                    clipName === 'Patrol' || clipName === 'Restrained'
                        ? Infinity : 1
                );
                action.clampWhenFinished = true;
                action.fadeIn(0.25).play();
            });
    }

    installPostProcessing() {
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.gradePass = new ShaderPass(GRADE_SHADER);
        this.composer.addPass(this.gradePass);
        this.outputPass = new OutputPass();
        this.composer.addPass(this.outputPass);
        this.composer.setSize(window.innerWidth, window.innerHeight);
    }

    startNarration(offset) {
        this.stopAudio();
        const context = this.context;
        this.narrationGain = context.createGain();
        this.narrationGain.gain.value = 1;
        this.narrationGain.connect(context.destination);
        this.effectsGain = context.createGain();
        this.effectsGain.gain.value = 0.72;
        this.effectsGain.connect(context.destination);
        this.ambientGain = context.createGain();
        this.ambientGain.gain.value = 0.32;
        this.ambientGain.connect(context.destination);
        const buffer = this.buffers.get('narration');
        if (!buffer) throw new Error('The opening narration buffer is unavailable.');
        const startTime = context.currentTime;
        const startOffset = THREE.MathUtils.clamp(offset, 0, OPENING_DURATION);
        this.narrationOffset = startOffset;
        this.narrationStartedAt = startTime;
        NARRATION_SEGMENTS.forEach(segment => {
            const segmentEnd = segment.timelineStart + segment.sourceEnd - segment.sourceStart;
            if (segmentEnd <= startOffset) return;

            const timelineOffset = Math.max(0, startOffset - segment.timelineStart);
            const sourceOffset = segment.sourceStart + timelineOffset;
            const source = context.createBufferSource();
            source.buffer = buffer;
            source.playbackRate.setValueAtTime(1, context.currentTime);
            source.connect(this.narrationGain);
            const scheduledStart = startTime +
                Math.max(0, segment.timelineStart - startOffset);
            source.start(
                scheduledStart,
                sourceOffset,
                segment.sourceEnd - sourceOffset
            );
            source.onended = () => this.activeSources.delete(source);
            this.activeSources.add(source);
        });
    }

    getNarrationPosition() {
        if (this.narrationStartedAt === null) {
            return this.elapsed;
        }
        return Math.min(
            OPENING_DURATION,
            this.narrationOffset +
                Math.max(0, this.context.currentTime - this.narrationStartedAt)
        );
    }

    startLoop(name, position = [0, 2, -28]) {
        const buffer = this.buffers.get(name);
        if (!buffer || this.loopName === name) return;
        if (this.loopSource) {
            const previous = this.loopSource;
            const previousGain = this.loopGain;
            previousGain.gain.setTargetAtTime(0, this.context.currentTime, 0.45);
            try {
                previous.stop(this.context.currentTime + 1.8);
            } catch (error) {
                if (error.name !== 'InvalidStateError') throw error;
            }
        }
        const source = this.context.createBufferSource();
        const panner = this.context.createPanner();
        const gain = this.context.createGain();
        source.buffer = buffer;
        source.loop = true;
        panner.panningModel = 'HRTF';
        panner.distanceModel = 'inverse';
        panner.refDistance = 4;
        panner.maxDistance = 52;
        panner.rolloffFactor = 1;
        this.setPannerPosition(panner, position);
        gain.gain.setValueAtTime(0.0001, this.context.currentTime);
        gain.gain.setTargetAtTime(0.66, this.context.currentTime, 0.5);
        source.connect(panner);
        panner.connect(gain);
        gain.connect(this.ambientGain);
        source.onended = () => {
            this.activeSources.delete(source);
            try {
                source.disconnect();
                panner.disconnect();
                gain.disconnect();
            } catch (error) {
                if (error.name !== 'InvalidAccessError') throw error;
            }
        };
        source.start();
        this.loopSource = source;
        this.loopGain = gain;
        this.loopName = name;
        this.activeSources.add(source);
    }

    playEffect(name, position) {
        const buffer = this.buffers.get(name);
        if (!buffer) return;
        const source = this.context.createBufferSource();
        const panner = this.context.createPanner();
        source.buffer = buffer;
        panner.panningModel = 'HRTF';
        panner.distanceModel = 'inverse';
        panner.refDistance = 3;
        panner.maxDistance = 46;
        panner.rolloffFactor = 1.2;
        this.setPannerPosition(panner, position);
        source.connect(panner);
        panner.connect(this.effectsGain);
        source.onended = () => {
            this.activeSources.delete(source);
            try {
                source.disconnect();
                panner.disconnect();
            } catch (error) {
                if (error.name !== 'InvalidAccessError') throw error;
            }
        };
        source.start();
        this.activeSources.add(source);
    }

    setPannerPosition(panner, position) {
        const now = this.context.currentTime;
        if (panner.positionX) {
            panner.positionX.setValueAtTime(position[0], now);
            panner.positionY.setValueAtTime(position[1], now);
            panner.positionZ.setValueAtTime(position[2], now);
        } else {
            panner.setPosition(position[0], position[1], position[2]);
        }
    }

    updateListener() {
        if (!this.context || !this.context.listener) return;
        const listener = this.context.listener;
        const position = this.camera.getWorldPosition(new THREE.Vector3());
        const forward = this.camera.getWorldDirection(new THREE.Vector3());
        const up = this.camera.up;
        const now = this.context.currentTime;
        if (listener.positionX) {
            listener.positionX.setValueAtTime(position.x, now);
            listener.positionY.setValueAtTime(position.y, now);
            listener.positionZ.setValueAtTime(position.z, now);
            listener.forwardX.setValueAtTime(forward.x, now);
            listener.forwardY.setValueAtTime(forward.y, now);
            listener.forwardZ.setValueAtTime(forward.z, now);
            listener.upX.setValueAtTime(up.x, now);
            listener.upY.setValueAtTime(up.y, now);
            listener.upZ.setValueAtTime(up.z, now);
        } else {
            listener.setPosition(position.x, position.y, position.z);
            listener.setOrientation(
                forward.x, forward.y, forward.z,
                up.x, up.y, up.z
            );
        }
    }

    update(delta) {
        if (!['playing', 'transitioning'].includes(this.state)) {
            return;
        }
        if (this.state !== 'playing') return;
        this.elapsed = this.getNarrationPosition();
        this.updateCamera(this.elapsed);
        this.updatePhase(this.elapsed);
        this.updateSubtitle(this.elapsed);
        this.updateEventCues(this.elapsed);
        this.updateWorld(this.elapsed, delta);
        this.actorMixers.forEach(actor => actor.mixer.update(delta));
        this.updateActorMotion(delta);
        if (this.gradePass) this.gradePass.uniforms.time.value += delta;
        this.updateListener();
        if (this.elapsed >= OPENING_DURATION && this.state === 'playing') {
            this.beginWakeTransition();
        }
    }

    updateActorMotion(delta) {
        this.actorMixers.forEach(actor => {
            if (!actor.patrol || !actor.root.visible) return;

            const patrol = actor.patrol;
            if (patrol.phase === 'walking') {
                if (actor.currentClip !== 'Patrol') return;
                patrol.cycleElapsed += delta;
                while (patrol.cycleElapsed >= patrol.cycleDuration) {
                    patrol.cycleElapsed -= patrol.cycleDuration;
                    const stride = patrol.localStride.clone()
                        .applyQuaternion(actor.root.quaternion);
                    stride.y = 0;
                    const nextZ = actor.root.position.z + stride.z;
                    if (nextZ < patrol.minZ || nextZ > patrol.maxZ) {
                        patrol.phase = 'turning';
                        patrol.turnElapsed = 0;
                        patrol.turnStartYaw = actor.root.rotation.y;
                        this.playActorClip(actor.key, 'Idle');
                        break;
                    }

                    actor.root.position.add(stride);
                    patrol.stepsOnLeg += 1;
                    if (patrol.stepsOnLeg >= patrol.stepsPerLeg) {
                        patrol.phase = 'turning';
                        patrol.turnElapsed = 0;
                        patrol.turnStartYaw = actor.root.rotation.y;
                        this.playActorClip(actor.key, 'Idle');
                        break;
                    }
                }
                return;
            }

            if (actor.currentClip !== 'Idle') return;
            patrol.turnElapsed += delta;
            const turnProgress = Math.min(1, patrol.turnElapsed / patrol.turnDuration);
            actor.root.rotation.y = patrol.turnStartYaw + Math.PI * smoothstep(turnProgress);
            if (turnProgress >= 1) {
                patrol.phase = 'walking';
                patrol.cycleElapsed = 0;
                patrol.stepsOnLeg = 0;
                patrol.turnStartYaw = actor.root.rotation.y;
                this.playActorClip(actor.key, 'Patrol');
            }
        });
    }

    updateCamera(time) {
        let left = CAMERA_KEYS[0];
        let right = CAMERA_KEYS[CAMERA_KEYS.length - 1];
        for (let index = 0; index < CAMERA_KEYS.length - 1; index += 1) {
            if (time >= CAMERA_KEYS[index].time && time <= CAMERA_KEYS[index + 1].time) {
                left = CAMERA_KEYS[index];
                right = CAMERA_KEYS[index + 1];
                break;
            }
        }
        const amount = smoothstep((time - left.time) / Math.max(0.001, right.time - left.time));
        const position = new THREE.Vector3().fromArray(left.position)
            .lerp(new THREE.Vector3().fromArray(right.position), amount);
        const target = new THREE.Vector3().fromArray(left.target)
            .lerp(new THREE.Vector3().fromArray(right.target), amount);
        const fov = THREE.MathUtils.lerp(left.fov, right.fov, amount);
        this.camera.position.copy(position);
        this.camera.fov = fov;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(target);
    }

    updatePhase(time) {
        const phase = time < 50.89 ? 'active'
            : time < 77.19 ? 'experiment'
                : time < 100.92 ? 'failure'
                    : time < 124.17 ? 'abandoned'
                        : time < 144.1 ? 'subject'
                            : time < 168.45 ? 'objective'
                                : 'warning';
        if (phase !== this.phase) {
            this.phase = phase;
            this.drawScreens(phase);
            if (phase === 'failure') {
                this.sparks.visible = true;
                this.playActorClip('scientist', 'Run');
                this.playActorClip('security', 'Run');
            } else if (phase === 'abandoned') {
                this.sparks.visible = false;
                this.debris.visible = true;
                this.actorMixers.forEach(actor => {
                    actor.root.visible = false;
                });
            } else if (phase === 'subject') {
                this.terminalLight.intensity = 5;
            } else if (phase === 'objective') {
                this.terminalLight.intensity = 5;
                this.actorMixers
                    .filter(actor => actor.key === 'subject')
                    .forEach(actor => {
                        actor.root.visible = true;
                    });
            }
        }
    }

    updateSubtitle(time) {
        const index = SUBTITLE_CUES.findIndex(cue => time >= cue.start && time < cue.end);
        if (index === this.currentSubtitle) return;
        this.currentSubtitle = index;
        this.subtitle.textContent = index >= 0 ? SUBTITLE_CUES[index].text : '';
    }

    updateEventCues(time) {
        while (this.nextEvent < EVENT_CUES.length && EVENT_CUES[this.nextEvent].time <= time) {
            const cue = EVENT_CUES[this.nextEvent];
            this.nextEvent += 1;
            if (cue.type === 'phase' && cue.value === 'handoff') {
                this.beginWakeTransition();
                return;
            }
            if (cue.type === 'sound') {
                if (cue.loop) this.startLoop(cue.value, cue.position || [0, 2, -28]);
                else this.playEffect(cue.value, cue.position || [0, 1.5, -26]);
            } else if (cue.type === 'event') {
                if (cue.value === 'terminal-subject') {
                    this.drawScreens('subject');
                } else if (cue.value === 'terminal-objective') {
                    this.drawScreens('objective');
                } else if (cue.value === 'terminal-warning') {
                    this.drawScreens('warning');
                } else if (cue.value === 'sync-91') {
                    this.drawScreens('sync91');
                } else if (cue.value === 'sync-97') {
                    this.drawScreens('sync97');
                    this.labBlueLight.intensity = 7;
                }
            }
        }
    }

    updateWorld(time, delta) {
        const position = this.dust.geometry.attributes.position;
        const array = position.array;
        for (let index = 0; index < this.dustPhases.length; index += 1) {
            array[index * 3 + 1] += Math.sin(time * 0.6 + this.dustPhases[index]) * delta * 0.012;
            array[index * 3] += Math.cos(time * 0.3 + this.dustPhases[index]) * delta * 0.006;
        }
        position.needsUpdate = true;
        if (this.sparks.visible) {
            const sparkPositions = this.sparksGeometry.attributes.position;
            for (let index = 0; index < sparkPositions.count; index += 1) {
                sparkPositions.array[index * 3 + 1] -= delta * (0.25 + (index % 7) * 0.08);
                if (sparkPositions.array[index * 3 + 1] < 0.25) {
                    sparkPositions.array[index * 3 + 1] = 2.2 + Math.random() * 1.2;
                }
            }
            sparkPositions.needsUpdate = true;
        }
        if (this.phase === 'failure') {
            const flicker = Math.sin(time * 16) > 0.1 ? 1 : 0.12;
            this.redEmergencyLight.intensity = 22 * flicker;
            this.labBlueLight.intensity = Math.sin(time * 5) > -0.1 ? 2 : 0.2;
            this.emergencyLights.forEach((light, index) => {
                light.intensity = (index % 2 ? 3.5 : 0.3) * flicker;
            });
            if (time > 116) {
                this.blastDoor.position.y = THREE.MathUtils.lerp(
                    this.blastDoor.position.y, 1.98, Math.min(delta * 2.2, 1)
                );
            }
        } else if (this.phase === 'abandoned') {
            this.redEmergencyLight.intensity = 1.2 + Math.sin(time * 3.3) * 0.6;
            this.labBlueLight.intensity = 1.4;
            this.emergencyLights.forEach((light, index) => {
                light.intensity = index % 2
                    ? 1.1 + Math.sin(time * 2.3 + index) * 0.18
                    : 0.55;
            });
        } else if (this.phase === 'subject' || this.phase === 'objective' || this.phase === 'warning') {
            this.terminalLight.intensity = 4.5 + Math.sin(time * 2.4) * 0.4;
        }
    }

    async beginWakeTransition() {
        if (this.state !== 'playing') return;
        this.state = 'transitioning';
        this.stopAudio();
        this.fade.classList.add('active');
        await new Promise(resolve => window.setTimeout(resolve, 420));
        if (this.state !== 'transitioning') return;
        this.stage.visible = false;
        this.chapterGroup.visible = true;
        this.scene.fog = this.savedSceneFog;
        this.scene.background = this.savedBackground;
        this.setGameplayCamera();
        this.subtitle.textContent = '';
        this.status.textContent = 'PRESS ANY KEY TO WAKE';
        this.setControlVisibility({ retry: false, continue: false, wake: true, skip: false });
        this.state = 'ready';
        this.fade.classList.remove('active');
    }

    getCurrentLoopCue(time) {
        let currentCue = null;
        EVENT_CUES.forEach(cue => {
            if (cue.type === 'sound' && cue.loop && cue.time <= time) {
                currentCue = cue;
            }
        });
        return currentCue;
    }

    setGameplayCamera() {
        this.camera.position.set(0, 1.7, 0);
        this.camera.fov = 75;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(4, 1.5, 0);
    }

    handleKeydown(event) {
        if (['loading', 'playing'].includes(this.state) && event.code === 'Escape') {
            event.preventDefault();
            this.skip();
            return;
        }
        if (this.state === 'ready' &&
            !event.repeat &&
            !['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) {
            event.preventDefault();
            this.wake();
        }
    }

    setPauseReason(reason, shouldPause) {
        if (shouldPause) this.pauseReasons.add(reason);
        else this.pauseReasons.delete(reason);
        this.applyPauseState();
    }

    applyPauseState() {
        if (this.state === 'playing' && this.pauseReasons.size > 0) {
            this.elapsed = this.getNarrationPosition();
            this.state = 'paused';
            this.stopAudio();
            this.status.textContent = this.pauseReasons.has('orientation')
                ? 'CINEMATIC PAUSED // LANDSCAPE REQUIRED'
                : 'CINEMATIC PAUSED // RETURN TO RESUME';
        } else if (this.state === 'paused' && this.pauseReasons.size === 0) {
            this.state = 'playing';
            this.startNarration(this.elapsed);
            const loopCue = this.getCurrentLoopCue(this.elapsed);
            if (loopCue) {
                this.startLoop(loopCue.value, loopCue.position || [0, 2, -28]);
            }
            this.status.textContent = 'MNEMOSYNE // CLASSIFIED ARCHIVE';
        }
    }

    handleVisibilityChange() {
        this.setPauseReason('visibility', document.hidden);
    }

    skip() {
        if (!this.blocksGameplayInput) return;
        ++this.requestId;
        this.state = 'complete';
        this.hideLoadingScreen();
        this.stopAudio();
        this.cleanupScene();
        this.fade.classList.remove('active');
        this.ui.hidden = true;
        this.subtitle.textContent = '';
        this.setFacilityGain(0.018);
        this.onEnterGameplay();
    }

    wake() {
        if (this.state !== 'ready') return;
        this.state = 'complete';
        this.stopAudio();
        this.cleanupScene();
        this.ui.hidden = true;
        this.fade.classList.remove('active');
        this.subtitle.textContent = '';
        this.setFacilityGain(0.018);
        this.onEnterGameplay();
    }

    stopAudio() {
        this.activeSources.forEach(source => {
            try {
                source.stop();
            } catch (error) {
                if (error.name !== 'InvalidStateError') throw error;
            }
            try {
                source.disconnect();
            } catch (error) {
                if (error.name !== 'InvalidAccessError') throw error;
            }
        });
        this.activeSources.clear();
        this.narrationOffset = this.elapsed;
        this.narrationStartedAt = null;
        this.loopSource = null;
        this.loopGain = null;
        this.loopName = '';
        [this.narrationGain, this.effectsGain, this.ambientGain].forEach(gain => {
            if (gain) gain.disconnect();
        });
        this.narrationGain = null;
        this.effectsGain = null;
        this.ambientGain = null;
    }

    cleanupScene() {
        if (this.composer) {
            this.composer.dispose();
            this.composer = null;
            this.gradePass = null;
        }
        if (this.outputPass) {
            this.outputPass.dispose();
            this.outputPass = null;
        }
        this.actorMixers.forEach(actor => actor.mixer.stopAllAction());
        this.actorMixers = [];
        if (this.stage) {
            this.scene.remove(this.stage);
            this.ownedTextures.forEach(texture => texture.dispose());
            this.ownedMaterials.forEach(material => material.dispose());
            this.ownedGeometries.forEach(geometry => geometry.dispose());
            this.ownedTextures.clear();
            this.ownedMaterials.clear();
            this.ownedGeometries.clear();
            this.geometryCache.clear();
            this.stage = null;
        }
        this.actorAssets.forEach(disposeGLTF);
        this.actorAssets = [];
        if (this.savedSceneFog !== null) this.scene.fog = this.savedSceneFog;
        if (this.savedBackground !== null) this.scene.background = this.savedBackground;
        this.chapterGroup.visible = this.savedChapterVisibility;
        if (this.buffers) this.buffers.clear();
        this.dust = null;
        this.sparks = null;
        this.emergencyLights = [];
        this.screenMonitors.clear();
    }

    render() {
        if (!this.composer || !this.isPlaying) return false;
        this.composer.render();
        return true;
    }

    resize(width, height) {
        if (!this.composer) return;
        this.composer.setSize(width, height);
    }

    dispose() {
        ++this.requestId;
        this.stopAudio();
        this.cleanupScene();
        document.removeEventListener('keydown', this.boundKeydown);
        document.removeEventListener('visibilitychange', this.boundVisibility);
    }
}
