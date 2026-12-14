import { useEffect, useState, type SubmitEvent } from 'react';
import { Shuffle } from 'lucide-react';

import { generateRandomSeedString } from '@/src/math/prng';


interface SeedControlProps {
  readonly seed: string;
  readonly onCommitSeed: ( nextSeed: string ) => void;
}


/**
 * Minimal, unobtrusive bottom-corner seed control allowing deterministic terrain
 * and forest regeneration without obscuring the meditative winter scene.
 */
export function SeedControl ( { seed, onCommitSeed }: SeedControlProps ) {
  const [ draftSeed, setDraftSeed ] = useState< string >( seed );


  useEffect( () => { setDraftSeed( seed ) }, [ seed ] );

  const handleSubmit = ( event: SubmitEvent< HTMLFormElement > ) : void => {
    event.preventDefault();

    const cleaned = draftSeed.trim();
    if ( cleaned.length > 0 ) onCommitSeed( cleaned );
    else setDraftSeed( seed );
  };

  const handleRandomize = () : void => {
    const next = generateRandomSeedString();
    setDraftSeed( next );
    onCommitSeed( next );
  };


  return (
    <form
      onSubmit={ handleSubmit }
      className="fixed bottom-5 left-5 z-10 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#070d18]/88 border border-white/15 text-slate-100 opacity-85 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200"
    >
      <label
        htmlFor="winter-seed-input"
        className="text-xs font-medium tracking-wide text-slate-400 shrink-0"
      >
        Seed
      </label>
      <input
        id="winter-seed-input"
        type="text"
        value={ draftSeed }
        maxLength={ 28 }
        spellCheck={ false }
        autoComplete="off"
        onChange={ ( e ) => setDraftSeed( e.target.value ) }
        onBlur={ () => {
          const cleaned = draftSeed.trim();
          if ( cleaned.length > 0 && cleaned !== seed ) {
            onCommitSeed( cleaned );
          } else if ( cleaned.length === 0 ) {
            setDraftSeed( seed );
          }
        } }
        className="w-28 bg-transparent text-xs font-mono-tabular text-slate-100 placeholder-slate-500 focus:outline-none border-b border-transparent focus:border-sky-300/60 py-0.5"
      />
      <button
        type="button"
        onClick={ handleRandomize }
        aria-label="Generate random seed"
        title="Random seed"
        className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/70 transition-colors duration-150 cursor-pointer"
      >
        <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </form>
  );
}
