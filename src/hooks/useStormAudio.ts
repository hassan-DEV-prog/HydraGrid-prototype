import { useCallback, useEffect, useState } from 'react';
import { stormAudio } from '../audio/StormAudioEngine';
import type { RainfallLevel } from '../lib/types';

export function useStormAudio(rainfall: RainfallLevel, running: boolean) {
  const [unlocked, setUnlocked] = useState(stormAudio.isUnlocked());
  const [unlocking, setUnlocking] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [volume, setVolumeState] = useState(0.8);

  // Push the latest storm state to the audio engine on every change. Before
  // unlock this is a no-op inside the engine; after unlock it drives the
  // smooth rain-gain ramp and re-arms the thunder scheduler.
  useEffect(() => {
    stormAudio.setStormState(rainfall, running);
  }, [rainfall, running]);

  const unlock = useCallback(async () => {
    if (stormAudio.isUnlocked() || unlocking) return;
    setUnlocking(true);
    try {
      await stormAudio.unlock();
      setUnlocked(true);
    } finally {
      setUnlocking(false);
    }
  }, [unlocking]);

  const setMuted = useCallback((next: boolean) => {
    setMutedState(next);
    stormAudio.setMuted(next);
  }, []);

  const setVolume = useCallback((next: number) => {
    setVolumeState(next);
    stormAudio.setVolume(next);
    if (next > 0 && muted) {
      setMutedState(false);
      stormAudio.setMuted(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muted]);

  return { unlocked, unlocking, muted, setMuted, volume, setVolume, unlock };
}
