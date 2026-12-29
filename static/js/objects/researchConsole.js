import * as THREE from 'three';

export function createResearchConsole(parent) {
    const consoleGroup = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({
        color: 0x20252b,
        metalness: 0.75,
        roughness: 0.35
    });

    const screenMaterial = new THREE.MeshStandardMaterial({
        color: 0x071311,
        emissive: 0x16a879,
        emissiveIntensity: 1.2,
        metalness: 0.25,
        roughness: 0.25
    });

    const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.18, 0.85),
        bodyMaterial
    );
    base.position.y = 0.95;
    consoleGroup.add(base);

    const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.9, 0.22),
        bodyMaterial
    );
    pedestal.position.set(0, 0.48, 0);
    consoleGroup.add(pedestal);

    const monitor = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.68, 0.1),
        bodyMaterial
    );
    monitor.position.set(0, 1.42, -0.12);
    consoleGroup.add(monitor);

    const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 0.52),
        screenMaterial
    );
    screen.position.set(0, 1.43, -0.064);
    consoleGroup.add(screen);

    const statusLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 8),
        new THREE.MeshStandardMaterial({
            color: 0x39ffad,
            emissive: 0x18ff91,
            emissiveIntensity: 2
        })
    );
    statusLight.position.set(0.58, 1.02, 0.25);
    consoleGroup.add(statusLight);

    // Place the screen toward the room's centre.
    consoleGroup.position.set(-4.45, 0, 0);
    consoleGroup.rotation.y = Math.PI / 2;

    consoleGroup.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
    });

    parent.add(consoleGroup);
    return consoleGroup;
}
