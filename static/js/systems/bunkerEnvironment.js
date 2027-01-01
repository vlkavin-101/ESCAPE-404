import * as THREE from 'three';

const boxGeometries = new Map();
const cylinderGeometries = new Map();
const emergencyMaterial = new THREE.MeshStandardMaterial({
    color: 0x49171b,
    emissive: 0x9b171f,
    emissiveIntensity: 1.15,
    metalness: 0.72,
    roughness: 0.46
});
const steelMaterial = new THREE.MeshStandardMaterial({
    color: 0x39434b,
    metalness: 0.82,
    roughness: 0.42
});
const edgeMaterial = new THREE.MeshStandardMaterial({
    color: 0x596168,
    metalness: 0.76,
    roughness: 0.5
});
const darkSteelMaterial = new THREE.MeshStandardMaterial({
    color: 0x1b242c,
    metalness: 0.74,
    roughness: 0.58
});

function boxGeometry(width, height, depth) {
    const key = [width, height, depth].join(':');
    if (!boxGeometries.has(key)) {
        boxGeometries.set(key, new THREE.BoxGeometry(width, height, depth));
    }
    return boxGeometries.get(key);
}

function cylinderGeometry(radius, length, segments) {
    const key = [radius, length, segments].join(':');
    if (!cylinderGeometries.has(key)) {
        cylinderGeometries.set(
            key,
            new THREE.CylinderGeometry(radius, radius, length, segments)
        );
    }
    return cylinderGeometries.get(key);
}

