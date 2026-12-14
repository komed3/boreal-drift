import { useEffect, useRef } from 'react';

import { WinterSceneEngine } from '@/src/engine/winterSceneEngine';


interface WinterViewportProps {
  readonly seed: string;
}


/**
 * Isolated WebGL canvas host that mounts the Three.js scene once and forwards
 * seed updates and passive pointer gaze coordinates without recreating the renderer.
 */
export function WinterViewport ( { seed }: WinterViewportProps ) {
  const containerRef = useRef< HTMLDivElement | null >( null );
  const engineRef = useRef< WinterSceneEngine | null >( null );
  const initialSeedRef = useRef< string >( seed );
}
