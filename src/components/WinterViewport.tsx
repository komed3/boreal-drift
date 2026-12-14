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


  useEffect( () => {
    const container = containerRef.current;
    if ( ! container ) return undefined;

    const engine = new WinterSceneEngine( container, initialSeedRef.current );
    engineRef.current = engine;

    const handlePointerMove = ( e: PointerEvent ): void => {
      const width = window.innerWidth || 1, height = window.innerHeight || 1;
      const normX = ( e.clientX / width ) * 2 - 1, normY = ( e.clientY / height ) * 2 - 1;
      engine.setPointer( { x: normX, y: normY } );
    };

    const handlePointerLeave = (): void => engine.setPointer( { x: 0, y: 0 } );
    window.addEventListener( 'pointermove', handlePointerMove, { passive: true } );
    document.addEventListener( 'pointerleave', handlePointerLeave );

    return (): void => {
      window.removeEventListener( 'pointermove', handlePointerMove );
      document.removeEventListener( 'pointerleave', handlePointerLeave );
      engine.dispose();
      engineRef.current = null;
    };
  }, [] );

  useEffect( () => { if ( engineRef.current ) engineRef.current.setSeed( seed ) }, [ seed ] );


  return (
    <div
      ref= { containerRef }
      data-testid= 'winter-viewport'
      className= 'fixed inset-0 size-full overflow-hidden cursor-none'
    />
  );
}
