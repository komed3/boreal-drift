export interface SeedContext {
  readonly rawSeed: string;
  readonly numericSeed: number;
  readonly noiseOffsetX: number;
  readonly noiseOffsetZ: number;
}

export interface TreePlacement {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  readonly rotationY: number;
  readonly leanX: number;
  readonly leanZ: number;
  readonly variantIndex: number;
  readonly tintFactor: number;
}

export interface BoulderPlacement {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly scaleZ: number;
  readonly rotationY: number;
  readonly rotationZ: number;
}

export interface ChunkScatterData {
  readonly trees: readonly TreePlacement[];
  readonly boulders: readonly BoulderPlacement[];
}

export interface RgbTuple {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export interface CelestialPalette {
  /** Normalized cycle phase in [0, 1): 0 = midnight, 0.25 = dawn, 0.5 = noon, 0.75 = dusk. */
  readonly phase: number;
  /** Sun elevation angle in radians (-PI/2 to +PI/2). */
  readonly sunElevation: number;
  /** Normalized directional light vector (sun by day, moon by night). */
  readonly keyLightDirection: readonly [ number, number, number ];
  readonly keyLightColor: RgbTuple;
  readonly keyLightIntensity: number;
  readonly hemiSkyColor: RgbTuple;
  readonly hemiGroundColor: RgbTuple;
  readonly hemiIntensity: number;
  readonly environmentIntensity: number;
  readonly skyZenithColor: RgbTuple;
  readonly skyHorizonColor: RgbTuple;
  readonly fogColor: RgbTuple;
  readonly fogDensity: number;
  /** Aurora visibility factor in [0, 1], peaking smoothly during deep night. */
  readonly auroraStrength: number;
  /** Starfield opacity factor in [0, 1]. */
  readonly starStrength: number;
  /** Ambient snowflake brightness multiplier in [0, 1]. */
  readonly snowBrightness: number;
  /** Sun/moon disc glow tint used in the sky dome shader. */
  readonly celestialGlowColor: RgbTuple;
}

export interface NormalizedPointer {
  readonly x: number;
  readonly y: number;
}

export interface TreeVariantGeometries {
  readonly trunk: THREE.BufferGeometry;
  readonly foliage: THREE.BufferGeometry;
  readonly snowCap: THREE.BufferGeometry;
}

export interface ForestAssetLibrary {
  readonly treeVariants: readonly TreeVariantGeometries[];
  readonly boulderBody: THREE.BufferGeometry;
  readonly boulderSnow: THREE.BufferGeometry;
  readonly trunkMaterial: THREE.MeshStandardMaterial;
  readonly foliageMaterial: THREE.MeshStandardMaterial;
  readonly snowCapMaterial: THREE.MeshStandardMaterial;
  readonly boulderMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface ForestChunkSlot {
  chunkIndexZ: number;
  readonly group: THREE.Group;
  readonly terrainMesh: THREE.Mesh;
  readonly terrainGeometry: THREE.BufferGeometry;
  readonly trunkMeshes: readonly THREE.InstancedMesh[];
  readonly foliageMeshes: readonly THREE.InstancedMesh[];
  readonly snowCapMeshes: readonly THREE.InstancedMesh[];
  readonly boulderBodyMesh: THREE.InstancedMesh;
  readonly boulderSnowMesh: THREE.InstancedMesh;
}

export interface RendererBundle {
  readonly renderer: THREE.WebGLRenderer;
  readonly isSoftwareGl: boolean;
  readonly pixelRatio: number;
  readonly maxAnisotropy: number;
}

export interface RibbonEntry {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  readonly baseOffset: THREE.Vector3;
}

export interface KeyframeStop {
  readonly phase: number;
  readonly skyZenith: RgbTuple;
  readonly skyHorizon: RgbTuple;
  readonly fog: RgbTuple;
  readonly fogDensity: number;
  readonly keyLight: RgbTuple;
  readonly keyIntensity: number;
  readonly hemiSky: RgbTuple;
  readonly hemiGround: RgbTuple;
  readonly hemiIntensity: number;
  readonly environmentIntensity: number;
  readonly celestialGlow: RgbTuple;
  readonly auroraStrength: number;
  readonly starStrength: number;
  readonly snowBrightness: number;
}
