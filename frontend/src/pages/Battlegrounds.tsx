import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Page, PageHeader } from '@/components/layout/AppShell';
import { Button, ButtonLink, EmptyState, Field, Input, Panel, Segmented, Tag, VerdictLabel } from '@/components/ui';
import { JudgePanel } from '@/components/domain/JudgePanel';
import { useBattleFocus } from './useBattleFocus';
import { Statement } from './Solve';
import { ApiError } from '@/data/http';
import { api, starters } from '@/data/api';
import { useAppState } from '@/data/store';
import type { Battle, BattlePlayer, Language, Problem, Submission } from '@/data/types';
import { ratingLabel, signed } from '@/lib/format';
import { isPhone } from '@/lib/device';
import { cn } from '@/lib/cn';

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
  const [problems, setProblems] = useState<Awaited<ReturnType<typeof api.battleOptions>>>([]);
  const [random, setRandom] = useState(true);
  const [patternId, setPatternId] = useState('');
  const [count, setCount] = useState(1);
  const patterns = new Map(problems.map(p => [p.patternId, p.patternName]));
  const available = problems.filter(p => p.patternId === patternId).length;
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
    void Promise.all([api.battleOptions(), api.getBattles()]).then(([all, list]) => {
      if (stopped) return;
      setPatternId(all.find(p => p.patternId === 'p-two-pointers')?.patternId ?? all[0]?.patternId ?? '');
      setProblems(all); setProblemId(all[0]?.id ?? ''); setRooms(list);
    }).catch((err) => { if (!stopped) setError(err.message); });
    return () => { stopped = true; };
  }, [session.status]);
  async function enter(kind: 'create' | 'join') {
    setBusy(kind); setError('');
    try {
      const room = kind === 'create' ? await api.createBattle(random ? { patternId, problemCount: count } : { problemId }, duration, ranked) : await api.joinBattle(code);
      navigate(`/battlegrounds/${room.id}`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not open the room.'); }
    finally { setBusy(''); }
  }
  if (session.status !== 'authenticated') return <Page><PageHeader title="Battlegrounds" /><Panel><EmptyState title="Sign in to battle a friend" body="Private rooms need an account for each player." action={<Button onClick={() => navigate('/login', { state: { from: `/battlegrounds${inviteCode ? `?code=${encodeURIComponent(inviteCode)}` : ''}` } })}>Sign in or create an account</Button>} /></Panel></Page>;
  if (!session.canJudge) return <Page><PageHeader title="Battlegrounds" /><Panel><EmptyState title="Private demo" body="Ask the host to invite your verified sign-in email, then refresh this page to play." /></Panel></Page>;
  return <Page>
    <PageHeader title="Battlegrounds" subtitle="Challenge up to three friends. Share a room code, get ready, and race through the same set of questions." />
    {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
    <div className="grid gap-4 md:grid-cols-2">
      <Panel><form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void enter('create'); }}>
        <h2 className="font-semibold text-text-hi">Create a private room</h2>
        <Field label="Question selection" htmlFor="battle-mode">
          <select id="battle-mode" className={selectClass} value={random ? 'random' : 'manual'} onChange={e => setRandom(e.target.value === 'random')}>
            <option value="random">Random by pattern</option>
            <option value="manual">Choose a question</option>
          </select>
        </Field>
        {random ? <>
          <Field label="Pattern" htmlFor="battle-pattern">
            <select id="battle-pattern" className={selectClass} value={patternId} onChange={e => { setPatternId(e.target.value); setCount(1); }}>
              {[...patterns].map(([id, name]) => <option key={id} value={id}>{name} ({problems.filter(p => p.patternId === id).length})</option>)}
            </select>
          </Field>
          <fieldset>
            <legend className="mb-2 text-sm text-text">Questions per battle</legend>
            <div className="flex gap-2">{[1,2,3].map(n => <Button type="button" key={n} variant={count === n ? 'primary' : 'secondary'} aria-pressed={count === n} disabled={n > available} onClick={() => setCount(n)}>{n}</Button>)}</div>
            <p className="mt-2 text-xs text-muted">{available} available · Everyone gets the same random draw, without repeats.</p>
          </fieldset>
        </> : <Field label="Question" htmlFor="battle-question"><select id="battle-question" value={problemId} onChange={(e) => setProblemId(e.target.value)} className={selectClass}>{problems.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field>}
        <Field label="Battle length" htmlFor="battle-duration"><select id="battle-duration" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={selectClass}>{[5,15,30,60].map((n) => <option key={n} value={n}>{n} minutes</option>)}</select></Field>
        <label className="flex items-start gap-3 text-sm text-text"><input type="checkbox" checked={ranked} disabled={isPhone} onChange={(e) => setRanked(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-accent)]" /><span><span className="font-medium text-text-hi">Ranked</span><span className="block text-xs text-muted">Everyone’s battle rating moves when the room finishes. Finishing above a player counts as a win against them.{isPhone && ' Ranked rooms need a computer.'}</span></span></label>
        <p className="text-xs text-muted">Only questions with hidden tests are available for battles.</p>
        <Button type="submit" loading={busy === 'create'} disabled={!!busy || (random ? count > available : !problemId)}>Create room</Button>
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
      {rooms.map((room) => <Link key={room.id} to={`/battlegrounds/${room.id}`} className="rule flex flex-wrap items-center gap-3 py-3 text-sm hover:text-accent"><span className="font-medium">{room.problemCount > 1 ? `${room.patternName} · ${room.problemCount} questions` : room.problems[0]?.title}</span><span className="num text-xs text-muted">{room.code}</span>{room.ranked && <Tag>Ranked</Tag>}<span className="ml-auto text-xs text-muted">{room.players.length}/4 players · {room.state.toLowerCase()}</span></Link>)}
    </Panel>
  </Page>;
}

export function BattleRoom() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [pane, setPane] = useState<'problem' | 'code' | 'scores'>('problem');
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
    setIndex(0);
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      let delay = 3000;
      try {
        const next = await api.getBattle(id);
        if (!stopped) received(next);
        if (next.state === 'LIVE' || next.state === 'COUNTDOWN') delay = 1000;
      }
      catch (err) {
        if (stopped) return;
        if (err instanceof ApiError && err.status === 404) {
          setRoom(null);
          setError('This lobby has closed or you are no longer a member.');
          return;
        }
        setError(err instanceof Error ? err.message : 'Could not refresh the room.');
      }
      if (!stopped) timer = setTimeout(() => void refresh(), delay);
    }
    void refresh();
    const clock = setInterval(() => setNow(Date.now()), 500);
    return () => { stopped = true; clearTimeout(timer); clearInterval(clock); };
  }, [id, session.userId]);
  const my = room?.players.find((p) => p.id === session.userId);
  const active = room?.problems[index]?.id;
  const draftKey = `pattern-battle:battle:${session.userId}:${id}${index ? ':' + active : ''}`;
  useEffect(() => {
    const saved = localStorage.getItem(draftKey + ':language');
    setLanguage(saved === 'PYTHON' || saved === 'CPP' ? saved : 'JAVA');
    setDrafts(Object.fromEntries((Object.keys(starters) as Language[]).map(l => [l, localStorage.getItem(draftKey + ':' + l) ?? starters[l]])) as Record<Language,string>);
  }, [draftKey]);
  const clock = now + offset;
  let phase = room?.state;
  if (phase === 'COUNTDOWN' && room?.startsAt && clock >= Date.parse(room.startsAt)) phase = 'LIVE';
  if (phase === 'LIVE' && room?.endsAt && clock >= Date.parse(room.endsAt)) phase = 'FINISHED';
  const screen = useBattleFocus(id, phase);
  useEffect(() => { setPane(phase === 'FINISHED' ? 'scores' : 'problem'); }, [id, phase]);
  useEffect(() => {
    if (!active || (phase !== 'LIVE' && phase !== 'FINISHED')) return;
    let stopped = false;
    void api.getBattleProblem(id, active).then((p) => { if (!stopped) setProblem(p); }).catch((err) => { if (!stopped) setError(err.message); });
    return () => { stopped = true; };
  }, [id, phase, active]);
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
  async function exitLobby(host: boolean) {
    if (host && !window.confirm('Close this lobby for everyone? The invitation code will stop working.')) return;
    setBusy(true);
    try {
      await api.exitLobby(id, host ? 'close' : 'leave');
      navigate('/battlegrounds', { replace: true });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not exit lobby.'); }
    finally { setBusy(false); }
  }
  async function copyInvite() {
    try { await navigator.clipboard.writeText(`${window.location.origin}/battlegrounds?code=${room!.code}`); }
    catch { setError('Could not copy the invitation. Share the room code shown above.'); }
  }
  if (!room) return <Page><PageHeader title="Battle room" /><p role={error ? 'alert' : undefined} className={error ? 'text-danger' : 'text-muted'}>{error || 'Loading room…'}</p><ButtonLink to="/battlegrounds" variant="secondary" className="mt-4">Back to rooms</ButtonLink></Page>;
  const seconds = phase === 'COUNTDOWN' ? Math.max(0,Math.ceil((Date.parse(room.startsAt!) - clock)/1000)) : Math.max(0,Math.ceil((Date.parse(room.endsAt ?? '') - clock)/1000));
  const winners = room.players.filter((p) => room.winnerIds.includes(p.id));
  const host = room.hostId === session.userId;
  const revealed = problem?.hintsRevealed ?? 0;
  const playing = phase === 'LIVE' || phase === 'FINISHED';
  // Below lg one pane shows at a time; wider screens show everything.
  const only = (name: typeof pane) => playing && pane !== name ? 'max-lg:hidden' : '';
  const needsComputer = isPhone && room.ranked && phase !== 'FINISHED';
  const blocked = phase === 'LIVE' && screen.supported && !screen.full;
  const alerts = room.players.filter(p => !p.isYou && p.focusAlert);
  const attempts = history.filter(s => s.problemId === active);
  if (needsComputer) return <Page><Panel><EmptyState title="Ranked battles need a computer" body="Open this room on a laptop or desktop to play. On your phone you can practise and play casual rooms." action={<div className="flex flex-wrap justify-center gap-2">{phase === 'LOBBY' && <Button variant="secondary" disabled={busy} onClick={() => void exitLobby(host)}>{host ? 'Close lobby' : 'Leave lobby'}</Button>}<ButtonLink to="/battlegrounds">All rooms</ButtonLink></div>} /></Panel></Page>;
  return <Page>
    {blocked && <div className="fixed inset-0 z-50 grid place-items-center bg-bg/95 p-6">
      <Panel className="max-w-md text-center">
        <h2 className="text-xl font-semibold text-text-hi">Return to fullscreen</h2>
        <p className="my-4 text-sm text-muted">The clock is running. Other players can see screen alerts. Your draft is saved.</p>
        {screen.message && <p role="alert" className="mb-3 text-danger">{screen.message}</p>}
        <Button onClick={() => void screen.enter()}>Enter fullscreen</Button>
        <ButtonLink className="ml-2" to="/battlegrounds" variant="secondary">Leave room</ButtonLink>
      </Panel>
    </div>}
    {phase === 'LIVE' && <div role="status" className="pointer-events-none fixed right-4 top-20 z-40 grid max-w-sm gap-2">
      {alerts.map(p => p.focusAlert && clock - Date.parse(p.focusAlert.at) < 7000 &&
        <div key={p.id} className="rounded-lg border border-amber-400/50 bg-panel px-4 py-3 text-sm text-amber-200 shadow-xl">
          {p.name} {p.focusAlert.reason === 'fullscreen' ? 'left fullscreen' : 'switched away from the battle'} · Alert {p.focusAlert.count}
        </div>)}
    </div>}
    <div inert={blocked}>
    {playing && <div className="sticky top-16 z-20 -mx-4 -mt-6 mb-4 flex items-center justify-between gap-3 border-b border-line bg-bg px-4 py-2 lg:hidden">
      <Segmented value={pane} onChange={setPane} options={[{ value: 'problem', label: 'Problem' }, { value: 'code', label: 'Code' }, { value: 'scores', label: 'Scores' }]} />
      <span className="num shrink-0 text-sm font-semibold text-text-hi">{phase === 'LIVE' ? time(seconds) : 'Finished'}</span>
    </div>}
    <div className={only('scores')}>
    <PageHeader title={room.problemCount > 1 ? `${room.patternName} · ${room.problemCount} questions` : room.problems[0]?.title ?? 'Friend battle'} subtitle={`${room.ranked ? 'Ranked' : 'Casual'} private room ${room.code} · ${room.players.length}/4 players`} action={<ButtonLink to="/battlegrounds" variant="secondary">All rooms</ButtonLink>} />
    </div>
    {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
    <Panel className={cn('mb-4', only('scores'))}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="num font-semibold text-accent">{room.code}</span>
        {phase === 'LOBBY' && <><Button variant="secondary" size="sm" onClick={() => void copyInvite()}>Copy invitation link</Button><Button loading={busy} onClick={() => {
          if (my?.ready) screen.exit();
          else void screen.enter();
          void change(() => api.setBattleReady(id, !my?.ready));
        }}>{my?.ready ? 'Not ready' : 'Ready'}</Button>{room.hostId === session.userId && <Button loading={busy} disabled={room.players.length < 2 || room.players.some((p) => !p.ready)} onClick={() => { void screen.enter(); void change(() => api.startBattle(id)); }}>Start battle</Button>}</>}
        {phase === 'LOBBY' && <Button className="ml-auto" variant={host ? "danger" : "secondary"} disabled={busy} onClick={() => void exitLobby(host)}>{host ? 'Close lobby' : 'Leave lobby'}</Button>}
        {phase === 'COUNTDOWN' && <p className="ml-auto font-semibold text-accent" role="status">Starting in {seconds}…</p>}
        {phase === 'LIVE' && <p className="num ml-auto font-semibold text-text-hi" role="timer" aria-label="Time remaining">{time(seconds)} remaining</p>}
        {phase === 'FINISHED' && <p className="ml-auto font-semibold text-accent" role="status">{room.state !== 'FINISHED' || room.pendingSubmissions ? 'Time is up · judging queued submissions…' : winners.length ? `${winners.map((p) => p.name).join(' & ')} ${winners.length > 1 ? 'tie for the win' : 'wins'}` : 'Battle finished · no accepted solutions'}{room.ranked && phase === 'FINISHED' && room.state === 'FINISHED' && !room.pendingSubmissions && <span className="block text-xs font-normal text-muted">{!room.rated ? 'Updating ratings…' : room.players.some((p) => p.ratingChange !== null) ? 'Ratings updated' : 'Unrated · nobody solved'}</span>}</p>}
      </div>
      {phase !== 'FINISHED' && <p className="mt-3 text-sm text-text">
        {isPhone ? 'During play, switching to another tab or app alerts the other players.' : <>{!screen.supported ? 'Fullscreen is unavailable here.' : phase === 'LOBBY' ? 'Ready opens fullscreen.' : 'Stay in fullscreen.'} During play, leaving fullscreen or switching tabs or windows alerts the other players.</>}
      </p>}
      {screen.message && <p role="alert" className="mt-2 text-sm text-danger">{screen.message}</p>}
      <p className="mt-3 text-xs text-muted">{phase === 'LOBBY' ? 'Share the code or invitation link. Joining resets readiness so everyone can see the final lineup.' : 'Each solved question earns 100 points minus 10 per hint used on it. Ties go to whoever reached the score first, excluding judge time.'}{room.ranked && ' Ranked: ratings move once the room finishes and every queued submission is judged.'}</p>
    </Panel>
    <Panel className={cn('mb-4 overflow-x-auto', only('scores'))}><h2 className="mb-3 font-semibold text-text-hi">{phase === 'LOBBY' ? 'Players' : 'Scoreboard'}</h2>
      {room.players.map(p => p.focusAlert && <p key={p.id} className="mt-2 text-sm text-amber-200">
        {p.name} · {p.focusAlert.count} screen {p.focusAlert.count === 1 ? 'alert' : 'alerts'} · Last {p.focusAlert.reason === 'fullscreen' ? 'left fullscreen' : 'switched away'} at {new Date(p.focusAlert.at).toLocaleTimeString()}
      </p>)}
      <table className="w-full text-left text-sm [&_td]:pr-3 [&_th]:pr-3"><thead className="text-xs text-muted"><tr><th className="pb-2">Player</th><th className="pb-2">{phase === 'LOBBY' ? 'Ready' : 'Score'}</th><th className="pb-2 max-sm:hidden">Submission</th><th className="pb-2">Solve time</th>{room.ranked && <th className="pb-2">Rating</th>}</tr></thead><tbody>{room.players.map((p) => <tr key={p.id} className="border-t border-line"><td className="py-3">{p.name}{p.isYou ? ' (you)' : ''}{p.id === room.hostId ? ' · host' : ''}</td><td>{phase === 'LOBBY' ? p.ready ? 'Ready' : 'Waiting' : `${p.score} pts · ${p.solvedCount}/${room.problemCount} solved`}</td><td className="max-sm:hidden">{p.lastVerdict ? <VerdictLabel value={p.lastVerdict} /> : '—'}</td><td className="num">{p.elapsedSec === null ? '—' : time(p.elapsedSec)}</td>{room.ranked && <td><RatingCell player={p} /></td>}</tr>)}</tbody></table>
      <p className="mt-2 text-xs text-muted">Updates automatically every few seconds. Refreshing or reconnecting restores your room.</p>
    </Panel>
    {phase === 'LOBBY' && <Panel>
      <h2 className="font-semibold text-text-hi">{room.patternName} · {room.durationMin} minutes total</h2>
      <ol className="my-3 list-inside list-decimal text-sm">{room.problems.map(p => <li key={p.id}>{p.title} · {p.difficulty.toLowerCase()}</li>)}</ol>
      <p className="text-sm text-muted">At least two players must join and everyone must be ready. Questions open after a five-second countdown.</p>
    </Panel>}
    {(phase === 'LIVE' || phase === 'FINISHED') && room.problemCount > 1 && <div className={cn('mb-4 flex flex-wrap gap-2', pane === 'scores' && 'max-lg:hidden')}>
      {room.problems.map((p,i) => <Button key={p.id} variant={index === i ? 'primary' : 'secondary'} disabled={busy} aria-pressed={index === i} onClick={() => setIndex(i)}>{i+1}<span className={pane === 'code' ? 'max-lg:sr-only' : ''}>. {p.title}</span>{p.solved ? ' ✓' : ''}</Button>)}
    </div>}
    {problem && problem.id === active && (phase === 'LIVE' || phase === 'FINISHED') && <>
      <div className="grid gap-4 *:min-w-0 lg:grid-cols-2">
        <Panel className={cn('lg:max-h-[650px] lg:overflow-auto', only('problem'))}>{room.problemCount === 1 && <h2 className="mb-3 font-semibold text-text-hi lg:hidden">{problem.title}</h2>}<Statement problem={problem} />
          <div className="mt-5 flex flex-col gap-3"><h2 className="font-semibold text-text-hi">Your hints</h2>{Array.from({ length: problem.hintCount ?? problem.hints.length }, (_, i) => problem.hints[i]).map((hint,i) => <div key={i} className="rounded-sm border border-line p-3">{i < revealed && hint ? <p className="text-sm text-text">{hint}</p> : <Button variant="secondary" size="sm" loading={busy} disabled={phase !== 'LIVE' || i > revealed} onClick={() => void change(async () => { const next = await api.revealBattleHint(id,i+1,active); setProblem(await api.getBattleProblem(id, active)); return next; })}>Reveal hint {i+1} (−10 points)</Button>}</div>)}</div>
        </Panel>
        <Panel flush className={cn('flex min-h-80 flex-col overflow-hidden lg:h-[650px]', room.problemCount > 1 ? 'h-[calc(100dvh-13.5rem)]' : 'h-[calc(100dvh-9.75rem)]', only('code'))}><JudgePanel key={active} problem={problem} language={language} onLanguageChange={(next) => { setLanguage(next); localStorage.setItem(draftKey + ':language',next); }} source={drafts[language]} onSourceChange={(text) => { setDrafts((old) => ({ ...old, [language]: text })); localStorage.setItem(draftKey + ':' + language,text); }} battleId={id} disabled={phase !== 'LIVE'} onSubmitted={(s) => { setHistory((old) => [s,...old.filter((x) => x.id !== s.id)]); void api.getBattle(id).then(received).catch(api.showError); }} /></Panel>
      </div>
      <Panel className={cn('mt-4', only('scores'))}><h2 className="mb-3 font-semibold text-text-hi">Your submissions · {phase === 'FINISHED' ? 'post-match review' : 'this question'}</h2>{!attempts.length && <p className="text-sm text-muted">Your own submissions will appear here. Sample runs do not score.</p>}{attempts.map((s) => <details key={s.id} className="rule py-3 text-sm"><summary className="cursor-pointer">{s.mode === 'SAMPLES' ? 'Samples · ' : ''}{s.language} · {s.verdict.replaceAll('_',' ')} · {s.testsPassed}/{s.totalTests} tests · {s.executionTimeMs}ms{s.memoryKb != null ? ` · ${(s.memoryKb / 1024).toFixed(1)}MB` : ''}</summary><pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-sm bg-surface p-3 text-xs">{s.sourceCode}</pre></details>)}</Panel>
    </>}
    </div>
  </Page>;
}
