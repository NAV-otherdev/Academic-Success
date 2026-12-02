import * as THREE from 'three';
import { Lighting } from './Lighting.js';

const GROUND_SIZE = 500;
const GROUND_REPEAT = 50;
const SKY_RADIUS = 900;
const FOG_COLOR = 0x6d8299;

const QUALITY_FOG = {
  low: { near: 35, far: 170 },
  medium: { near: 45, far: 240 },
  high: { near: 55, far: 320 }
};

function createGroundTexture(renderer) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base
  ctx.fillStyle = '#28323d';
  ctx.fillRect(0, 0, size, size);

  // Minor grid (4x4 cells per tile)
  ctx.strokeStyle = '#313d4a';
  ctx.lineWidth = 2;
  const cell = size / 4;
  for (let i = 0; i <= 4; i += 1) {
    const p = i * cell;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major border
  ctx.strokeStyle = '#3d4d5e';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(GROUND_REPEAT, GROUND_REPEAT);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function createSky() {
  const geometry = new THREE.SphereGeometry(SKY_RADIUS, 24, 16);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x16202e) },
      bottomColor: { value: new THREE.Color(0x6d8299) },
      offset: { value: 60.0 },
      exponent: { value: 0.8 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
        float f = pow(max(h, 0.0), exponent);
        gl_FragColor = vec4(mix(bottomColor, topColor, f), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Sky';
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Minimal test environment: infinite-looking ground, gradient sky,
 * lighting, optional fog and debug helpers.
 */
export class World {
  constructor(scene, renderer, settings) {
    this.scene = scene;
    this.renderer = renderer;
    this.settings = settings;

    this.group = new THREE.Group();
    this.group.name = 'World';
    scene.add(this.group);

    // ---------- Sky ----------
    this.sky = createSky();
    this.group.add(this.sky);

    // ---------- Ground ----------
    this.groundTexture = createGroundTexture(renderer);
    this.groundMaterial = new THREE.MeshStandardMaterial({
      map: this.groundTexture,
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0
    });
    this.groundGeometry = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
    this.ground = new THREE.Mesh(this.groundGeometry, this.groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.name = 'Ground';
    this.group.add(this.ground);

    // ---------- Lighting ----------
    this.lighting = new Lighting(scene);

    // ---------- Debug helpers ----------
    this.axes = new THREE.AxesHelper(5);
    this.axes.position.y = 0.02;
    this.axes.visible = false;

    this.gridHelper = new THREE.GridHelper(200, 200, 0x4fd1c5, 0x22303c);
    this.gridHelper.position.y = 0.02;
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.45;
    this.gridHelper.visible = false;

    this.group.add(this.axes, this.gridHelper);

    // ---------- Fog ----------
    this.fogColor = new THREE.Color(FOG_COLOR);
    this.scene.fog = new THREE.Fog(FOG_COLOR, 45, 240);
    this.setQuality(settings.get('graphicsQuality'));
  }

  setQuality(quality) {
    const config = QUALITY_FOG[quality] ?? QUALITY_FOG.medium;
    this.fogNear = config.near;
    this.fogFar = config.far;
    if (this.scene.fog) {
      this.scene.fog.near = this.fogNear;
      this.scene.fog.far = this.fogFar;
    }
    this.lighting.setQuality(quality);
  }

  setFogEnabled(enabled) {
    if (enabled) {
      if (!this.scene.fog) {
        this.scene.fog = new THREE.Fog(FOG_COLOR, this.fogNear, this.fogFar);
      }
    } else {
      this.scene.fog = null;
    }
  }

  setAxesVisible(visible) {
    this.axes.visible = visible;
  }

  setGridVisible(visible) {
    this.gridHelper.visible = visible;
  }

  dispose() {
    this.scene.remove(this.group);
    this.scene.fog = null;

    this.groundGeometry.dispose();
    this.groundMaterial.dispose();
    this.groundTexture.dispose();

    this.sky.geometry.dispose();
    this.sky.material.dispose();

    this.axes.geometry.dispose();
    this.axes.material.dispose();
    this.gridHelper.geometry.dispose();
    this.gridHelper.material.dispose();

    this.lighting.dispose();
  }
}