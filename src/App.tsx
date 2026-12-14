import { useCallback, useState } from 'react';

import { SeedControl } from '@/src/components/SeedControl';
import { WinterViewport } from '@/src/components/WinterViewport';


function readInitialSeed () : string {
  if ( typeof window === 'undefined' ) return 'boreal-01';

  const params = new URLSearchParams( window.location.search );
  const querySeed = params.get( 'seed' )?.trim();
  return querySeed && querySeed.length > 0 ? querySeed : 'boreal-01';
}


export default function App () {
  const [ seed, setSeed ] = useState< string >( readInitialSeed );

  const handleCommitSeed = useCallback( ( nextSeed: string ) : void => {
    setSeed( nextSeed );

    const url = new URL( window.location.href );
    url.searchParams.set( 'seed', nextSeed );
    window.history.replaceState( null, '', url.toString() );
  }, [] );


  return (
    <main
      data-seed= { seed }
      className= 'relative size-full bg-[#070d18] overflow-hidden'
    >
      <WinterViewport seed= { seed } />
      <SeedControl seed= { seed } onCommitSeed= { handleCommitSeed } />
    </main>
  );
}
