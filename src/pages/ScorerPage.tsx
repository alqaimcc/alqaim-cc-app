import { useState } from 'react';
import {
  RotateCcw,
  ShieldAlert,
  Trophy,
  Play,
  AlertTriangle,
  CheckCircle2,
  Lock,
  UserPlus,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  calcImpactPoints,
  type LiveBundle,
  type PlayerProfile,
  type TeamProfile,
  type UserRole,
} from '../store/useClubStore';
import {
  formatOvers,
  type CricketEvent,
  type DismissalType,
  type EngineResult,
  type ExtraType,
} from '../engine/cricketEngine';

interface ScorerPageProps {
  user: User | null;
  userRole: UserRole;
  isFirebaseConfigured: boolean;
  bundle: LiveBundle;
  teams: TeamProfile[];
  players: PlayerProfile[];
  onDispatch: (ev: CricketEvent) => Promise<EngineResult>;
  onUndo: () => Promise<void>;
  onStartNewMatch: (opts: {
    tournament?: string;
    stage?: string;
    team1Name?: string;
    opponent: string;
    venue: string;
    maxOvers: number;
    strikerId: string;
    nonStrikerId: string;
    bowlerId: string;
  }) => Promise<void>;
  onStartSecondInnings: (strikerId: string, nonStrikerId: string, bowlerId: string) => Promise<void>;
  onFinalizeMatch: (motmPlayerId: string, resultText: string) => Promise<void>;
  onAddTeam: (name: string) => Promise<TeamProfile>;
  onAddPlayer: (name: string, role?: PlayerProfile['role'], teamId?: string) => Promise<PlayerProfile>;
}

