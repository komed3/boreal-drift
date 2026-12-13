import * as THREE from 'three';

import type { NormalizedPointer, SeedContext } from '@/src/shared/types';
import { getGlideCorridorCenterX, getTerrainHeight } from '@/src/world/terrainMath';


const FORWARD_GLIDE_SPEED = 2.65;
const CAMERA_EYE_HEIGHT = 3.55;
const BASE_PITCH_RADIANS = 0.085;
const MAX_YAW_RADIANS = 0.44;
const MAX_PITCH_OFFSET_RADIANS = 0.24;

// Reusable scratch vector to keep per-frame updates allocation-free
const _lookTarget = new THREE.Vector3();


/**
 * Drives a slow, meditative forward drift through the forest glade while letting
 * the camera gaze softly follow the pointer with frame-rate-independent damping.
 */
export class CameraGlideController {
  private travelZ = 0;
  private smoothedX = 0;
  private smoothedY = 4;
  private currentYaw = 0;
  private currentPitch = BASE_PITCH_RADIANS;
  private targetPointer: NormalizedPointer = { x: 0, y: 0 };

  constructor( initialSeed: SeedContext ) {
    this.resetToSeed( initialSeed );
  }

  public resetToSeed( seedContext: SeedContext ): void {
    this.travelZ = 0;
    this.smoothedX = getGlideCorridorCenterX( seedContext, 0 );
    this.smoothedY = getTerrainHeight( seedContext, this.smoothedX, 0 ) + CAMERA_EYE_HEIGHT;
  }

  public setPointer( pointer: NormalizedPointer ): void {
    this.targetPointer = {
      x: THREE.MathUtils.clamp( pointer.x, -1, 1 ),
      y: THREE.MathUtils.clamp( pointer.y, -1, 1 ),
    };
  }

  /**
   * Advances camera position along the corridor and smoothly interpolates mouse gaze offsets.
   */
  public update(
    camera: THREE.PerspectiveCamera,
    seedContext: SeedContext,
    deltaSeconds: number,
  ): void {
    const dt = Math.min( deltaSeconds, 0.12 );
    this.travelZ -= FORWARD_GLIDE_SPEED * dt;

    const targetX = getGlideCorridorCenterX( seedContext, this.travelZ );
    const groundY = getTerrainHeight( seedContext, targetX, this.travelZ );
    const targetY = groundY + CAMERA_EYE_HEIGHT;

    this.smoothedX = THREE.MathUtils.damp( this.smoothedX, targetX, 2.2, dt );
    this.smoothedY = THREE.MathUtils.damp( this.smoothedY, targetY, 2.6, dt );

    // Gentle passive gaze drift following the cursor without manual steering control
    const desiredYaw = -this.targetPointer.x * MAX_YAW_RADIANS;
    const desiredPitch = BASE_PITCH_RADIANS - this.targetPointer.y * MAX_PITCH_OFFSET_RADIANS;

    this.currentYaw = THREE.MathUtils.damp( this.currentYaw, desiredYaw, 2.8, dt );
    this.currentPitch = THREE.MathUtils.damp( this.currentPitch, desiredPitch, 2.8, dt );

    camera.position.set( this.smoothedX, this.smoothedY, this.travelZ );

    const lookDist = 24;
    const cosPitch = Math.cos( this.currentPitch );
    const dirX = Math.sin( this.currentYaw ) * cosPitch;
    const dirY = Math.sin( this.currentPitch );
    const dirZ = -Math.cos( this.currentYaw ) * cosPitch;

    _lookTarget.set(
      this.smoothedX + dirX * lookDist,
      this.smoothedY + dirY * lookDist,
      this.travelZ + dirZ * lookDist,
    );
    camera.lookAt( _lookTarget );
  }

  public getTravelZ(): number {
    return this.travelZ;
  }
}
