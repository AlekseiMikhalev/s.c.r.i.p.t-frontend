import type { Episode, ShowDetail } from '../api/schemas';

export interface NextEpisode {
  seasonNumber: number;
  episode: Episode;
  /** `continue` when the learner is part-way through it. */
  mode: 'start' | 'continue';
}

/** The episode the main call to action should open: the first one not finished yet. */
export function nextEpisode(show: Pick<ShowDetail, 'seasons'>): NextEpisode | null {
  for (const season of show.seasons) {
    const episode = season.episodes.find((candidate) => candidate.progress < 1);
    if (episode) {
      return {
        seasonNumber: season.number,
        episode,
        mode: episode.progress > 0 ? 'continue' : 'start',
      };
    }
  }
  return null;
}
