import * as THREE from 'three';

export function createTerminal(scene) {

    // Main desk
    const deskGeometry = new THREE.BoxGeometry(2.5, 0.15, 1.2);

    const deskMaterial = new THREE.MeshStandardMaterial({
        color: 0x333333,
        metalness: 0.8,
        roughness: 0.4
    });

    const desk = new THREE.Mesh(deskGeometry, deskMaterial);

    desk.position.set(4, 1, 0);
    desk.rotation.y = -Math.PI / 2;

    scene.add(desk);


    // Monitor body
    const monitorGeometry = new THREE.BoxGeometry(1.4, 0.9, 0.15);

    const monitorMaterial = new THREE.MeshStandardMaterial({
        color: 0x111111,
        metalness: 0.6,
        roughness: 0.5
    });

    const monitor = new THREE.Mesh(monitorGeometry, monitorMaterial);

    monitor.position.set(4.35, 1.65, 0);
    monitor.rotation.y = -Math.PI / 2;

    scene.add(monitor);


    // Monitor screen
// ==========================================
// MONITOR SCREEN
// ==========================================

const screenGeometry = new THREE.PlaneGeometry(1.2, 0.7);

// Create canvas for terminal text
const canvas = document.createElement('canvas');

canvas.width = 1024;
canvas.height = 600;

const context = canvas.getContext('2d');

// Background
context.fillStyle = '#080808';
context.fillRect(0, 0, canvas.width, canvas.height);

// Border
context.strokeStyle = '#ff3030';
context.lineWidth = 8;
context.strokeRect(10, 10, 1004, 580);

// Terminal text
context.font = 'bold 38px monospace';
context.fillStyle = '#ff3030';

context.fillText('> SYSTEM BOOTING...', 60, 120);
context.fillText('> SUBJECT ID: 404', 60, 210);
context.fillText('> MEMORY: RESTRICTED', 60, 300);
context.fillText('> WELCOME BACK,', 60, 390);
context.fillText('  SUBJECT 404', 60, 445);

context.font = '24px monospace';
context.fillStyle = '#ffffff';
context.fillText('WAITING FOR INPUT...', 60, 530);

// Convert canvas into Three.js texture
const screenTexture = new THREE.CanvasTexture(canvas);

const screenMaterial = new THREE.MeshBasicMaterial({
    map: screenTexture
});

const screen = new THREE.Mesh(
    screenGeometry,
    screenMaterial
);

screen.position.set(4.265, 1.65, 0);
screen.rotation.y = -Math.PI / 2;

scene.add(screen);

// Wall-mounted camera feeds make the terminal feel like a staffed security desk.
const wallMonitorFrameMaterial = new THREE.MeshStandardMaterial({
    color: 0x303a41,
    metalness: 0.82,
    roughness: 0.48
});
const wallMonitorPositions = [-3.35, 3.35];
wallMonitorPositions.forEach((x) => {
    const monitorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.72, 1.08, 0.14),
        wallMonitorFrameMaterial
    );
    monitorFrame.position.set(x, 2.85, -5.78);
    scene.add(monitorFrame);

    const feed = new THREE.Mesh(
        new THREE.PlaneGeometry(1.48, 0.82),
        screenMaterial
    );
    feed.position.set(x, 2.85, -5.695);
    scene.add(feed);

    const statusBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.035, 0.025),
        new THREE.MeshBasicMaterial({ color: 0xb52d35 })
    );
    statusBar.position.set(x, 2.32, -5.69);
    scene.add(statusBar);
});


    // Keyboard
    const keyboardGeometry = new THREE.BoxGeometry(0.9, 0.05, 0.35);

    const keyboardMaterial = new THREE.MeshStandardMaterial({
        color: 0x151515
    });

    const keyboard = new THREE.Mesh(
        keyboardGeometry,
        keyboardMaterial
    );

    keyboard.position.set(3.65, 1.12, 0);
    keyboard.rotation.y = -Math.PI / 2;

    scene.add(keyboard);


    // Red indicator light
    const indicatorGeometry = new THREE.SphereGeometry(0.05, 16, 16);

    const indicatorMaterial = new THREE.MeshBasicMaterial({
        color: 0xff0000
    });

    const indicator = new THREE.Mesh(
        indicatorGeometry,
        indicatorMaterial
    );

    indicator.position.set(4, 1.1, -1);

    scene.add(indicator);


    return {
        desk,
        monitor,
        screen,
        keyboard,
        indicator
    };

}