import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Page, PageHeader } from '@/components/layout/AppShell';
import { ButtonLink, EmptyState, ErrorState, Panel, TableSkeleton } from '@/components/ui';
import { api } from '@/data/api';
import { useAppState } from '@/data/store';
import type { Leaderboard as Ladder, RatingChange } from '@/data/types';
import { ratingLabel, relativeTime, signed } from '@/lib/format';

const place = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

export function Leaderboard() {
  const { session } = useAppState();
  const [ladder, setLadder] = useState<Ladder | null>(null);
  const [history, setHistory] = useState<RatingChange[]>([]);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stopped = false;
    setError('');
    void Promise.all([api.getLeaderboard(), session.status === 'authenticated' ? api.getRatingHistory() : Promise.resolve([])])
      .then(([l, h]) => { if (!stopped) { setLadder(l); setHistory(h); } })
      .catch((err) => { if (!stopped) setError(err instanceof Error ? err.message : 'Could not load the leaderboard.'); });
    return () => { stopped = true; };
  }, [session.status, attempt]);

  const me = ladder?.me;
  const meOnPage = me && ladder.players.some((p) => p.id === me.id);
  return <Page>
    <PageHeader title="Leaderboard" subtitle="Battle ratings from ranked rooms. Everyone starts at 1500; a ? means the rating is still settling." action={<ButtonLink to="/battlegrounds">Play a ranked battle</ButtonLink>} />
    {error && <ErrorState body={error} onRetry={() => setAttempt((n) => n + 1)} />}
    {!error && <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      <Panel className="overflow-x-auto">
        {!ladder ? <TableSkeleton /> : !ladder.players.length ? <EmptyState title="No ranked battles yet" body="Create a ranked room in Battlegrounds. Players appear here after their first rated result." /> :
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted"><tr><th className="pb-2 pr-3">#</th><th className="pb-2">Player</th><th className="pb-2 text-right">Rating</th><th className="pb-2 text-right">Ranked games</th></tr></thead>
            <tbody>
              {ladder.players.map((p) => <tr key={p.id} className={`border-t border-line ${p.id === me?.id ? 'text-accent' : ''}`}>
                <td className="num py-3 pr-3 text-muted">{p.rank}</td>
                <td className="py-3">{p.name} <span className="num text-xs text-muted">@{p.handle}</span>{p.id === me?.id && ' (you)'}</td>
                <td className="num py-3 text-right font-semibold">{ratingLabel(p.rating, p.provisional)}</td>
                <td className="num py-3 text-right text-muted">{p.ratedGames}</td>
              </tr>)}
              {me && !meOnPage && <tr className="border-t-2 border-line text-accent">
                <td className="num py-3 pr-3">{me.rank}</td><td className="py-3">{me.name} (you)</td>
                <td className="num py-3 text-right font-semibold">{ratingLabel(me.rating, me.provisional)}</td>
                <td className="num py-3 text-right">{me.ratedGames}</td>
              </tr>}
            </tbody>
          </table>}
        {ladder && <p className="mt-3 text-xs text-muted">{ladder.total} rated {ladder.total === 1 ? 'player' : 'players'}.</p>}
      </Panel>
      <Panel>
        <h2 className="mb-3 font-semibold text-text-hi">Your recent ranked results</h2>
        {session.status !== 'authenticated' ? <p className="text-sm text-muted">Sign in to play ranked rooms and track your rating.</p>
          : !history.length ? <p className="text-sm text-muted">No ranked results yet. Your rating starts at 1500.</p>
          : history.map((h) => <Link key={h.battleId} to={`/battlegrounds/${h.battleId}`} className="rule flex items-center gap-3 py-3 text-sm hover:text-accent">
              <span className="min-w-0 flex-1"><span className="block truncate">{h.problemTitle}</span><span className="text-xs text-muted">{place(h.place)} of {h.players} · {relativeTime(h.at)}</span></span>
              <span className="num text-muted">{h.ratingAfter}</span>
              <span className={`num w-12 text-right ${h.change > 0 ? 'text-success' : h.change < 0 ? 'text-danger' : 'text-muted'}`}>{signed(h.change)}</span>
            </Link>)}
        <p className="mt-4 text-xs text-muted">Ratings use Glicko-2. In a room of up to four, finishing above a player is a win against them, finishing level is a draw. Beating stronger players moves your rating more, and the rating settles as you play.</p>
      </Panel>
    </div>}
  </Page>;
}
