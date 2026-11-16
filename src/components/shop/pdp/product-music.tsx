"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { IconButton } from "@/components/ui/icon-button";

/** Ses düzeyi (0–1): ziyaretçi duyar ama rahatsız olmaz. */
const MUSIC_VOLUME = 0.25;

type ProductMusicProps = {
  src: string;
};

/**
 * Sayfa açılınca müziği çalmayı dener; tarayıcı engellerse ilk dokunuş/tıklama/tuşta başlar.
 * Kullanıcı düğmeyle kapatırsa bir daha kendiliğinden başlamaz. Sayfadan çıkınca durur.
 */
export function ProductMusic({ src }: ProductMusicProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const userStoppedRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return false;
    try {
      await audio.play();
      return true;
    } catch {
      return false; // otomatik oynatma engellendi
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = MUSIC_VOLUME;

    const events = ["pointerdown", "keydown", "touchstart"] as const;
    const removeGestureListeners = () => {
      for (const name of events) window.removeEventListener(name, onGesture);
    };
    function onGesture() {
      if (userStoppedRef.current) return;
      void play().then((ok) => {
        if (ok) removeGestureListeners();
      });
    }

    void play().then((ok) => {
      if (!ok) for (const name of events) window.addEventListener(name, onGesture, { passive: true });
    });

    return () => {
      removeGestureListeners();
      audio.pause();
    };
  }, [play]);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      userStoppedRef.current = false;
      void play();
    } else {
      userStoppedRef.current = true;
      audio.pause();
    }
  }

  return (
    <>
      <audio
        ref={audioRef}
        src={src}
        loop
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <IconButton
        variant="round"
        aria-label={playing ? "Müziği durdur" : "Müziği başlat"}
        aria-pressed={playing}
        onClick={toggle}
        className="fixed bottom-20 left-4 z-(--z-header) border border-header-line lg:bottom-4"
      >
        <Icon name={playing ? "volume" : "volume-off"} />
      </IconButton>
    </>
  );
}