function makeSurfaceTexture(kind) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    const image = context.createImageData(canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
            const index = (y * canvas.width + x) * 4;
            const grain = Math.sin(x * 0.43 + y * 0.17) * 5 +
                Math.sin(y * 0.31 - x * 0.08) * 4 +
                Math.sin((x + y) * 0.12) * 3;
            const shade = Math.max(0, Math.min(255, 116 + grain));
            if (kind === 'concrete') {
                image.data[index] = shade * 0.82;
                image.data[index + 1] = shade * 0.86;
                image.data[index + 2] = shade * 0.88;
            } else {
                image.data[index] = shade * 0.54;
                image.data[index + 1] = shade * 0.62;
                image.data[index + 2] = shade * 0.68;
            }
            image.data[index + 3] = 255;
        }
    }
    context.putImageData(image, 0, 0);

    if (kind === 'concrete') {
        context.strokeStyle = 'rgba(24, 29, 32, .38)';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(40, 0);
        context.lineTo(44, 78);
        context.lineTo(35, 108);
        context.lineTo(52, 153);
        context.stroke();
        context.fillStyle = 'rgba(20, 24, 27, .16)';
        context.fillRect(0, 128, 256, 3);
    } else {
        context.strokeStyle = 'rgba(13, 19, 23, .62)';
        context.lineWidth = 3;
        for (let offset = 0; offset <= 256; offset += 64) {
            context.beginPath();
            context.moveTo(offset, 0);
            context.lineTo(offset, 256);
            context.stroke();
            context.beginPath();
            context.moveTo(0, offset);
            context.lineTo(256, offset);
            context.stroke();
        }
        context.fillStyle = 'rgba(148, 157, 157, .2)';
        for (let x = 12; x < 256; x += 64) {
            for (let y = 12; y < 256; y += 64) {
                context.beginPath();
                context.arc(x, y, 2.5, 0, Math.PI * 2);
                context.fill();
            }
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    return texture;
}

export const bunkerMaterials = {
    concrete: new THREE.MeshStandardMaterial({
        color: 0x858680,
        map: makeSurfaceTexture('concrete'),
        roughness: 0.94,
        metalness: 0.06
    }),
    floor: new THREE.MeshStandardMaterial({
        color: 0x737b80,
        map: makeSurfaceTexture('steel'),
        roughness: 0.72,
        metalness: 0.62
    }),
    steel: steelMaterial,
    edge: edgeMaterial,
    darkSteel: darkSteelMaterial,
    red: emergencyMaterial,
    blue: new THREE.MeshStandardMaterial({
        color: 0x28485b,
        emissive: 0x0b3450,
        emissiveIntensity: 0.62,
        metalness: 0.45,
        roughness: 0.58
    }),
    glass: new THREE.MeshPhysicalMaterial({
        color: 0x5c7e89,
        metalness: 0.18,
        roughness: 0.22,
        transparent: true,
        opacity: 0.27,
        side: THREE.DoubleSide
    })
};

function addBox(parent, width, height, depth, x, y, z, material, rotationY = 0) {
    const mesh = new THREE.Mesh(boxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotationY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

function makeWallSign(text, accent) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const context = canvas.getContext('2d');
    context.fillStyle = '#171d22';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = accent;
    context.lineWidth = 8;
    context.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
    context.fillStyle = '#d1d1c7';
    context.font = 'bold 29px monospace';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2, 456);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(
        new THREE.PlaneGeometry(2.15, 0.68),
        new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
    );
}

function addEmergencyFixture(parent, x, z, accent) {
    addBox(parent, 0.82, 0.16, 0.24, x, 4.48, z, emergencyMaterial);
    const lamp = new THREE.PointLight(accent, 3.2, 8);
    lamp.position.set(x, 4.22, z);
    lamp.userData.baseIntensity = lamp.intensity;
    lamp.userData.flickerPhase = x * 1.7 + z * 0.23;
    parent.add(lamp);
    return lamp;
}

export function dressBunkerRoom(parent, {
    width = 12,
    depth = 12,
    height = 5,
    title,
    accent = 0xff3a42,
    doorZ = [-5.7, 5.7]
}) {
    const lights = [];
    const wallX = width / 2 - 0.055;
    const wallZ = depth / 2 - 0.055;

    for (const xSign of [-1, 1]) {
        const x = xSign * wallX;
        addBox(parent, 0.11, 0.18, depth - 0.7, x, 4.55, 0, steelMaterial);
        addBox(parent, 0.11, 0.14, depth - 0.7, x, 0.78, 0, darkSteelMaterial);
        for (const z of [-depth * 0.34, 0, depth * 0.34]) {
            addBox(parent, 0.11, height - 0.7, 0.28, x, height / 2, z, edgeMaterial);
        }
        const pipe = new THREE.Mesh(cylinderGeometry(0.07, depth - 1.5, 10), steelMaterial);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(xSign * (width / 2 - 0.58), height - 0.65, 0);
        parent.add(pipe);
    }

    for (const zSign of [-1, 1]) {
        const z = zSign * wallZ;
        addBox(parent, width - 0.55, 0.15, 0.11, 0, 4.55, z, steelMaterial);
        for (const x of [-width * 0.34, width * 0.34]) {
            addBox(parent, 0.26, height - 0.7, 0.11, x, height / 2, z, edgeMaterial);
        }
        if (doorZ.includes(zSign * (depth / 2 - 0.3)) || doorZ.some(value => Math.abs(value - z) < 0.45)) {
            for (const x of [-1.9, 1.9]) {
                addBox(parent, 0.18, 3.65, 0.32, x, 1.82, zSign * (depth / 2 - 0.25), edgeMaterial);
            }
            addBox(parent, 4.0, 0.2, 0.32, 0, 3.62, zSign * (depth / 2 - 0.25), steelMaterial);
        }
    }

    const duct = addBox(
        parent,
        1.05,
        0.38,
        Math.max(3, depth - 2),
        0,
        height - 0.43,
        0,
        darkSteelMaterial
    );
    duct.userData.environmentDuct = true;
    for (let z = -depth / 2 + 1.6; z < depth / 2 - 1.2; z += 3.2) {
        addBox(parent, width - 3.6, 0.035, 0.52, 0, 0.018, z, steelMaterial);
        addBox(parent, 0.055, 0.045, 0.52, -1.65, 0.04, z, emergencyMaterial);
        addBox(parent, 0.055, 0.045, 0.52, 1.65, 0.04, z, emergencyMaterial);
    }

    const sign = makeWallSign(title, '#' + accent.toString(16).padStart(6, '0'));
    sign.position.set(0, 3.92, -wallZ + 0.16);
    parent.add(sign);
    const restrictedSign = makeWallSign('RESTRICTED ACCESS // CLEARANCE REQUIRED', '#bd4548');
    restrictedSign.scale.set(1.65, 0.52, 1);
    restrictedSign.position.set(width / 2 - 0.23, 3.05, 0);
    restrictedSign.rotation.y = -Math.PI / 2;
    parent.add(restrictedSign);
    lights.push(addEmergencyFixture(parent, -4.7, 4.45, accent));
    lights.push(addEmergencyFixture(parent, 4.7, -4.45, accent));
    return lights;
}

export function dressBunkerCorridor(parent, {
    width = 12,
    height = 5,
    startZ = 7,
    endZ = -63,
    dividerZ = [],
    roomLabels = [],
    accent = 0xff3a42
}) {
    const lights = [];
    const length = startZ - endZ;
    for (const xSign of [-1, 1]) {
        const x = xSign * (width / 2 - 0.055);
        addBox(parent, 0.11, 0.2, length - 1, x, height - 0.4, (startZ + endZ) / 2, steelMaterial);
        addBox(parent, 0.12, 0.12, length - 1, x, 0.78, (startZ + endZ) / 2, darkSteelMaterial);
        const pipe = new THREE.Mesh(cylinderGeometry(0.08, length - 2, 10), steelMaterial);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(xSign * (width / 2 - 0.58), height - 0.68, (startZ + endZ) / 2);
        parent.add(pipe);
        const vent = addBox(parent, 0.52, 0.42, length - 2, xSign * (width / 2 - 1.15), height - 0.42, (startZ + endZ) / 2, darkSteelMaterial);
        vent.userData.environmentDuct = true;
    }

    for (const z of dividerZ) {
        addBox(parent, 0.2, height - 0.6, 0.18, -5.72, height / 2, z, edgeMaterial);
        addBox(parent, 0.2, height - 0.6, 0.18, 5.72, height / 2, z, edgeMaterial);
        addBox(parent, 3.55, 0.22, 0.42, 0, 3.55, z, steelMaterial);
        addBox(parent, 3.3, 0.06, 0.55, 0, 0.04, z, emergencyMaterial);
    }

    roomLabels.forEach(({ text, z }, index) => {
        const sign = makeWallSign(text, index === 2 || index === 3 ? '#5ba9d5' : '#c64b4d');
        sign.position.set(-width / 2 + 0.22, 3.55, z);
        sign.rotation.y = Math.PI / 2;
        parent.add(sign);
    });

    for (let z = startZ - 3; z > endZ + 1; z -= 14) {
        lights.push(addEmergencyFixture(parent, 0, z, accent));
    }
    return lights;
}
