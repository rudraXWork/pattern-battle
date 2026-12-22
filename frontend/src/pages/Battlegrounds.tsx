import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Page, PageHeader } from '@/components/layout/AppShell';
import { Button, ButtonLink, EmptyState, Field, Input, Panel, Tag, VerdictLabel } from '@/components/ui';
import { JudgePanel } from '@/components/domain/JudgePanel';
import { Statement } from './Solve';
import { api, starters } from '@/data/api';
import { useAppState } from '@/data/store';
import type { Battle, BattlePlayer, Language, Problem, Submission } from '@/data/types';
import { ratingLabel, signed } from '@/lib/format';

const selectClass = 'h-10 w-full rounded-sm border border-control bg-surface px-3 text-sm text-text';
function time(n: number) { return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; }
function RatingCell({ player }: { player: BattlePlayer }) {
  return <span className="num">{ratingLabel(player.rating, player.ratingProvisional)}{player.ratingChange !== null && <span className={`ml-2 text-xs ${player.ratingChange > 0 ? 'text-success' : player.ratingChange < 0 ? 'text-danger' : 'text-muted'}`}>{signed(player.ratingChange)}</span>}</span>;
}

export function Battlegrounds() {
  const { session } = useAppState();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const inviteCode = params.get('code');
  const [code, setCode] = useState(params.get('code') ?? '');
  const [problems, setProblems] = useState<Problem[]>([]);
  const [rooms, setRooms] = useState<Battle[]>([]);
  const [problemId, setProblemId] = useState('');
  const [duration, setDuration] = useState(15);
  const [ranked, setRanked] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (inviteCode) setCode(inviteCode); }, [inviteCode]);
  useEffect(() => {
    if (session.status !== 'authenticated') return;
    let stopped = false;
    void Promise.all([api.getProblems(), api.getBattles()]).then(([all, list]) => {
      if (stopped) return;
      const graded = all.filter((p) => p.source === 'OWN');
      setProblems(graded); setProblemId(graded[0]?.id ?? ''); setRooms(list);
    }).catch((err) => { if (!stopped) setError(err.message); });
    return () => { stopped = true; };
  }, [session.status]);
  async function enter(kind: 'create' | 'join') {
    setBusy(kind); setError('');
    try {
      const room = kind === 'create' ? await api.createBattle(problemId, duration, ranked) : await api.joinBattle(code);
      navigate(`/battlegrounds/${room.id}`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not open the room.'); }
    finally { setBusy(''); }
  }
  if (session.status !== 'authenticated') return <Page><PageHeader title="Battlegrounds" /><Panel><EmptyState title="Sign in to battle a friend" body="Private rooms need an account for each player. Guest practice is still available." action={<Button onClick={() => navigate('/login', { state: { from: `/battlegrounds${inviteCode ? `?code=${encodeURIComponent(inviteCode)}` : ''}` } })}>Sign in or create an account</Button>} /></Panel></Page>;
  return <Page>
    <PageHeader title="Battlegrounds" subtitle="Challenge up to three friends. Share a room code, get ready, and solve the same question against the clock." />
    {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
    <div className="grid gap-4 md:grid-cols-2">
      <Panel><form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void enter('create'); }}>
        <h2 className="font-semibold text-text-hi">Create a private room</h2>
        <Field label="Question" htmlFor="battle-question"><select id="battle-question" value={problemId} onChange={(e) => setProblemId(e.target.value)} className={selectClass}>{problems.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field>
        <Field label="Battle length" htmlFor="battle-duration"><select id="battle-duration" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={selectClass}>{[5,15,30,60].map((n) => <option key={n} value={n}>{n} minutes</option>)}</select></Field>
        <label className="flex items-start gap-3 text-sm text-text"><input type="checkbox" checked={ranked} onChange={(e) => setRanked(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-accent)]" /><span><span className="font-medium text-text-hi">Ranked</span><span className="block text-xs text-muted">Everyone’s battle rating moves when the room finishes. Finishing above a player counts as a win against them.</span></span></label>
        <p className="text-xs text-muted">Only questions with hidden tests are available for battles.</p>
        <Button type="submit" loading={busy === 'create'} disabled={!!busy || !problemId}>Create room</Button>
      </form></Panel>
      <Panel><form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void enter('join'); }}>
        <h2 className="font-semibold text-text-hi">Join your friend</h2>
        <Input label="Room code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={10} placeholder="10-character code" autoComplete="off" required />
        <p className="text-xs text-muted">Use the code your host shares. Everyone must be ready before the host starts.</p>
        <Button type="submit" loading={busy === 'join'} disabled={!!busy || !code.trim()}>Join room</Button>
      </form></Panel>
    </div>
    <Panel className="mt-4"><h2 className="mb-3 font-semibold text-text-hi">Your rooms</h2>
      {!rooms.length && <p className="text-sm text-muted">Your rooms will appear here. Refresh this page to see newly created rooms.</p>}
      {rooms.map((room) => <Link key={room.id} to={`/battlegrounds/${room.id}`} className="rule flex flex-wrap items-center gap-3 py-3 text-sm hover:text-accent"><span className="font-medium">{room.problems[0]?.title}</span><span className="num text-xs text-muted">{room.code}</span>{room.ranked && <Tag>Ranked</Tag>}<span className="ml-auto text-xs text-muted">{room.players.length}/4 players · {room.state.toLowerCase()}</span></Link>)}
    </Panel>
  </Page>;
}

