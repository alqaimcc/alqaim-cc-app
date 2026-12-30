import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Save } from 'lucide-react';
import type { LiveBundle, PlayerProfile, TeamProfile, UserRole } from '../store/useClubStore';
import { formatOvers } from '../engine/cricketEngine';

interface OverlayPageProps {
  bundle: LiveBundle;
  players: PlayerProfile[];
  teams: TeamProfile[];
  isAdmin: boolean;
  userRole: UserRole;
  onUpdateTicker: (tickerText: string) => Promise<void>;
}

export function OverlayPage({
  bundle,
  players,
  teams,
  isAdmin,
  userRole,
  onUpdateTicker,
}: OverlayPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const isPure = searchParams.get('pure') === '1';
  const [visiblePopupId, setVisiblePopupId] = useState<number | null>(null);
  const [tickerDraft, setTickerDraft] = useState(bundle.meta.tickerText);
  const [savedNotice, setSavedNotice] = useState(false);

  const { state, meta } = bundle;
  const pName = (id: string) => players.find((p) => p.id === id)?.name || id;
  const striker = state.batters[state.striker_id];
  const nonStriker = state.batters[state.non_striker_id];
  const bowler = state.bowlers[state.current_bowler_id];

  const t1Name = state.team1_name || 'Al Qaim CC';
  const t2Name = state.team2_name || meta.opponent;
  const t1Team = teams.find((t) => t.name === t1Name);
  const t2Team = teams.find((t) => t.name === t2Name);
  const t1Short = t1Team?.shortName || t1Name.slice(0, 4).toUpperCase();
  const t2Short = t2Team?.shortName || t2Name.slice(0, 3).toUpperCase();
  const t1Logo = t1Team?.logoUrl || '/logo.png';
  const t2Logo = t2Team?.logoUrl;

  const battingShort = state.innings_number === 1 ? t1Short : t2Short;
  const bowlingShort = state.innings_number === 1 ? t2Short : t1Short;
  const battingLogo = state.innings_number === 1 ? t1Logo : t2Logo;
  const bowlingLogo = state.innings_number === 1 ? t2Logo : t1Logo;

  useEffect(() => {
    setTickerDraft(meta.tickerText);
  }, [meta.tickerText]);

  useEffect(() => {
    if (!meta.popupEvent) return;
    setVisiblePopupId(meta.popupEvent.id);
    const ms = meta.popupEvent.kind === 'wicket' ? 5000 : 3400;
    const t = setTimeout(() => setVisiblePopupId(null), ms);
    return () => clearTimeout(t);
  }, [meta.popupEvent]);

  const togglePure = () => {
    if (isPure) {
      searchParams.delete('pure');
    } else {
      searchParams.set('pure', '1');
    }
    setSearchParams(searchParams);
  };

  const centerStatusText = state.is_free_hit
    ? 'FREE HIT'
    : state.result_text
      ? state.result_text.toUpperCase()
      : state.innings_number === 2 && state.target !== null
        ? `NEED ${Math.max(0, state.target - state.runs)} RUNS OFF ${state.balls_remaining ?? 0} BALLS`
        : meta.tickerText;

  return (
    <div
      className={`relative min-h-[calc(100vh-64px)] w-full overflow-hidden ${
        isPure ? 'bg-transparent' : 'bg-checker'
      }`}
    >
      {/* Administrator-only Overlay Controls (hidden in PRISM Live Pure mode) */}
      {!isPure && (
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-300">
              PRISM Live Studio URL:{' '}
              <code className="rounded bg-black/40 px-2 py-0.5 text-[#DFB44D]">/overlay?pure=1</code>
            </div>
            <button
              onClick={togglePure}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#DFB44D] px-3 py-1.5 font-display text-xs font-extrabold uppercase text-[#0D1526]"
            >
              <Eye className="h-3.5 w-3.5" /> Enter Pure Broadcast Mode
            </button>
          </div>

          {isAdmin ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#DFB44D]/35 bg-[#182642]/90 p-3">
              <span className="rounded bg-[#DFB44D]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#DFB44D]">
                Admin Overlay Control
              </span>
              <input
                type="text"
                value={tickerDraft}
                onChange={(e) => setTickerDraft(e.target.value)}
                className="flex-1 rounded-lg border border-white/15 bg-[#0D1526] px-3 py-1.5 text-xs text-white outline-none focus:border-[#DFB44D]"
              />
              <button
                onClick={async () => {
                  await onUpdateTicker(tickerDraft);
                  setSavedNotice(true);
                  setTimeout(() => setSavedNotice(false), 2000);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#DFB44D] px-3 py-1.5 text-xs font-bold uppercase text-[#0D1526]"
              >
                <Save className="h-3.5 w-3.5" /> {savedNotice ? 'Saved!' : 'Update Ticker'}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#182642]/70 px-3 py-2 text-xs text-slate-300">
              <Lock className="h-3.5 w-3.5 text-[#DFB44D]" />
              Overlay controls are restricted to <strong>Administrator</strong> (current role: {userRole}).
            </div>
          )}
        </div>
      )}

      {isPure && (
        <button
          onClick={togglePure}
          title="Exit Pure Mode"
          className="fixed bottom-24 right-3 z-50 rounded-full bg-black/40 p-2 text-white/40 hover:text-white"
        >
          <EyeOff className="h-4 w-4" />
        </button>
      )}

      {/* Top-Left LIVE + Club Name Pill */}
      <div
        className={`pointer-events-none ${
          isPure ? 'fixed left-4 top-4' : 'absolute left-4 top-20'
        } z-40 flex items-center shadow-xl`}
      >
        <div className="flex items-center gap-1.5 rounded-l-md bg-[#D61F26] px-3 py-1.5 font-display text-xs font-black uppercase tracking-wider text-white shadow-[0_0_16px_rgba(214,31,38,0.65)]">
          <span className="live-dot h-2 w-2 rounded-full bg-white" />
          LIVE
        </div>
        <div className="rounded-r-md border border-l-0 border-[#DFB44D]/70 bg-[#0D1526]/90 px-3.5 py-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
          AL QAIM CC MAHNIANWALA
        </div>
      </div>

      {/* Top-Right Club Logo + Socials Pill */}
      <div
        className={`pointer-events-none ${
          isPure ? 'fixed right-4 top-3' : 'absolute right-4 top-16'
        } z-40 flex flex-col items-center gap-1.5`}
      >
        <img
          src="/logo.png"
          alt="Al Qaim CC Mahnianwala"
          className="h-16 w-16 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.7)] sm:h-20 sm:w-20"
        />
        <div className="flex items-center gap-2 rounded-full border border-[#DFB44D]/80 bg-[#0D1526]/90 px-3 py-1 shadow-lg">
          {/* YouTube */}
          <span className="flex h-5 w-6 items-center justify-center rounded bg-[#FF0000] text-[10px] font-black text-white">
            ▶
          </span>
          {/* Facebook */}
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1877F2] font-display text-xs font-black text-white">
            f
          </span>
          {/* TikTok */}
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black text-[11px] font-black text-white ring-1 ring-white/30">
            ♪
          </span>
        </div>
      </div>

      {/* Event Popup Burst (FOUR! / SIX! only; Wicket uses the Broadcast Dismissal Lower-Third) */}
      {meta.popupEvent &&
        visiblePopupId === meta.popupEvent.id &&
        meta.popupEvent.kind !== 'wicket' && (
          <div
            key={meta.popupEvent.id}
            className="animate-event-burst pointer-events-none fixed left-1/2 top-1/3 z-50"
          >
            <div className="hud-chamfer border-2 border-white bg-gradient-to-br from-[#046A38] to-[#023E20] px-10 py-5 text-center shadow-2xl">
              <div className="font-display text-5xl font-black italic tracking-wider text-white drop-shadow">
                {meta.popupEvent.title}
              </div>
              <div className="mt-1 font-display text-xs font-bold uppercase tracking-[0.25em] text-[#DFB44D]">
                {meta.popupEvent.sub}
              </div>
            </div>
          </div>
        )}

      {/* End-of-Match Summary Overlay Card (Logos + Result in the end) */}
      {state.status === 'COMPLETED' && state.result_text && (
        <div className="mx-auto mt-6 w-[92%] max-w-2xl rounded-2xl border-2 border-[#0A8748] bg-gradient-to-b from-[#064E29]/95 to-[#032414]/95 p-5 text-center shadow-2xl">
          <div className="font-display text-xs font-bold uppercase tracking-widest text-[#A7F3D0]">
            {meta.tournament} • {meta.stage}
          </div>
          <div className="mt-4 flex items-center justify-around gap-4">
            <div className="flex flex-col items-center">
              <img
                src={t1Logo}
                alt={t1Name}
                className="h-16 w-16 rounded-full border border-white/40 bg-black/30 object-contain p-1"
              />
              <div className="mt-1 text-xs font-bold text-white">{t1Name}</div>
              {bundle.innings1Snapshot && (
                <div className="font-display text-lg font-black text-white">
                  {bundle.innings1Snapshot.scoreDisplay}
                </div>
              )}
            </div>
            <div className="font-display text-sm font-black text-[#A7F3D0]">VS</div>
            <div className="flex flex-col items-center">
              {t2Logo ? (
                <img
                  src={t2Logo}
                  alt={t2Name}
                  className="h-16 w-16 rounded-full border border-white/40 bg-black/30 object-contain p-1"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/40 bg-black/40 font-display text-lg font-black text-white">
                  {t2Short}
                </div>
              )}
              <div className="mt-1 text-xs font-bold text-white">{t2Name}</div>
              <div className="font-display text-lg font-black text-white">
                {state.score_display}
              </div>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-white px-4 py-2 font-display text-sm font-black uppercase text-[#046A38]">
            {state.result_text}
          </div>
        </div>
      )}

      {/* Wicket Dismissal Lower-Third (replaces scorebug for 5s when a batter gets out) */}
      {meta.popupEvent &&
      visiblePopupId === meta.popupEvent.id &&
      meta.popupEvent.kind === 'wicket' ? (
        <div className="fixed bottom-2 left-3 right-3 z-50 select-none">
          <div
            className="relative flex h-[78px] items-stretch overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.75)]"
            style={{
              background: 'linear-gradient(90deg, #035C30 0%, #078546 50%, #046B38 100%)',
            }}
          >
            {/* Left Angled Accent Ribbons */}
            <div className="flex shrink-0 items-stretch">
              <div className="w-2.5 -skew-x-[18deg] bg-white" />
              <div className="w-2 -skew-x-[18deg] bg-[#D61F26]" />
              <div className="w-2 -skew-x-[18deg] bg-[#182642]" />
            </div>

            {/* Batting Team Crest */}
            <div className="flex shrink-0 items-center px-3 sm:px-5">
              {battingLogo ? (
                <img
                  src={battingLogo}
                  alt={battingShort}
                  className="h-14 w-14 shrink-0 object-contain drop-shadow"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15 font-display text-sm font-black text-white">
                  {battingShort}
                </div>
              )}
            </div>

            {/* Right Main Area: Top White/Silver Batter Bar + Bottom Green Dismissal Strip */}
            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div className="flex h-[42px] -skew-x-[18deg] items-center justify-between bg-gradient-to-b from-[#F8FAFC] to-[#E2E8F0] px-6 text-[#0F172A] shadow">
                <div className="flex skew-x-[18deg] items-baseline gap-4">
                  <span className="font-display text-lg font-black uppercase tracking-wide text-slate-950 sm:text-2xl">
                    {meta.popupEvent.batterName || 'OUT'}
                  </span>
                  <span className="font-display text-xl font-black text-slate-950 sm:text-2xl">
                    {meta.popupEvent.batterRuns ?? 0}
                    <span className="ml-1 text-sm font-bold text-slate-600">
                      {meta.popupEvent.batterBalls ?? 0}
                    </span>
                  </span>
                </div>
                <div className="hidden skew-x-[18deg] items-center gap-3 text-xs font-bold uppercase text-slate-600 sm:flex">
                  <span>4s: {meta.popupEvent.batterFours ?? 0}</span>
                  <span>6s: {meta.popupEvent.batterSixes ?? 0}</span>
                </div>
              </div>

              <div className="flex h-[34px] items-center justify-between px-4 sm:px-6">
                <span className="truncate font-display text-xs font-bold uppercase tracking-wider text-emerald-50 sm:text-sm">
                  {meta.popupEvent.dismissalText || meta.popupEvent.sub}
                </span>
                <span className="ml-4 shrink-0 font-display text-xs font-bold uppercase tracking-wider text-emerald-100">
                  {meta.popupEvent.fowText || ''}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Modern Broadcast Lower-Third Scorebug (Full width minus a few px left/right) */
        <div className="fixed bottom-2 left-3 right-3 z-40 select-none">
        <div
          className="relative flex h-[74px] items-stretch overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
          style={{
            background: 'linear-gradient(90deg, #035C30 0%, #078546 48%, #046B38 100%)',
          }}
        >
          {/* Left Angled Accent Ribbons */}
          <div className="flex shrink-0 items-stretch">
            <div className="w-2.5 -skew-x-[18deg] bg-[#D61F26]" />
            <div className="w-2 -skew-x-[18deg] bg-[#182642]" />
            <div className="w-1.5 -skew-x-[18deg] bg-[#DFB44D]" />
          </div>

          {/* Batting Team Crest + Score + Overs + Target */}
          <div className="flex shrink-0 items-center gap-3 px-3 sm:px-5">
            {battingLogo ? (
              <img
                src={battingLogo}
                alt={battingShort}
                className="h-12 w-12 shrink-0 object-contain drop-shadow"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 font-display text-xs font-black text-white">
                {battingShort}
              </div>
            )}

            <div className="flex items-center gap-3">
              <span className="font-display text-lg font-black uppercase tracking-wide text-white sm:text-xl">
                {battingShort}
              </span>

              <div className="leading-none">
                <div className="font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
                  {state.runs}-{state.wickets}
                </div>
                <div className="mt-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-emerald-100">
                  OVERS {formatOvers(state.legal_balls)}
                </div>
              </div>

              {state.innings_number === 2 && state.target !== null && (
                <div className="hidden border-l border-white/20 pl-3 text-left leading-tight sm:block">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                    TARGET
                  </div>
                  <div className="font-display text-sm font-black text-white">{state.target}</div>
                </div>
              )}
            </div>
          </div>

          {/* Center Section: Raised White/Silver Angled Batter Card + Status Line */}
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            {/* Raised Light Batter Inset */}
            <div className="relative mx-auto flex h-[38px] w-full max-w-[540px] -skew-x-[18deg] items-center justify-between bg-gradient-to-b from-[#F8FAFC] to-[#E2E8F0] px-5 text-[#0F172A] shadow-md">
              {/* Non-Striker */}
              <div className="flex min-w-0 flex-1 skew-x-[18deg] items-center justify-between pr-3">
                <span className="truncate font-display text-xs font-extrabold uppercase tracking-wide text-slate-800 sm:text-sm">
                  {pName(state.non_striker_id)}
                </span>
                <span className="ml-2 shrink-0 font-display text-base font-black text-slate-900 sm:text-lg">
                  {nonStriker?.runs ?? 0}
                  <span className="ml-1 text-[11px] font-bold text-slate-500">
                    {nonStriker?.balls_faced ?? 0}
                  </span>
                </span>
              </div>

              {/* Diagonal Divider Slashes */}
              <div className="flex h-full items-stretch gap-1 px-1">
                <div className="w-1 bg-slate-300" />
                <div className="w-1 bg-slate-300" />
              </div>

              {/* Striker */}
              <div className="flex min-w-0 flex-1 skew-x-[18deg] items-center justify-between pl-3">
                <span className="flex min-w-0 items-center gap-1.5 truncate font-display text-xs font-black uppercase tracking-wide text-slate-950 sm:text-sm">
                  <span className="text-[#046A38]">🏏</span>
                  <span className="truncate">{pName(state.striker_id)}</span>
                </span>
                <span className="ml-2 shrink-0 font-display text-base font-black text-slate-950 sm:text-lg">
                  {striker?.runs ?? 0}
                  <span className="ml-1 text-[11px] font-bold text-slate-600">
                    {striker?.balls_faced ?? 0}
                  </span>
                </span>
              </div>
            </div>

            {/* Bottom Center Status / Free Hit / Ticker */}
            <div className="flex h-[32px] items-center justify-center overflow-hidden px-4">
              <div className="truncate font-display text-xs font-extrabold uppercase tracking-widest text-white">
                {centerStatusText}
              </div>
            </div>
          </div>

          {/* Right Section: Bowler Figures + Last Over / Balls */}
          <div className="hidden shrink-0 flex-col justify-center px-4 text-right md:flex">
            <div className="flex items-center justify-end gap-4">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-emerald-100">
                {pName(state.current_bowler_id)}
              </span>
              <span className="font-display text-sm font-black text-white">
                {bowler?.wickets ?? 0}-{bowler?.runs_conceded ?? 0}
                <span className="ml-1.5 text-xs font-bold text-emerald-200">
                  {formatOvers(bowler?.legal_balls ?? 0)}
                </span>
              </span>
            </div>
            <div className="mt-1 flex items-center justify-end gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                RECENT:
              </span>
              {state.last_over_balls.length > 0 ? (
                state.last_over_balls.map((b, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex h-4 min-w-4 items-center justify-center rounded px-1 font-display text-[10px] font-black ${
                      b === 'W'
                        ? 'bg-[#D61F26] text-white'
                        : b === '4' || b === '6'
                          ? 'bg-[#DFB44D] text-[#0D1526]'
                          : 'bg-black/25 text-white'
                    }`}
                  >
                    {b}
                  </span>
                ))
              ) : (
                <span className="font-display text-[11px] font-bold uppercase text-white">
                  0 RUNS
                </span>
              )}
            </div>
          </div>

          {/* Bowling Team Short + Logo + Right Accent Ribbons */}
          <div className="flex shrink-0 items-center gap-2.5 pl-2 pr-3 sm:pr-4">
            <span className="hidden font-display text-lg font-black uppercase tracking-wide text-white sm:inline">
              {bowlingShort}
            </span>
            {bowlingLogo ? (
              <img
                src={bowlingLogo}
                alt={bowlingShort}
                className="h-11 w-11 shrink-0 object-contain drop-shadow"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/40 bg-black/25 font-display text-xs font-black text-white">
                {bowlingShort}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-stretch">
            <div className="w-1.5 -skew-x-[18deg] bg-[#DFB44D]" />
            <div className="w-2.5 -skew-x-[18deg] bg-white" />
            <div className="w-2 -skew-x-[18deg] bg-[#182642]" />
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
