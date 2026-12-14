import { CelestialPalette, KeyframeStop, RgbTuple } from '@/src/shared/types';


const CYCLE_STOPS: readonly KeyframeStop[] = [
  { // 0.00 - Deep Arctic Midnight (Aurora Peak)
    phase: 0.0,
    skyZenith: { r: 0.012, g: 0.026, b: 0.065 },
    skyHorizon: { r: 0.038, g: 0.078, b: 0.148 },
    fog: { r: 0.035, g: 0.072, b: 0.138 },
    fogDensity: 0.0112,
    keyLight: { r: 0.44, g: 0.62, b: 0.96 },
    keyIntensity: 0.42,
    hemiSky: { r: 0.11, g: 0.22, b: 0.40 },
    hemiGround: { r: 0.035, g: 0.055, b: 0.11 },
    hemiIntensity: 0.36,
    environmentIntensity: 0.16,
    celestialGlow: { r: 0.65, g: 0.82, b: 1.0 },
    auroraStrength: 1.0,
    starStrength: 1.0,
    snowBrightness: 0.56
  },

  { // 0.22 - Pre-Dawn Blue Hour
    phase: 0.22,
    skyZenith: { r: 0.042, g: 0.072, b: 0.155 },
    skyHorizon: { r: 0.20, g: 0.22, b: 0.35 },
    fog: { r: 0.16, g: 0.19, b: 0.30 },
    fogDensity: 0.0115,
    keyLight: { r: 0.72, g: 0.78, b: 0.98 },
    keyIntensity: 0.58,
    hemiSky: { r: 0.24, g: 0.31, b: 0.49 },
    hemiGround: { r: 0.09, g: 0.12, b: 0.19 },
    hemiIntensity: 0.55,
    environmentIntensity: 0.32,
    celestialGlow: { r: 0.92, g: 0.68, b: 0.72 },
    auroraStrength: 0.42,
    starStrength: 0.55,
    snowBrightness: 0.68
  },

  { // 0.31 - Rose & Amber Winter Sunrise
    phase: 0.31,
    skyZenith: { r: 0.18, g: 0.31, b: 0.52 },
    skyHorizon: { r: 0.88, g: 0.58, b: 0.48 },
    fog: { r: 0.72, g: 0.55, b: 0.54 },
    fogDensity: 0.0108,
    keyLight: { r: 1.0, g: 0.72, b: 0.52 },
    keyIntensity: 1.55,
    hemiSky: { r: 0.56, g: 0.62, b: 0.82 },
    hemiGround: { r: 0.32, g: 0.28, b: 0.35 },
    hemiIntensity: 0.92,
    environmentIntensity: 0.68,
    celestialGlow: { r: 1.0, g: 0.76, b: 0.54 },
    auroraStrength: 0.0,
    starStrength: 0.05,
    snowBrightness: 0.90
  },

  { // 0.50 - Crisp Polar Midday
    phase: 0.5,
    skyZenith: { r: 0.25, g: 0.48, b: 0.76 },
    skyHorizon: { r: 0.72, g: 0.84, b: 0.94 },
    fog: { r: 0.68, g: 0.80, b: 0.91 },
    fogDensity: 0.0095,
    keyLight: { r: 1.0, g: 0.95, b: 0.88 },
    keyIntensity: 2.05,
    hemiSky: { r: 0.68, g: 0.84, b: 0.98 },
    hemiGround: { r: 0.36, g: 0.44, b: 0.56 },
    hemiIntensity: 1.15,
    environmentIntensity: 0.85,
    celestialGlow: { r: 1.0, g: 0.97, b: 0.88 },
    auroraStrength: 0.0,
    starStrength: 0.0,
    snowBrightness: 1.0
  },

  { // 0.69 - Golden Alpenglow Sunset
    phase: 0.69,
    skyZenith: { r: 0.14, g: 0.24, b: 0.45 },
    skyHorizon: { r: 0.91, g: 0.52, b: 0.44 },
    fog: { r: 0.68, g: 0.46, b: 0.48 },
    fogDensity: 0.0112,
    keyLight: { r: 1.0, g: 0.64, b: 0.44 },
    keyIntensity: 1.45,
    hemiSky: { r: 0.50, g: 0.48, b: 0.72 },
    hemiGround: { r: 0.28, g: 0.22, b: 0.32 },
    hemiIntensity: 0.86,
    environmentIntensity: 0.60,
    celestialGlow: { r: 1.0, g: 0.62, b: 0.42 },
    auroraStrength: 0.08,
    starStrength: 0.12,
    snowBrightness: 0.86
  },

  { // 0.79 - Deep Violet Twilight
    phase: 0.79,
    skyZenith: { r: 0.032, g: 0.052, b: 0.135 },
    skyHorizon: { r: 0.15, g: 0.14, b: 0.29 },
    fog: { r: 0.11, g: 0.13, b: 0.24 },
    fogDensity: 0.0114,
    keyLight: { r: 0.56, g: 0.68, b: 0.96 },
    keyIntensity: 0.56,
    hemiSky: { r: 0.20, g: 0.26, b: 0.45 },
    hemiGround: { r: 0.07, g: 0.09, b: 0.17 },
    hemiIntensity: 0.52,
    environmentIntensity: 0.28,
    celestialGlow: { r: 0.72, g: 0.78, b: 1.0 },
    auroraStrength: 0.62,
    starStrength: 0.72,
    snowBrightness: 0.62
  },

  { // 1.00 - Wrap back to Deep Arctic Midnight
    phase: 1.0,
    skyZenith: { r: 0.012, g: 0.026, b: 0.065 },
    skyHorizon: { r: 0.038, g: 0.078, b: 0.148 },
    fog: { r: 0.035, g: 0.072, b: 0.138 },
    fogDensity: 0.0112,
    keyLight: { r: 0.44, g: 0.62, b: 0.96 },
    keyIntensity: 0.42,
    hemiSky: { r: 0.11, g: 0.22, b: 0.40 },
    hemiGround: { r: 0.035, g: 0.055, b: 0.11 },
    hemiIntensity: 0.36,
    environmentIntensity: 0.16,
    celestialGlow: { r: 0.65, g: 0.82, b: 1.0 },
    auroraStrength: 1.0,
    starStrength: 1.0,
    snowBrightness: 0.56
  }
];