export function BattleRoom() {
  const { id = '' } = useParams();
  const { session } = useAppState();
  const [room, setRoom] = useState<Battle | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [history, setHistory] = useState<Submission[]>([]);
  const [language, setLanguage] = useState<Language>('JAVA');
  const [drafts, setDrafts] = useState(starters);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const [offset, setOffset] = useState(0);
  function received(next: Battle) {
    setOffset(Date.parse(next.serverNow) - Date.now());
    setRoom((old) => old && old.id === next.id && old.serverNow > next.serverNow ? old : next);
    setError('');
  }
  useEffect(() => {
    setRoom(null); setProblem(null); setHistory([]);
    const savedLanguage = localStorage.getItem(`pattern-battle:battle:${session.userId}:${id}:language`);
    setLanguage(savedLanguage === 'PYTHON' || savedLanguage === 'CPP' ? savedLanguage : 'JAVA');
    setDrafts(Object.fromEntries((Object.keys(starters) as Language[]).map((l) => [l, localStorage.getItem(`pattern-battle:battle:${session.userId}:${id}:${l}`) ?? starters[l]])) as Record<Language,string>);
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try { const next = await api.getBattle(id); if (!stopped) received(next); }
      catch (err) { if (!stopped) setError(err instanceof Error ? err.message : 'Could not refresh the room.'); }
      if (!stopped) timer = setTimeout(() => void refresh(), 3000);
    }
    void refresh();
    const clock = setInterval(() => setNow(Date.now()), 500);
    return () => { stopped = true; clearTimeout(timer); clearInterval(clock); };
  }, [id, session.userId]);
  const my = room?.players.find((p) => p.id === session.userId);
  const clock = now + offset;
  let phase = room?.state;
  if (phase === 'COUNTDOWN' && room?.startsAt && clock >= Date.parse(room.startsAt)) phase = 'LIVE';
  if (phase === 'LIVE' && room?.endsAt && clock >= Date.parse(room.endsAt)) phase = 'FINISHED';
  useEffect(() => {
    if (phase !== 'LIVE' && phase !== 'FINISHED') return;
    let stopped = false;
    void api.getBattleProblem(id).then((p) => { if (!stopped) setProblem(p); }).catch((err) => { if (!stopped) setError(err.message); });
    return () => { stopped = true; };
  }, [id, phase]);
  useEffect(() => {
    let stopped = false;
    void api.getBattleSubmissions(id).then((list) => { if (!stopped) setHistory(list); }).catch((err) => { if (!stopped) setError(err.message); });
    return () => { stopped = true; };
  }, [id, my?.lastVerdict, phase]);
  async function change(run: () => Promise<Battle>) {
    setBusy(true);
    try { received(await run()); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not update the room.'); }
    finally { setBusy(false); }
  }
  async function copyInvite() {
    try { await navigator.clipboard.writeText(`${window.location.origin}/battlegrounds?code=${room!.code}`); }
    catch { setError('Could not copy the invitation. Share the room code shown above.'); }
  }
  if (!room) return <Page><PageHeader title="Battle room" /><p role={error ? 'alert' : undefined} className={error ? 'text-danger' : 'text-muted'}>{error || 'Loading room…'}</p><ButtonLink to="/battlegrounds" variant="secondary" className="mt-4">Back to rooms</ButtonLink></Page>;
  const seconds = phase === 'COUNTDOWN' ? Math.max(0,Math.ceil((Date.parse(room.startsAt!) - clock)/1000)) : Math.max(0,Math.ceil((Date.parse(room.endsAt ?? '') - clock)/1000));
  const winners = room.players.filter((p) => room.winnerIds.includes(p.id));
  const revealed = my?.hintsRevealed ?? 0;
  return <Page>
    <PageHeader title={room.problems[0]?.title ?? 'Friend battle'} subtitle={`${room.ranked ? 'Ranked' : 'Casual'} private room ${room.code} · ${room.players.length}/4 players`} action={<ButtonLink to="/battlegrounds" variant="secondary">All rooms</ButtonLink>} />
    {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
    <Panel className="mb-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="num font-semibold text-accent">{room.code}</span>
        {phase === 'LOBBY' && <><Button variant="secondary" size="sm" onClick={() => void copyInvite()}>Copy invitation link</Button><Button loading={busy} onClick={() => void change(() => api.setBattleReady(id, !my?.ready))}>{my?.ready ? 'Not ready' : 'Ready'}</Button>{room.hostId === session.userId && <Button loading={busy} disabled={room.players.length < 2 || room.players.some((p) => !p.ready)} onClick={() => void change(() => api.startBattle(id))}>Start battle</Button>}</>}
        {phase === 'COUNTDOWN' && <p className="ml-auto font-semibold text-accent" role="status">Starting in {seconds}…</p>}
        {phase === 'LIVE' && <p className="num ml-auto font-semibold text-text-hi" role="timer" aria-label="Time remaining">{time(seconds)} remaining</p>}
        {phase === 'FINISHED' && <p className="ml-auto font-semibold text-accent" role="status">{room.state !== 'FINISHED' || room.pendingSubmissions ? 'Time is up · judging queued submissions…' : winners.length ? `${winners.map((p) => p.name).join(' & ')} ${winners.length > 1 ? 'tie for the win' : 'wins'}` : 'Battle finished · no accepted solutions'}{room.ranked && phase === 'FINISHED' && room.state === 'FINISHED' && !room.pendingSubmissions && <span className="block text-xs font-normal text-muted">{!room.rated ? 'Updating ratings…' : room.players.some((p) => p.ratingChange !== null) ? 'Ratings updated' : 'Unrated · nobody solved'}</span>}</p>}
      </div>
      <p className="mt-3 text-xs text-muted">{phase === 'LOBBY' ? 'Share the code or invitation link. Joining resets readiness so everyone can see the final lineup.' : '100 points for a full accepted solution. Each revealed hint costs 10 points. Ties use the first accepted submission’s time, excluding judge queue time.'}{room.ranked && ' Ranked: ratings move once the room finishes and every queued submission is judged.'}</p>
    </Panel>
    <Panel className="mb-4 overflow-x-auto"><h2 className="mb-3 font-semibold text-text-hi">{phase === 'LOBBY' ? 'Players' : 'Scoreboard'}</h2>
      <table className="w-full text-left text-sm"><thead className="text-xs text-muted"><tr><th className="pb-2">Player</th><th className="pb-2">{phase === 'LOBBY' ? 'Ready' : 'Score'}</th><th className="pb-2">Submission</th><th className="pb-2">Solve time</th>{room.ranked && <th className="pb-2">Rating</th>}</tr></thead><tbody>{room.players.map((p) => <tr key={p.id} className="border-t border-line"><td className="py-3">{p.name}{p.isYou ? ' (you)' : ''}{p.id === room.hostId ? ' · host' : ''}</td><td>{phase === 'LOBBY' ? p.ready ? 'Ready' : 'Waiting' : p.score}</td><td>{p.lastVerdict ? <VerdictLabel value={p.lastVerdict} /> : '—'}</td><td className="num">{p.elapsedSec === null ? '—' : time(p.elapsedSec)}</td>{room.ranked && <td><RatingCell player={p} /></td>}</tr>)}</tbody></table>
      <p className="mt-2 text-xs text-muted">Updates automatically every few seconds. Refreshing or reconnecting restores your room.</p>
    </Panel>
    {phase === 'LOBBY' && <Panel><p className="text-sm text-muted">Both players will receive this question after the five-second countdown. The host can start once at least two players are ready.</p></Panel>}
    {problem && (phase === 'LIVE' || phase === 'FINISHED') && <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="max-h-[650px] overflow-auto"><Statement problem={problem} />
          <div className="mt-5 flex flex-col gap-3"><h2 className="font-semibold text-text-hi">Your hints</h2>{Array.from({ length: problem.hintCount ?? problem.hints.length }, (_, i) => problem.hints[i]).map((hint,i) => <div key={i} className="rounded-sm border border-line p-3">{i < revealed && hint ? <p className="text-sm text-text">{hint}</p> : <Button variant="secondary" size="sm" loading={busy} disabled={phase !== 'LIVE' || i > revealed} onClick={() => void change(async () => { const next = await api.revealBattleHint(id,i+1); setProblem(await api.getBattleProblem(id)); return next; })}>Reveal hint {i+1} (−10 points)</Button>}</div>)}</div>
        </Panel>
        <Panel flush className="flex h-[650px] min-h-0 flex-col overflow-hidden"><JudgePanel key={id} problem={problem} language={language} onLanguageChange={(next) => { setLanguage(next); localStorage.setItem(`pattern-battle:battle:${session.userId}:${id}:language`,next); }} source={drafts[language]} onSourceChange={(text) => { setDrafts((old) => ({ ...old, [language]: text })); localStorage.setItem(`pattern-battle:battle:${session.userId}:${id}:${language}`,text); }} battleId={id} disabled={phase !== 'LIVE'} onSubmitted={(s) => { setHistory((old) => [s,...old.filter((x) => x.id !== s.id)]); void api.getBattle(id).then(received).catch(api.showError); }} /></Panel>
      </div>
      <Panel className="mt-4"><h2 className="mb-3 font-semibold text-text-hi">Your submissions · {phase === 'FINISHED' ? 'post-match review' : 'this room'}</h2>{!history.length && <p className="text-sm text-muted">Your own submissions will appear here. Sample runs do not score.</p>}{history.map((s) => <details key={s.id} className="rule py-3 text-sm"><summary className="cursor-pointer">{s.mode === 'SAMPLES' ? 'Samples · ' : ''}{s.language} · {s.verdict.replaceAll('_',' ')} · {s.testsPassed}/{s.totalTests} tests · {s.executionTimeMs}ms{s.memoryKb != null ? ` · ${(s.memoryKb / 1024).toFixed(1)}MB` : ''}</summary><pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-sm bg-surface p-3 text-xs">{s.sourceCode}</pre></details>)}</Panel>
    </>}
  </Page>;
}
