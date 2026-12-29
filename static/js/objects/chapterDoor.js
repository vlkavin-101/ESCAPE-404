import * as THREE from 'three';

export function createChapterDoor(parent, position) {

    const doorGroup = new THREE.Group();

    // Door frame material
    const frameMaterial = new THREE.MeshStandardMaterial({
        color: 0x333333,
        metalness: 0.8,
        roughness: 0.3
    });

    // Door material
    const doorMaterial = new THREE.MeshStandardMaterial({
        color: 0x111111,
        metalness: 0.6,
        roughness: 0.4,
        emissive: 0x330000
    });

    // Left frame
    const leftFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 3.2, 0.35),
        frameMaterial
    );

    leftFrame.position.set(-1, 1.6, 0);

    doorGroup.add(leftFrame);

    // Right frame
    const rightFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 3.2, 0.35),
        frameMaterial
    );

    rightFrame.position.set(1, 1.6, 0);

    doorGroup.add(rightFrame);

    // Top frame
    const topFrame = new THREE.Mesh(
        new THREE.BoxGeometry(2.25, 0.25, 0.35),
        frameMaterial
    );

    topFrame.position.set(0, 3.2, 0);

    doorGroup.add(topFrame);

    // Door panel
    const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 2.9, 0.15),
        doorMaterial
    );

    door.position.set(0, 1.45, 0);

    doorGroup.add(door);

    // Position door
    doorGroup.position.set(
        position.x,
        position.y,
        position.z
    );

    parent.add(doorGroup);

    return doorGroup;
}