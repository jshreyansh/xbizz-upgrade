"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Scene } from "@/types/content";
import { MasterVideoSequenceComposition } from "@/features/workspace/video-composition";
import { ChapterScrubber } from "@/features/workspace/chapter-scrubber";

/**
 * The whole film, as Preview and Publish shows it: the composition engine the
 * published review plays, with its chapters to step through.
 *
 * Shared by the video editor (Preview and Publish, Version history) and the
 * clone's "Cloned from" pop-up, so the two can never show different films.
 * The clock is the caller's: the editor stops it when an MLR review starts.
 */

export function filmChapters(sceneList: Scene[]) {
  let at = 0;
  return sceneList.map((sc) => {
    const duration = sc.duration || 10;
    const start = at;
    at += duration;
    return { ...sc, start, end: at, duration };
  });
}

/** Plays at a tenth of a second; at the end it stops and goes back to the start. */
export function useFilmClock(total: number, initial = 0) {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(initial);
  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      setTime((prev) => {
        if (prev >= total) {
          setPlaying(false);
          return 0;
        }
        return Math.min(total, +(prev + 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(interval);
  }, [playing, total]);
  return { playing, setPlaying, time, setTime };
}

export function FilmPreview({
  sceneList,
  brandName,
  portrait,
  playing,
  onPlayingChange,
  time,
  onSeek,
  frozen = false,
}: {
  sceneList: Scene[];
  brandName: string;
  portrait: boolean;
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  time: number;
  onSeek: (time: number) => void;
  /** Held still while an MLR review runs. */
  frozen?: boolean;
}) {
  const chapters = useMemo(() => filmChapters(sceneList), [sceneList]);
  const total = chapters.at(-1)?.end ?? 0;
  const active = chapters.find((c) => time >= c.start && time < c.end) ?? chapters[0];

  return (
    <div className="flex h-full items-center justify-center p-4">
      <div
        className={cn(
          "relative flex w-full flex-col justify-between overflow-hidden rounded-card bg-black shadow-on-dark ring-1 ring-white/10",
          /* Portrait fills the height and takes its width from it;
             sized by its contents it shrank to a thumbnail. */
          portrait ? "aspect-[9/16] h-full w-auto max-w-full" : "aspect-video"
        )}
      >
        <div className="absolute inset-0">
          <MasterVideoSequenceComposition
            sceneList={sceneList}
            activeScene={active}
            brandName={brandName}
            isPlaying={playing && !frozen}
            sceneTime={Math.max(0, time - (active?.start ?? 0))}
          />
        </div>
        <div className="relative z-[40] flex items-center justify-between gap-3 bg-gradient-to-b from-black/80 to-transparent p-3 text-label text-white">
          <span className="min-w-0 truncate font-extrabold">
            {active?.number}. {active?.title}
          </span>
          <span className="shrink-0 font-semibold text-white/70">
            Chapter {active?.number} of {chapters.length}
          </span>
        </div>
        <div className="relative z-[40] space-y-2.5 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-3 pt-8 text-white">
          <ChapterScrubber chapters={chapters} currentTime={time} totalDuration={total} onSeek={onSeek} />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onPlayingChange(!playing)}
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-brand text-white shadow-md transition-transform hover:bg-brand-deep active:scale-95"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause className="size-4 fill-current" /> : <Play className="ml-0.5 size-4 fill-current" />}
            </button>
            <span className="font-mono text-label font-bold tabular-nums text-white/90">
              0:{Math.floor(time).toString().padStart(2, "0")} / 0:{total}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The film with its own clock, for places outside the editor. */
export function StandaloneFilmPreview({ sceneList, brandName, portrait }: { sceneList: Scene[]; brandName: string; portrait: boolean }) {
  const total = useMemo(() => filmChapters(sceneList).at(-1)?.end ?? 0, [sceneList]);
  const clock = useFilmClock(total);
  return (
    <FilmPreview
      sceneList={sceneList}
      brandName={brandName}
      portrait={portrait}
      playing={clock.playing}
      onPlayingChange={clock.setPlaying}
      time={clock.time}
      onSeek={clock.setTime}
    />
  );
}
