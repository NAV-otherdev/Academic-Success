import * as THREE from 'three';
import { Movement } from './Movement.js';

const PITCH_LIMIT = Math.PI / 2 - 0.02;
const TWO_PI = Math.PI * 2;

/**
 * First-person player: camera orientation, collision capsule, movement.
 */
export class Player {
  constructor({ camera, scene, settings }) {
    this.camera = camera;
    this.scene = scene;
    this.settings = settings;

    // Collision volume
    this.height = 1.8;
    this.eyeHeight = 1.65;
    this.radius = 0.35;

    // Transform
    this.spawnPosition = new THREE.Vector3(0, 0, 6);
    this.position = this.spawnPosition.clone();
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;

    // Look
    this.baseSensitivity = 0.0022;

    // Movement
    this.movement = new Movement();
    this.grounded = true;
    this.speed = 0;
    this.state = 'IDLE';

    // Reusable objects (no allocation in the loop)
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._input = { forward: 0, strafe: 0, sprint: false, jump: false };

    // Debug collision visualization
    this.capsule = this._createCapsuleMesh();
    this.capsule.visible = false;
    scene.add(this.capsule);

    this.syncCamera();
  }

  _createCapsuleMesh() {
    const length = Math.max(0.01, this.height - this.radius * 2);
    const geometry = new THREE.CapsuleGeometry(this.radius, length, 6, 12);
    const material = new THREE.MeshBasicMaterial({
      color: 0x4fd1c5,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
      depthTest: true
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'PlayerCollisionCapsule';
    return mesh;
  }

  /**
   * @param {number} dt
   * @param {import('./Controls.js').Controls} controls
   */
  update(dt, controls) {
    // ---------- Look ----------
    const sensitivity = this.baseSensitivity * this.settings.get('mouseSensitivity');
    const delta = controls.consumeMouseDelta();

    this.yaw -= delta.x * sensitivity;
    this.pitch -= delta.y * sensitivity;

    if (this.pitch > PITCH_LIMIT) this.pitch = PITCH_LIMIT;
    else if (this.pitch < -PITCH_LIMIT) this.pitch = -PITCH_LIMIT;

    if (this.yaw > Math.PI) this.yaw -= TWO_PI;
    else if (this.yaw < -Math.PI) this.yaw += TWO_PI;

    // ---------- Movement ----------
    this._input.forward =
      (controls.forward ? 1 : 0) - (controls.backward ? 1 : 0);
    this._input.strafe = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
    this._input.sprint = controls.sprinting;
    this._input.jump = controls.consumeJump();

    this.speed = this.movement.update(this.position, this.yaw, dt, this._input);
    this.grounded = this.movement.grounded;
    this.velocity.copy(this.movement.velocity);

    // ---------- State ----------
    if (!this.grounded) {
      this.state = 'AIRBORNE';
    } else if (this.speed > this.movement.walkSpeed + 0.5) {
      this.state = 'SPRINTING';
    } else if (this.speed > 0.15) {
      this.state = 'WALKING';
    } else {
      this.state = 'IDLE';
    }
  }

  syncCamera() {
    this.camera.position.set(
      this.position.x,
      this.position.y + this.eyeHeight,
      this.position.z
    );
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this._euler);

    if (this.capsule.visible) {
      this.capsule.position.set(
        this.position.x,
        this.position.y + this.height * 0.5,
        this.position.z
      );
    }
  }

  setCollisionVisible(visible) {
    this.capsule.visible = visible;
    if (visible) this.syncCamera();
  }

  teleport(x, y, z) {
    this.position.set(x, Math.max(0, y), z);
    this.movement.reset();
    this.velocity.set(0, 0, 0);
    this.syncCamera();
  }

  reset() {
    this.position.copy(this.spawnPosition);
    this.yaw = 0;
    this.pitch = 0;
    this.speed = 0;
    this.state = 'IDLE';
    this.movement.reset();
    this.velocity.set(0, 0, 0);
    this.syncCamera();
  }

  dispose() {
    this.scene.remove(this.capsule);
    this.capsule.geometry.dispose();
    this.capsule.material.dispose();
  }
}