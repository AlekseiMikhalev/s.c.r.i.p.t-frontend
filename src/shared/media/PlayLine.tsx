import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './PlayLine.module.css';

interface PlayLineProps {
  /** What is said, used as the speech-synthesis fallback when there is no recording. */
  text: string;
  /** BCP 47 language of `text`. */
  lang: string;
  audioUrl: string | null;
  /** Accessible name, e.g. "Play Alba's line". */
  label: string;
  className?: string;
}

/**
 * Plays a character's line: the recorded audio from the API, or the browser's speech synthesis
 * when no recording exists yet (mock backend, new content).
 */
export function PlayLine({ text, lang, audioUrl, label, className }: PlayLineProps) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(
    () => () => {
      audioRef.current?.pause();
      if (canSpeak) window.speechSynthesis.cancel();
    },
    [canSpeak],
  );

  const stop = () => {
    audioRef.current?.pause();
    if (canSpeak) window.speechSynthesis.cancel();
    setPlaying(false);
  };

  const play = () => {
    if (audioUrl) {
      const audio = (audioRef.current ??= new Audio(audioUrl));
      audio.onended = () => {
        setPlaying(false);
      };
      audio.currentTime = 0;
      void audio.play();
    } else if (canSpeak) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.onend = () => {
        setPlaying(false);
      };
      window.speechSynthesis.speak(utterance);
    } else {
      return;
    }
    setPlaying(true);
  };

  return (
    <button
      type="button"
      className={`${styles.button} ${className ?? ''}`}
      aria-label={label}
      aria-pressed={playing}
      disabled={!audioUrl && !canSpeak}
      onClick={playing ? stop : play}
    >
      {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
    </button>
  );
}