export function ScorerPage({
  user,
  userRole,
  isFirebaseConfigured,
  bundle,
  teams,
  players,
  onDispatch,
  onUndo,
  onStartNewMatch,
  onStartSecondInnings,
  onFinalizeMatch,
  onAddTeam,
  onAddPlayer,
}: ScorerPageProps) {
  const { state, meta } = bundle;
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Extras / Special Run toggles
  const [extraMode, setExtraMode] = useState<ExtraType>('none');
  const [shortRuns, setShortRuns] = useState(0);

  // Wicket Modal
  const [showWicket, setShowWicket] = useState(false);
  const [dismissalType, setDismissalType] = useState<DismissalType>('caught');
  const [dismissedId, setDismissedId] = useState<string>('');
  const [fielderName, setFielderName] = useState<string>('');
  const [incomingId, setIncomingId] = useState<string>('');
  const [incomingCustomName, setIncomingCustomName] = useState<string>('');
  const [preRelease, setPreRelease] = useState(false);

  // New Match Modal (with team existence check & auto-prompt)
  const [showNewMatch, setShowNewMatch] = useState(false);
  const [newTournament, setNewTournament] = useState(meta.tournament || 'Al Qaim CC Club Series 2026');
  const [newStage, setNewStage] = useState(meta.stage || 'League Match');
  const [newTeam1, setNewTeam1] = useState('Al Qaim CC');
  const [newOpponent, setNewOpponent] = useState('Challengers XI');
  const [newVenue, setNewVenue] = useState('Mahnianwala Cricket Ground');
  const [newOvers, setNewOvers] = useState(20);
  const [missingTeamPrompt, setMissingTeamPrompt] = useState<string | null>(null);

  // Missing Player Quick-Add Prompt
  const [missingPlayerName, setMissingPlayerName] = useState<string | null>(null);
  const [missingPlayerRole, setMissingPlayerRole] = useState<PlayerProfile['role']>('All-Rounder');

  // MOTM Finalize Modal
  const [showMotm, setShowMotm] = useState(false);
  const [motmId, setMotmId] = useState('');
  const [resultInput, setResultInput] = useState('');

  // Only Scorer (or Admin) can edit scoring & match options
  if (isFirebaseConfigured && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#DFB44D]/35 bg-[#182642] p-8 shadow-2xl">
          <Lock className="mx-auto h-12 w-12 text-[#DFB44D]" />
          <h2 className="mt-4 font-display text-xl font-black uppercase text-white">
            Scorer Login Required
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Only authenticated club scorers can modify live scoring and match options.
          </p>
        </div>
      </div>
    );
  }

  if (userRole === 'viewer') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#DFB44D]/35 bg-[#182642] p-8 shadow-2xl">
          <Lock className="mx-auto h-12 w-12 text-[#D61F26]" />
          <h2 className="mt-4 font-display text-xl font-black uppercase text-white">
            Scorer Role Required
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            You do not have Scorer permissions to change scoring or match options.
          </p>
        </div>
      </div>
    );
  }

  const pName = (id: string) => players.find((p) => p.id === id)?.name || id;

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const sendEvent = async (ev: CricketEvent) => {
    setErrorMsg(null);
    const res = await onDispatch(ev);
    if (!res.accepted && res.error) {
      setErrorMsg(`${res.error.code}: ${res.error.message}`);
    } else if (res.milestones && res.milestones.length > 0) {
      notify(`Milestone: ${res.milestones.join(', ')}`);
    }
    return res;
  };

  const handleRunTap = async (runs: number) => {
    const isBoundaryFour = extraMode === 'none' && runs === 4;
    const isBoundarySix = extraMode === 'none' && runs === 6;
    const ev: CricketEvent = {
      type: 'delivery',
      extra_type: extraMode,
      runs_off_bat: extraMode === 'none' || extraMode === 'noball_bat' ? runs : 0,
      additional_runs: extraMode !== 'none' && extraMode !== 'noball_bat' ? runs : 0,
      physical_runs: runs,
      short_runs: shortRuns,
      is_boundary_four: isBoundaryFour,
      is_boundary_six: isBoundarySix,
      is_wicket: false,
    };
    const res = await sendEvent(ev);
    if (res.accepted) {
      setExtraMode('none');
      setShortRuns(0);
    }
  };

  const handleWicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalIncomingId = incomingId;

    // If user typed a new player name not in DB, prompt/add first
    if (incomingCustomName.trim()) {
      const existing = players.find(
        (p) => p.name.toLowerCase() === incomingCustomName.trim().toLowerCase()
      );
      if (!existing) {
        setMissingPlayerName(incomingCustomName.trim());
        return;
      }
      finalIncomingId = existing.id;
    }

    const targetDismissed = dismissedId || state.striker_id;
    const res = await sendEvent({
      type: 'delivery',
      extra_type: extraMode,
      runs_off_bat: 0,
      physical_runs: 0,
      pre_release: preRelease,
      is_wicket: true,
      dismissal_type: dismissalType,
      dismissed_batter_id: targetDismissed,
      fielder_id: fielderName || undefined,
      incoming_batter_id: finalIncomingId || undefined,
    });
    if (res.accepted) {
      setShowWicket(false);
      setPreRelease(false);
      setExtraMode('none');
      setIncomingCustomName('');
    }
  };

  const handleNewMatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missingTeam1 = !teams.some(
      (t) => t.name.toLowerCase() === newTeam1.trim().toLowerCase()
    );
    const missingTeam2 = !teams.some(
      (t) => t.name.toLowerCase() === newOpponent.trim().toLowerCase()
    );

    if (missingTeam1) {
      setMissingTeamPrompt(newTeam1.trim());
      return;
    }
    if (missingTeam2) {
      setMissingTeamPrompt(newOpponent.trim());
      return;
    }

    await onStartNewMatch({
      tournament: newTournament,
      stage: newStage,
      team1Name: newTeam1.trim(),
      opponent: newOpponent.trim(),
      venue: newVenue.trim(),
      maxOvers: newOvers,
      strikerId: players[0]?.id || 'P1',
      nonStrikerId: players[1]?.id || 'P2',
      bowlerId: players[2]?.id || 'P3',
    });
    setShowNewMatch(false);
    notify('New match started');
  };

  const openMotmModal = () => {
    const allIds = Array.from(
      new Set([...Object.keys(state.batters), ...Object.keys(state.bowlers)])
    );
    const ranked = allIds
      .map((id) => ({
        id,
        pts: calcImpactPoints(state.batters[id], state.bowlers[id]),
      }))
      .sort((a, b) => b.pts - a.pts);

    setMotmId(ranked[0]?.id || players[0]?.id || 'P1');
    setResultInput(state.result_text || `${state.team1_name || 'Al Qaim CC'} vs ${meta.opponent}`);
    setShowMotm(true);
  };

  const availableIncoming = players.filter(
    (p) => p.id !== state.striker_id && p.id !== state.non_striker_id && !state.batters[p.id]?.is_out
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-5">
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/50 bg-red-500/15 p-3 text-xs font-medium text-red-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}
      {toastMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/15 p-3 text-xs font-medium text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Live Match Header */}
      <div className="rounded-2xl border border-[#DFB44D]/40 bg-[#182642] p-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#D61F26] px-2 py-0.5 font-display text-[10px] font-black uppercase text-white">
                Innings {state.innings_number} • {state.status}
              </span>
              {state.is_free_hit && (
                <span className="rounded bg-[#DFB44D] px-2 py-0.5 font-display text-[10px] font-black uppercase text-[#0D1526]">
                  FREE HIT
                </span>
              )}
            </div>
            <div className="mt-1 font-display text-3xl font-black text-white">
              {state.score_display}
            </div>
            <div className="text-xs text-slate-300">
              {state.team1_name || 'Al Qaim CC'} vs {meta.opponent} • CRR: {state.crr}
              {state.target !== null && ` • Target: ${state.target}`}
              {state.rrr !== null && ` • RRR: ${state.rrr}`}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void onUndo()}
              disabled={state.events.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-xs font-bold uppercase text-white hover:bg-white/10 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#DFB44D]" /> Undo ({state.events.length})
            </button>
            <button
              onClick={() => setShowNewMatch(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFB44D]/40 bg-[#0D1526] px-3 py-2 text-xs font-bold uppercase text-[#DFB44D] hover:bg-[#DFB44D]/10"
            >
              <Play className="h-3.5 w-3.5" /> New Match
            </button>
            <button
              onClick={openMotmModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#DFB44D] px-3 py-2 font-display text-xs font-black uppercase text-[#0D1526] hover:bg-[#FFE082]"
            >
              <Trophy className="h-3.5 w-3.5" /> End &amp; MOTM
            </button>
          </div>
        </div>

        {state.status === 'INNINGS_BREAK' && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[#DFB44D] bg-[#0D1526] p-3">
            <div className="text-xs font-bold text-[#FFE082]">
              Innings 1 Complete! Target for {meta.opponent}: {state.runs + 1}
            </div>
            <button
              onClick={() => {
                const s = players[0]?.id || 'P1';
                const ns = players[1]?.id || 'P2';
                const b = players[2]?.id || 'P3';
                void onStartSecondInnings(s, ns, b);
              }}
              className="rounded-lg bg-[#D61F26] px-3 py-1.5 text-xs font-bold uppercase text-white"
            >
              Start 2nd Innings
            </button>
          </div>
        )}
      </div>

      {/* Active Batters & Bowler */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#182642]/80 p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#DFB44D]">
            At The Crease
          </div>
          <div className="mt-2 space-y-2 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-[#0D1526] px-3 py-2">
              <span className="font-bold text-[#FFE082]">▶ {pName(state.striker_id)}</span>
              <span className="font-display font-bold">
                {state.batters[state.striker_id]?.runs ?? 0} (
                {state.batters[state.striker_id]?.balls_faced ?? 0})
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#0D1526]/60 px-3 py-2 text-slate-300">
              <span>{pName(state.non_striker_id)}</span>
              <span className="font-display font-bold">
                {state.batters[state.non_striker_id]?.runs ?? 0} (
                {state.batters[state.non_striker_id]?.balls_faced ?? 0})
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#182642]/80 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#DFB44D]">
              Bowler {state.prompt_new_bowler ? '(OVER COMPLETE — SELECT NEW BOWLER)' : ''}
            </span>
          </div>
          <select
            value={state.current_bowler_id}
            onChange={(e) =>
              void sendEvent({
                type: 'change_bowler',
                new_bowler_id: e.target.value,
                mid_over_injury: !state.prompt_new_bowler,
              })
            }
            className={`mt-2 w-full rounded-lg border bg-[#0D1526] px-3 py-2 text-sm text-white outline-none ${
              state.prompt_new_bowler ? 'border-[#DFB44D] ring-2 ring-[#DFB44D]/40' : 'border-white/15'
            }`}
          >
            {players.map((p) => {
              const bw = state.bowlers[p.id];
              return (
                <option key={p.id} value={p.id}>
                  {p.name} ({bw ? `${bw.wickets}-${bw.runs_conceded} (${formatOvers(bw.legal_balls)})` : '0-0 (0.0)'})
                </option>
              );
            })}
          </select>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {state.last_over_balls.map((b, i) => (
              <span
                key={i}
                className="rounded bg-white/10 px-2 py-0.5 font-display text-xs font-bold text-white"
              >
                {b}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Scoring Keypad */}
      <div className="rounded-2xl border border-[#DFB44D]/30 bg-[#182642] p-4 shadow-xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['none', 'Normal'],
                ['wide', 'Wide'],
                ['noball_bat', 'No-Ball (Bat)'],
                ['noball_byes', 'NB + Byes'],
                ['bye', 'Bye'],
                ['leg_bye', 'Leg Bye'],
              ] as [ExtraType, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setExtraMode(val)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold uppercase transition ${
                  extraMode === val
                    ? 'bg-[#DFB44D] text-[#0D1526]'
                    : 'bg-[#0D1526] text-slate-300 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 text-xs text-slate-300">
            Short Runs:
            <input
              type="number"
              min={0}
              max={3}
              value={shortRuns}
              onChange={(e) => setShortRuns(Number(e.target.value) || 0)}
              className="w-12 rounded border border-white/15 bg-[#0D1526] px-2 py-1 text-center text-xs text-white"
            />
          </label>
        </div>

        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
          {[0, 1, 2, 3, 4, 6].map((r) => (
            <button
              key={r}
              onClick={() => void handleRunTap(r)}
              className={`rounded-xl py-4 font-display text-xl font-black shadow transition active:scale-95 ${
                r === 4 || r === 6
                  ? 'bg-[#DFB44D] text-[#0D1526] hover:bg-[#FFE082]'
                  : 'border border-white/15 bg-[#0D1526] text-white hover:bg-white/10'
              }`}
            >
              {r}
            </button>
          ))}
          <button
            onClick={() => {
              setDismissedId(state.striker_id);
              setIncomingId(availableIncoming[0]?.id || '');
              setShowWicket(true);
            }}
            className="col-span-2 rounded-xl bg-[#D61F26] py-4 font-display text-base font-black uppercase text-white shadow hover:bg-red-700 active:scale-95 sm:col-span-1"
          >
            WICKET
          </button>
        </div>
      </div>

      {/* Wicket Modal */}
      {showWicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleWicketSubmit}
            className="w-full max-w-md space-y-3 rounded-2xl border border-[#D61F26] bg-[#182642] p-5 shadow-2xl"
          >
            <div className="flex items-center gap-2 font-display text-lg font-black uppercase text-[#DFB44D]">
              <ShieldAlert className="h-5 w-5 text-[#D61F26]" /> Record Wicket
            </div>

            <div>
              <label className="text-xs text-slate-300">Dismissal Type</label>
              <select
                value={dismissalType}
                onChange={(e) => setDismissalType(e.target.value as DismissalType)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
              >
                <option value="caught">Caught</option>
                <option value="bowled">Bowled</option>
                <option value="lbw">LBW</option>
                <option value="run_out">Run Out</option>
                <option value="stumped">Stumped</option>
                <option value="hit_wicket">Hit Wicket</option>
                <option value="hit_ball_twice">Hit Ball Twice</option>
                <option value="obstructing_the_field">Obstructing the Field</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-300">Dismissed Batter</label>
              <select
                value={dismissedId}
                onChange={(e) => setDismissedId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
              >
                <option value={state.striker_id}>{pName(state.striker_id)} (Striker)</option>
                <option value={state.non_striker_id}>{pName(state.non_striker_id)} (Non-Striker)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-300">Incoming Batter (from DB)</label>
              <select
                value={incomingId}
                onChange={(e) => setIncomingId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
              >
                {availableIncoming.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Or type new player name if not in list..."
                value={incomingCustomName}
                onChange={(e) => setIncomingCustomName(e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs text-slate-300">Fielder (optional)</label>
              <input
                type="text"
                placeholder="Fielder name or ID"
                value={fielderName}
                onChange={(e) => setFielderName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={preRelease}
                onChange={(e) => setPreRelease(e.target.checked)}
              />
              Pre-release non-striker run out (Mankad — ball not bowled)
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowWicket(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#D61F26] px-4 py-2 text-xs font-bold uppercase text-white"
              >
                Confirm Wicket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Match Modal */}
      {showNewMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleNewMatchSubmit}
            className="w-full max-w-md space-y-3 rounded-2xl border border-[#DFB44D]/40 bg-[#182642] p-5 shadow-2xl"
          >
            <h3 className="font-display text-lg font-black uppercase text-[#DFB44D]">
              Start New Match
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newTournament}
                onChange={(e) => setNewTournament(e.target.value)}
                placeholder="Tournament Name"
                className="rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={newStage}
                onChange={(e) => setNewStage(e.target.value)}
                placeholder="Stage (e.g. Final)"
                className="rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-xs text-white"
              />
            </div>
            <input
              type="text"
              required
              list="club-teams-list"
              value={newTeam1}
              onChange={(e) => setNewTeam1(e.target.value)}
              placeholder="Home Team"
              className="w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              list="club-teams-list"
              value={newOpponent}
              onChange={(e) => setNewOpponent(e.target.value)}
              placeholder="Opponent Team"
              className="w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
            />
            <datalist id="club-teams-list">
              {teams.map((t) => (
                <option key={t.id} value={t.name} />
              ))}
            </datalist>
            <input
              type="text"
              required
              value={newVenue}
              onChange={(e) => setNewVenue(e.target.value)}
              placeholder="Venue"
              className="w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
            />
            <input
              type="number"
              min={1}
              max={50}
              value={newOvers}
              onChange={(e) => setNewOvers(Number(e.target.value) || 20)}
              className="w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewMatch(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#DFB44D] px-4 py-2 text-xs font-black uppercase text-[#0D1526]"
              >
                Start Match
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Prompt to Add Missing Team to Club DB */}
      {missingTeamPrompt && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-2xl border border-[#DFB44D] bg-[#182642] p-5 shadow-2xl">
            <div className="flex items-center gap-2 font-display text-sm font-black uppercase text-[#DFB44D]">
              <UserPlus className="h-4 w-4" /> Team Not Found in Database
            </div>
            <p className="text-xs text-slate-300">
              Team <strong className="text-white">"{missingTeamPrompt}"</strong> does not exist in the
              club database yet. Add it now so it is saved for future matches?
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setMissingTeamPrompt(null)}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await onAddTeam(missingTeamPrompt);
                  notify(`Team "${missingTeamPrompt}" added to club database!`);
                  setMissingTeamPrompt(null);
                }}
                className="rounded-lg bg-[#DFB44D] px-3 py-1.5 text-xs font-black uppercase text-[#0D1526]"
              >
                Add Team to Database
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prompt to Add Missing Player to Club DB */}
      {missingPlayerName && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-2xl border border-[#DFB44D] bg-[#182642] p-5 shadow-2xl">
            <div className="flex items-center gap-2 font-display text-sm font-black uppercase text-[#DFB44D]">
              <UserPlus className="h-4 w-4" /> Player Not Found in Database
            </div>
            <p className="text-xs text-slate-300">
              Player <strong className="text-white">"{missingPlayerName}"</strong> does not exist in
              the club database. Add them now?
            </p>
            <select
              value={missingPlayerRole}
              onChange={(e) => setMissingPlayerRole(e.target.value as PlayerProfile['role'])}
              className="w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-xs text-white"
            >
              <option value="Batter">Batter</option>
              <option value="Bowler">Bowler</option>
              <option value="All-Rounder">All-Rounder</option>
              <option value="Wicket-Keeper">Wicket-Keeper</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setMissingPlayerName(null)}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const created = await onAddPlayer(missingPlayerName, missingPlayerRole);
                  setIncomingId(created.id);
                  setIncomingCustomName('');
                  notify(`Player "${created.name}" added to club database!`);
                  setMissingPlayerName(null);
                }}
                className="rounded-lg bg-[#DFB44D] px-3 py-1.5 text-xs font-black uppercase text-[#0D1526]"
              >
                Add Player to Database
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smart MOTM & Finalize Modal */}
      {showMotm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg space-y-4 rounded-2xl border border-[#DFB44D]/40 bg-[#182642] p-5 shadow-2xl">
            <h3 className="font-display text-lg font-black uppercase text-[#DFB44D]">
              End Match &amp; Smart MOTM
            </h3>
            <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl bg-[#0D1526] p-3 text-xs">
              {Array.from(new Set([...Object.keys(state.batters), ...Object.keys(state.bowlers)]))
                .map((id) => ({
                  id,
                  pts: calcImpactPoints(state.batters[id], state.bowlers[id]),
                }))
                .sort((a, b) => b.pts - a.pts)
                .map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span className="font-bold text-white">{pName(item.id)}</span>
                    <span className="text-[#DFB44D]">{item.pts} Impact Pts</span>
                  </div>
                ))}
            </div>
            <div>
              <label className="text-xs text-slate-300">Man of the Match</label>
              <select
                value={motmId}
                onChange={(e) => setMotmId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-300">Match Result Summary</label>
              <input
                type="text"
                value={resultInput}
                onChange={(e) => setResultInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowMotm(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await onFinalizeMatch(motmId, resultInput);
                  setShowMotm(false);
                  notify('Match finalized & career stats updated!');
                }}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-black uppercase text-[#0D1526]"
              >
                Finalize &amp; Save Match
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
