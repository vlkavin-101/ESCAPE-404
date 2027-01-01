import * as THREE from 'three';
import { bunkerMaterials } from '../systems/bunkerEnvironment.js?v=20261231-bunker1';

export function createChapterDoor(parent, position) {

    const doorGroup = new THREE.Group();

    // Door frame material
    const frameMaterial = bunkerMaterials.edge;
    const doorMaterial = bunkerMaterials.darkSteel;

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

    const warningBand = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.14, 0.035),
        bunkerMaterials.red
    );
    warningBand.position.set(0, -0.5, 0.0925);
    door.add(warningBand);
    for (const x of [-0.68, 0.68]) {
        const brace = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 2.45, 0.035),
            bunkerMaterials.edge
        );
        brace.position.set(x, 0, 0.0925);
        door.add(brace);
    }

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