const lerp = ( a: number, b: number, t: number ) : number => a + ( b - a ) * t;

const lerpRgb = ( a: RgbTuple, b: RgbTuple, t: number ) : RgbTuple => ( {
  r: lerp( a.r, b.r, t ), g: lerp( a.g, b.g, t ), b: lerp( a.b, b.b, t )
} );


/**
 * Evaluates the atmospheric palette, celestial light direction, and aurora/star visibility
 * for any normalized day-night cycle phase in [0, 1).
 */
export function evaluateDayNightCycle ( rawPhase: number ) : CelestialPalette {
  const phase = ( ( rawPhase % 1 ) + 1 ) % 1;
  let prevStop = CYCLE_STOPS[ 0 ];
  let nextStop = CYCLE_STOPS[ CYCLE_STOPS.length - 1 ];

  for ( let i = 0; i < CYCLE_STOPS.length - 1; i += 1 ) {
    const current = CYCLE_STOPS[ i ], following = CYCLE_STOPS[ i + 1 ];

    if ( phase >= current.phase && phase <= following.phase ) {
      prevStop = current, nextStop = following;
      break;
    }
  }

  const span = Math.max( 0.0001, nextStop.phase - prevStop.phase );
  const localT = ( phase - prevStop.phase ) / span;
  const smoothT = localT * localT * ( 3 - 2 * localT );

  // Compute solar elevation (-PI/2 at midnight, +PI/2 at noon) and low-angle arctic arc
  const sunAngle = ( phase - 0.25 ) * Math.PI * 2;
  const sunElevation = Math.sin( sunAngle );

  // Switch active directional shadow/key caster smoothly between sun (day) and moon (night)
  const isDay = sunElevation >= -0.08;
  const arcAngle = isDay ? sunAngle : sunAngle + Math.PI;
  const dirX = Math.cos( arcAngle ) * 0.62;
  const dirY = Math.max( 0.18, Math.abs( Math.sin( arcAngle ) ) * 0.72 + 0.14 );
  const dirZ = -0.58;
  const len = Math.sqrt( dirX * dirX + dirY * dirY + dirZ * dirZ );

  return {
    phase, sunElevation,
    keyLightDirection: [ dirX / len, dirY / len, dirZ / len ],
    keyLightColor: lerpRgb( prevStop.keyLight, nextStop.keyLight, smoothT ),
    keyLightIntensity: lerp( prevStop.keyIntensity, nextStop.keyIntensity, smoothT ),
    hemiSkyColor: lerpRgb( prevStop.hemiSky, nextStop.hemiSky, smoothT ),
    hemiGroundColor: lerpRgb( prevStop.hemiGround, nextStop.hemiGround, smoothT ),
    hemiIntensity: lerp( prevStop.hemiIntensity, nextStop.hemiIntensity, smoothT ),
    environmentIntensity: lerp( prevStop.environmentIntensity, nextStop.environmentIntensity, smoothT ),
    skyZenithColor: lerpRgb( prevStop.skyZenith, nextStop.skyZenith, smoothT ),
    skyHorizonColor: lerpRgb( prevStop.skyHorizon, nextStop.skyHorizon, smoothT ),
    fogColor: lerpRgb( prevStop.fog, nextStop.fog, smoothT ),
    fogDensity: lerp( prevStop.fogDensity, nextStop.fogDensity, smoothT ),
    auroraStrength: lerp( prevStop.auroraStrength, nextStop.auroraStrength, smoothT ),
    starStrength: lerp( prevStop.starStrength, nextStop.starStrength, smoothT ),
    snowBrightness: lerp( prevStop.snowBrightness, nextStop.snowBrightness, smoothT ),
    celestialGlowColor: lerpRgb( prevStop.celestialGlow, nextStop.celestialGlow, smoothT )
  };
}
