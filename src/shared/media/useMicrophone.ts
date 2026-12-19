import { useCallback, useEffect, useRef, useState } from 'react';

export type MicrophoneState =
  | { status: 'idle' }
  | { status: 'requesting' }
  | { status: 'recording'; startedAt: number }
  | { status: 'denied' }
  | { status: 'unsupported' }
  | { status: 'error' };

function isSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'mediaDevices' in navigator &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  );
}

/**
 * Records one answer from the microphone. Permission is only requested from `start()` (a user
 * action). Tracks are always stopped when recording ends or the component unmounts, so the
 * browser's recording indicator never outlives the screen. Audio stays in memory: the caller
 * uploads the returned Blob and drops it.
 */
export function useMicrophone() {
  const [state, setState] = useState<MicrophoneState>(() =>
    isSupported() ? { status: 'idle' } : { status: 'unsupported' },
  );
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const resolveRef = useRef<((audio: Blob) => void) | null>(null);

  const release = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });
    streamRef.current = null;
    recorderRef.current = null;
  }, []);

  useEffect(() => release, [release]);

  const start = useCallback(async () => {
    if (!isSupported()) {
      setState({ status: 'unsupported' });
      return;
    }
    setState({ status: 'requesting' });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.addEventListener('dataavailable', (event) => {
        chunks.push(event.data);
      });
      recorder.addEventListener('stop', () => {
        release();
        resolveRef.current?.(new Blob(chunks, { type: recorder.mimeType }));
        resolveRef.current = null;
      });
      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.start();
      setState({ status: 'recording', startedAt: Date.now() });
    } catch (error) {
      release();
      const denied = error instanceof DOMException && error.name === 'NotAllowedError';
      setState({ status: denied ? 'denied' : 'error' });
    }
  }, [release]);

  /** Stops recording and resolves with the captured audio. */
  const stop = useCallback(
    () =>
      new Promise<Blob>((resolve, reject) => {
        const recorder = recorderRef.current;
        if (recorder?.state !== 'recording') {
          reject(new Error('Not recording'));
          return;
        }
        resolveRef.current = resolve;
        setState({ status: 'idle' });
        recorder.stop();
      }),
    [],
  );

  return { state, start, stop };
}
