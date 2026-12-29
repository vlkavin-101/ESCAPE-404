import * as THREE from 'three';

export function createMainframePanel(parent) {
    const group = new THREE.Group();
    const casing = new THREE.MeshStandardMaterial({
        color: 0x20252b, metalness: 0.8, roughness: 0.3
    });
    const screenMat = new THREE.MeshStandardMaterial({
        color: 0x071311, emissive: 0x8b1717, emissiveIntensity: 1.1
    });

    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.7, 0.28), casing);
    housing.position.y = 1.45;
    group.add(housing);

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.72), screenMat);
    screen.position.set(0, 1.62, 0.146);
    group.add(screen);

    const indicator = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 8),
        new THREE.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 2 })
    );
    indicator.position.set(0.48, 0.82, 0.17);
    group.add(indicator);

    group.position.set(4.45, 0, 0);
    group.rotation.y = -Math.PI / 2;
    group.traverse((object) => {
        if (object.isMesh) {
            object.castShadow = true;
            object.receiveShadow = true;
        }
    });
    parent.add(group);
    return group;
}
