export type Effect = 'shot' | 'hit' | 'break' | 'loss' | 'heavy' | 'reward' | 'blast' | 'shatter';
export function prepareEffect(ctx: AudioContext, name: Effect): AudioBuffer | undefined;
export function playEffect(
  ctx: AudioContext | null,
  output: AudioNode | null,
  name: Effect,
  voices: Set<AudioScheduledSourceNode>,
): void;
