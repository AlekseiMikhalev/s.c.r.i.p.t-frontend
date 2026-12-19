import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMicrophone } from './useMicrophone';

class FakeRecorder extends EventTarget {
  static instances: FakeRecorder[] = [];
  state: 'inactive' | 'recording' = 'inactive';
  mimeType = 'audio/webm';
  constructor() {
    super();
    FakeRecorder.instances.push(this);
  }
  start() {
    this.state = 'recording';
  }
  stop() {
    this.state = 'inactive';
    const data = new Event('dataavailable') as Event & { data: Blob };
    data.data = new Blob(['voice'], { type: this.mimeType });
    this.dispatchEvent(data);
    this.dispatchEvent(new Event('stop'));
  }
}

function stubMedia(getUserMedia: () => Promise<unknown>) {
  vi.stubGlobal('MediaRecorder', FakeRecorder);
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn(getUserMedia) },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'mediaDevices');
  FakeRecorder.instances = [];
});

describe('useMicrophone', () => {
  it('reports browsers that cannot record', () => {
    const { result } = renderHook(() => useMicrophone());
    expect(result.current.state.status).toBe('unsupported');
  });

  it('records, returns the audio and releases the microphone', async () => {
    const track = { stop: vi.fn() };
    stubMedia(() => Promise.resolve({ getTracks: () => [track] }));
    const { result } = renderHook(() => useMicrophone());
    expect(result.current.state.status).toBe('idle');

    await act(() => result.current.start());
    expect(result.current.state.status).toBe('recording');

    let audio: Blob | undefined;
    await act(async () => {
      audio = await result.current.stop();
    });
    expect(audio?.type).toBe('audio/webm');
    expect(await audio?.text()).toBe('voice');
    expect(track.stop).toHaveBeenCalled();
    expect(result.current.state.status).toBe('idle');
  });

  it('stops the tracks when the screen goes away mid-recording', async () => {
    const track = { stop: vi.fn() };
    stubMedia(() => Promise.resolve({ getTracks: () => [track] }));
    const { result, unmount } = renderHook(() => useMicrophone());

    await act(() => result.current.start());
    unmount();

    expect(track.stop).toHaveBeenCalled();
  });

  it('tells a refused permission apart from other failures', async () => {
    stubMedia(() => Promise.reject(new DOMException('no', 'NotAllowedError')));
    const denied = renderHook(() => useMicrophone());
    await act(() => denied.result.current.start());
    expect(denied.result.current.state.status).toBe('denied');

    stubMedia(() => Promise.reject(new DOMException('busy', 'NotReadableError')));
    const failed = renderHook(() => useMicrophone());
    await act(() => failed.result.current.start());
    expect(failed.result.current.state.status).toBe('error');
  });

  it('rejects stop() when nothing is recording', async () => {
    stubMedia(() => Promise.resolve({ getTracks: () => [] }));
    const { result } = renderHook(() => useMicrophone());
    await expect(result.current.stop()).rejects.toThrow('Not recording');
  });
});
