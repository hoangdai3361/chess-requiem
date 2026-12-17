import { AnimeHeroId, VfxOverlay } from './types';

export type AnimeMoveAudioKind =
  | 'saitama_dash'
  | 'saitama_normal_punch'
  | 'gojo_move'
  | 'gojo_capture'
  | 'sukuna_move'
  | 'sukuna_capture'
  | 'dio_timeskip'
  | 'dio_capture'
  | 'king_crimson_move'
  | 'king_crimson_capture'
  | 'levy_explosion';

export interface AnimeMoveVfxPlan {
  vfxKind: VfxOverlay['kind'] | null;
  durationMs: number;
  screenShake: boolean;
  dioTimeSkipScreen: boolean;
  dioTimeSkipDurationMs: number;
  instantTeleport: boolean;
  audioKind: AnimeMoveAudioKind;
}

export interface AnimeMoveVfxOptions {
  isTimeStopped?: boolean;
  awakened?: boolean;
}

/**
 * Pure, deterministic routing table for anime hero regular moves & captures.
 * - Keeps Saitama's existing Sonic Dash / Normal Punch timing untouched.
 * - Keeps Gojo and Sukuna's moving & capturing VFX.
 * - Disables DIO's Time Skip moving animation & SFX during Za Warudo Time Stop.
 * - Routes DIO captures exclusively to MUDA capture VFX + MUDA SFX (disabling moving Time Skip SFX).
 */
export function getAnimeMoveVfxPlan(
  heroId: AnimeHeroId | undefined,
  isCapture: boolean,
  options: AnimeMoveVfxOptions = {}
): AnimeMoveVfxPlan | null {
  if (!heroId) return null;
  const isTimeStopped = Boolean(options.isTimeStopped);

  switch (heroId) {
    case 'saitama':
      return isCapture
        ? {
            vfxKind: 'saitama_normal_punch',
            durationMs: 620,
            screenShake: true,
            dioTimeSkipScreen: false,
            dioTimeSkipDurationMs: 0,
            instantTeleport: false,
            audioKind: 'saitama_normal_punch',
          }
        : {
            vfxKind: 'saitama_dash',
            durationMs: 420,
            screenShake: false,
            dioTimeSkipScreen: false,
            dioTimeSkipDurationMs: 0,
            instantTeleport: false,
            audioKind: 'saitama_dash',
          };

    case 'gojo':
      return isCapture
        ? {
            vfxKind: 'gojo_capture',
            durationMs: 640,
            screenShake: true,
            dioTimeSkipScreen: false,
            dioTimeSkipDurationMs: 0,
            instantTeleport: false,
            audioKind: 'gojo_capture',
          }
        : {
            vfxKind: 'gojo_move',
            durationMs: 460,
            screenShake: false,
            dioTimeSkipScreen: false,
            dioTimeSkipDurationMs: 0,
            instantTeleport: false,
            audioKind: 'gojo_move',
          };

    case 'sukuna':
      return isCapture
        ? {
            vfxKind: 'sukuna_capture',
            durationMs: 640,
            screenShake: true,
            dioTimeSkipScreen: false,
            dioTimeSkipDurationMs: 0,
            instantTeleport: false,
            audioKind: 'sukuna_capture',
          }
        : {
            vfxKind: 'sukuna_move',
            durationMs: 450,
            screenShake: false,
            dioTimeSkipScreen: false,
            dioTimeSkipDurationMs: 0,
            instantTeleport: false,
            audioKind: 'sukuna_move',
          };

    case 'dio':
    case 'jotaro':
      if (isCapture) {
        return {
          vfxKind: 'dio_capture',
          durationMs: 680,
          screenShake: true,
          dioTimeSkipScreen: !isTimeStopped,
          dioTimeSkipDurationMs: isTimeStopped ? 0 : 400,
          instantTeleport: !isTimeStopped,
          audioKind: 'dio_capture',
        };
      }
      if (isTimeStopped) {
        return null;
      }
      return {
        vfxKind: 'dio_timeskip_move',
        durationMs: 560,
        screenShake: false,
        dioTimeSkipScreen: true,
        dioTimeSkipDurationMs: 400,
        instantTeleport: true,
        audioKind: 'dio_timeskip',
      };

    case 'king_crimson':
      if (isCapture) {
        return {
          vfxKind: 'king_crimson_capture',
          durationMs: 680,
          screenShake: true,
          dioTimeSkipScreen: false,
          dioTimeSkipDurationMs: 0,
          instantTeleport: true,
          audioKind: 'king_crimson_capture',
        };
      }
      return {
        vfxKind: 'king_crimson_move',
        durationMs: 560,
        screenShake: false,
        dioTimeSkipScreen: false,
        dioTimeSkipDurationMs: 0,
        instantTeleport: true,
        audioKind: 'king_crimson_move',
      };

    case 'levy_gotham':
      if (isCapture && options.awakened) {
        return {
          vfxKind: 'levy_capture_explosion',
          durationMs: 1050,
          screenShake: true,
          dioTimeSkipScreen: false,
          dioTimeSkipDurationMs: 0,
          instantTeleport: false,
          audioKind: 'levy_explosion',
        };
      }
      return null;
  }
}

export function isInstantTeleportHero(
  heroId: AnimeHeroId | undefined,
  isTimeStopped = false
): boolean {
  if (heroId === 'king_crimson') return true;
  return (heroId === 'dio' || heroId === 'jotaro') && !isTimeStopped;
}
