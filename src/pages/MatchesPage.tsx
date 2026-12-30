import { useState } from 'react';
import { Calendar, MapPin, Trophy, X, User as UserIcon } from 'lucide-react';
import type { InningsSnapshot, MatchRecord, PlayerProfile, TeamProfile } from '../store/useClubStore';
import { formatOvers } from '../engine/cricketEngine';

interface MatchesPageProps {
  matches: MatchRecord[];
  players: PlayerProfile[];
  teams: TeamProfile[];
}

type ScorecardTab = 'info' | 'bbb' | 'scorecard' | 'overs' | 'charts';

function TeamBadge({ name, logoUrl }: { name: string; logoUrl?: string }) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        className="h-16 w-16 rounded-full border-2 border-[#DFB44D]/60 bg-[#0D1526] object-contain p-1 shadow-lg sm:h-20 sm:w-20"
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 3);
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#DFB44D]/60 bg-gradient-to-br from-[#182642] to-[#0D1526] font-display text-lg font-black text-[#DFB44D] shadow-lg sm:h-20 sm:w-20">
      {initials}
    </div>
  );
}

export function MatchesPage({ matches, players, teams }: MatchesPageProps) {
  const [selected, setSelected] = useState<MatchRecord | null>(null);
  const [activeTab, setActiveTab] = useState<ScorecardTab>('scorecard');
  const [selectedInnings, setSelectedInnings] = useState<1 | 2>(1);

  const playerName = (id: string, fallback?: string) =>
    fallback || players.find((p) => p.id === id)?.name || id;

  const teamLogo = (name?: string, explicit?: string) =>
    explicit || teams.find((t) => t.name === name)?.logoUrl;

  const openMatch = (m: MatchRecord) => {
    setSelected(m);
    setActiveTab('scorecard');
    setSelectedInnings(m.innings2 ? 2 : 1);
  };

  const getActiveInnings = (m: MatchRecord): InningsSnapshot => {
    if (selectedInnings === 2 && m.innings2) return m.innings2;
    if (m.innings1) return m.innings1;
    return {
      teamName: m.team1Name || 'Al Qaim CC',
      teamLogoUrl: teamLogo(m.team1Name, m.team1LogoUrl),
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      scoreDisplay: m.team1Score,
      target: null,
      extras: { Wd: 0, NB: 0, B: 0, LB: 0, P_bat: 0, P_field: 0 },
      batters: m.batters || {},
      bowlers: m.bowlers || {},
      fallOfWickets: [],
      didNotBatIds: [],
      ballLog: [],
    };
  };

  const splitScore = (scoreStr?: string) => {
    if (!scoreStr) return { score: '—', overs: '0.0' };
    const match = scoreStr.match(/^([^\s(]+)\s*\(([^)]+)\)/);
    return match ? { score: match[1], overs: match[2] } : { score: scoreStr, overs: '' };
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      <div>
        <h1 className="font-display text-2xl font-black uppercase text-[#DFB44D]">
          Match Archive &amp; Full Scorecards
        </h1>
        <p className="text-sm text-slate-300">
          Click any fixture to inspect the Match Summary, Full Scorecard, Fall of Wickets &amp; Bowling figures.
        </p>
      </div>

      {/* Match Cards (with Match Summary Hero style) */}
      <div className="grid gap-5 md:grid-cols-2">
        {matches.map((m) => {
          const t1 = m.team1Name || 'Al Qaim CC';
          const t2 = m.team2Name || m.opponent;
          const s1 = splitScore(m.team1Score);
          const s2 = splitScore(m.team2Score);

          return (
            <div
              key={m.id}
              onClick={() => openMatch(m)}
              className="cursor-pointer overflow-hidden rounded-2xl border border-[#DFB44D]/35 bg-gradient-to-b from-[#182642] via-[#101A2E] to-[#0D1526] shadow-xl transition hover:border-[#DFB44D]"
            >
              <div className="border-b border-white/10 bg-black/25 px-4 py-2 text-center">
                <div className="font-display text-xs font-extrabold uppercase tracking-wider text-white">
                  {m.tournament || 'Al Qaim CC Club Match'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {m.stage || 'Match'} | {m.date}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-5 py-5">
                <div className="flex items-center gap-3">
                  <TeamBadge name={t1} logoUrl={teamLogo(t1, m.team1LogoUrl)} />
                  <div>
                    <div className="text-xs font-bold text-slate-300">{t1}</div>
                    <div className="font-display text-2xl font-black text-white">{s1.score}</div>
                    <div className="text-[11px] text-slate-400">
                      {s1.overs} / {m.overs} ov
                    </div>
                  </div>
                </div>

                <div className="font-display text-sm font-black uppercase text-[#DFB44D]">VS</div>

                <div className="flex items-center gap-3 text-right">
                  <div>
                    <div className="text-xs font-bold text-slate-300">{t2}</div>
                    <div className="font-display text-2xl font-black text-white">{s2.score}</div>
                    <div className="text-[11px] text-slate-400">
                      {s2.overs ? `${s2.overs} / ${m.overs} ov` : '—'}
                    </div>
                  </div>
                  <TeamBadge name={t2} logoUrl={teamLogo(t2, m.team2LogoUrl)} />
                </div>
              </div>

              <div className="border-t border-white/10 bg-[#0D1526]/90 px-4 py-2.5 text-center">
                <div className="font-display text-sm font-extrabold text-[#FFE082]">
                  {m.resultText}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1 text-[#DFB44D]">
                    <Trophy className="h-3 w-3" /> MOTM: {m.motmPlayerName}
                  </span>
                  <span className="font-bold uppercase text-slate-300">Open Full Scorecard →</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Scorecard Modal (matching Screenshot 1 & Screenshot 2) */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#DFB44D]/40 bg-[#121824] shadow-2xl">
            {/* Match Summary Header Banner */}
            <div className="relative border-b border-white/10 bg-gradient-to-b from-[#1E293B] to-[#0D1526] px-5 py-5">
              <button
                onClick={() => setSelected(null)}
                className="absolute right-4 top-4 rounded-lg bg-black/40 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="text-center">
                <div className="font-display text-base font-black uppercase text-white">
                  {selected.tournament || 'Al Qaim CC Club Match'}
                </div>
                <div className="text-xs text-slate-300">
                  {selected.stage || 'Match'} | {selected.date}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-6 sm:gap-10">
                <div className="flex items-center gap-3">
                  <TeamBadge
                    name={selected.team1Name || 'Al Qaim CC'}
                    logoUrl={teamLogo(selected.team1Name, selected.team1LogoUrl)}
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-300">
                      {selected.team1Name || 'Al Qaim CC'}
                    </div>
                    <div className="font-display text-3xl font-black text-white">
                      {splitScore(selected.team1Score).score}
                    </div>
                    <div className="text-xs text-slate-400">
                      {splitScore(selected.team1Score).overs} / {selected.overs} ov
                    </div>
                  </div>
                </div>

                <div className="font-display text-sm font-black text-[#DFB44D]">VS</div>

                <div className="flex items-center gap-3 text-right">
                  <div>
                    <div className="text-xs font-bold text-slate-300">
                      {selected.team2Name || selected.opponent}
                    </div>
                    <div className="font-display text-3xl font-black text-white">
                      {splitScore(selected.team2Score).score}
                    </div>
                    <div className="text-xs text-slate-400">
                      {splitScore(selected.team2Score).overs
                        ? `${splitScore(selected.team2Score).overs} / ${selected.overs} ov`
                        : '—'}
                    </div>
                  </div>
                  <TeamBadge
                    name={selected.team2Name || selected.opponent}
                    logoUrl={teamLogo(selected.team2Name || selected.opponent, selected.team2LogoUrl)}
                  />
                </div>
              </div>

              <div className="mt-4 text-center font-display text-sm font-extrabold text-[#FFE082]">
                {selected.resultText}
              </div>
            </div>

            {/* Sub-Navigation Tabs */}
            <div className="flex flex-wrap border-b border-white/10 bg-[#182642] px-4">
              {(
                [
                  ['info', 'Info'],
                  ['bbb', 'Ball By Ball'],
                  ['scorecard', 'Full Scorecard'],
                  ['overs', 'Over by Over Score'],
                  ['charts', 'Charts'],
                ] as [ScorecardTab, string][]
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`border-b-2 px-4 py-3 text-xs font-bold transition ${
                    activeTab === tab
                      ? 'border-[#D61F26] text-white'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {activeTab === 'info' && (
                <div className="grid gap-3 rounded-xl bg-[#1A202C] p-4 text-sm sm:grid-cols-2">
                  <div className="flex items-center gap-2 text-slate-300">
                    <Calendar className="h-4 w-4 text-[#DFB44D]" /> Date: {selected.date}
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <MapPin className="h-4 w-4 text-[#DFB44D]" /> Venue: {selected.venue}
                  </div>
                  <div className="text-slate-300">Overs: {selected.overs}</div>
                  <div className="text-slate-300">Toss Winner: {selected.tossWinner}</div>
                  <div className="flex items-center gap-2 font-bold text-[#DFB44D]">
                    <Trophy className="h-4 w-4" /> Man of the Match: {selected.motmPlayerName}
                  </div>
                </div>
              )}

              {activeTab === 'scorecard' &&
                (() => {
                  const inn = getActiveInnings(selected);
                  const extrasTotal =
                    inn.extras.B + inn.extras.LB + inn.extras.Wd + inn.extras.NB + inn.extras.P_bat;
                  return (
                    <div className="space-y-4">
                      {/* Team Switcher Pills */}
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => setSelectedInnings(1)}
                          className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                            selectedInnings === 1
                              ? 'bg-[#D61F26] text-white'
                              : 'border border-[#D61F26]/60 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          {selected.team1Name || 'Al Qaim CC'}
                        </button>
                        {selected.innings2 && (
                          <button
                            onClick={() => setSelectedInnings(2)}
                            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                              selectedInnings === 2
                                ? 'bg-[#D61F26] text-white'
                                : 'border border-[#D61F26]/60 text-slate-200 hover:bg-white/10'
                            }`}
                          >
                            {selected.team2Name || selected.opponent}
                          </button>
                        )}
                      </div>

                      {/* Batting Table */}
                      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#1B1F27]">
                        <div className="grid grid-cols-12 bg-[#D61F26] px-4 py-2.5 text-xs font-bold text-white">
                          <div className="col-span-7">
                            {inn.teamName} innings
                            {inn.target ? ` (target: ${inn.target} runs from ${selected.overs} overs)` : ''}
                          </div>
                          <div className="col-span-1 text-right">R</div>
                          <div className="col-span-1 text-right">B</div>
                          <div className="col-span-1 text-right">4s</div>
                          <div className="col-span-1 text-right">6s</div>
                          <div className="col-span-1 text-right">SR</div>
                        </div>

                        <div className="divide-y divide-white/10 text-xs">
                          {Object.values(inn.batters).map((b) => {
                            const sr =
                              b.balls_faced > 0 ? ((b.runs / b.balls_faced) * 100).toFixed(2) : '0.00';
                            return (
                              <div key={b.id} className="grid grid-cols-12 items-center px-4 py-2.5">
                                <div className="col-span-4 flex items-center gap-2 font-bold text-white">
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] text-[#DFB44D]">
                                    <UserIcon className="h-3.5 w-3.5" />
                                  </span>
                                  <span className="truncate">{playerName(b.id, b.name)}</span>
                                </div>
                                <div className="col-span-3 truncate text-slate-300">
                                  {b.is_out ? b.dismissal_text || 'out' : 'not out'}
                                </div>
                                <div className="col-span-1 text-right font-bold text-white">{b.runs}</div>
                                <div className="col-span-1 text-right text-slate-300">{b.balls_faced}</div>
                                <div className="col-span-1 text-right text-slate-300">{b.fours}</div>
                                <div className="col-span-1 text-right text-slate-300">{b.sixes}</div>
                                <div className="col-span-1 text-right text-slate-300">{sr}</div>
                              </div>
                            );
                          })}

                          <div className="grid grid-cols-12 items-center px-4 py-2.5 text-slate-300">
                            <div className="col-span-4 font-bold text-white">Extras</div>
                            <div className="col-span-3">
                              (b {inn.extras.B} lb {inn.extras.LB} w {inn.extras.Wd} nb {inn.extras.NB})
                            </div>
                            <div className="col-span-5 text-right font-bold text-white">{extrasTotal}</div>
                          </div>

                          <div className="grid grid-cols-12 items-center bg-black/25 px-4 py-2.5 font-bold text-white">
                            <div className="col-span-4">Total</div>
                            <div className="col-span-3 font-normal text-slate-300">
                              ({inn.wickets} wickets, {formatOvers(inn.legalBalls)} overs)
                            </div>
                            <div className="col-span-5 text-right text-sm text-[#DFB44D]">{inn.runs}</div>
                          </div>
                        </div>

                        {inn.didNotBatIds.length > 0 && (
                          <div className="border-t border-white/10 px-4 py-2.5 text-xs text-slate-300">
                            <span className="font-bold text-white">Did not bat: </span>
                            {inn.didNotBatIds.map((id) => playerName(id)).join(', ')}
                          </div>
                        )}
                      </div>

                      {/* Bowling Table */}
                      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#1B1F27]">
                        <div className="grid grid-cols-12 bg-[#D61F26] px-4 py-2.5 text-xs font-bold text-white">
                          <div className="col-span-6">Bowling</div>
                          <div className="col-span-1 text-right">O</div>
                          <div className="col-span-1 text-right">M</div>
                          <div className="col-span-1 text-right">R</div>
                          <div className="col-span-1 text-right">W</div>
                          <div className="col-span-2 text-right">Econ</div>
                        </div>
                        <div className="divide-y divide-white/10 text-xs">
                          {Object.values(inn.bowlers).map((w) => {
                            const econ =
                              w.legal_balls > 0
                                ? (w.runs_conceded / (w.legal_balls / 6)).toFixed(2)
                                : '0.00';
                            return (
                              <div key={w.id} className="grid grid-cols-12 items-center px-4 py-2.5">
                                <div className="col-span-6 flex items-center gap-2 font-bold text-white">
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#DFB44D]">
                                    <UserIcon className="h-3.5 w-3.5" />
                                  </span>
                                  <span>{playerName(w.id, w.name)}</span>
                                </div>
                                <div className="col-span-1 text-right text-slate-300">
                                  {formatOvers(w.legal_balls)}
                                </div>
                                <div className="col-span-1 text-right text-slate-300">{w.maidens}</div>
                                <div className="col-span-1 text-right text-slate-300">{w.runs_conceded}</div>
                                <div className="col-span-1 text-right font-bold text-white">{w.wickets}</div>
                                <div className="col-span-2 text-right text-slate-300">{econ}</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Fall of Wickets */}
                      {inn.fallOfWickets.length > 0 && (
                        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#1B1F27]">
                          <div className="bg-[#D61F26] px-4 py-2.5 text-xs font-bold text-white">
                            Fall of Wickets
                          </div>
                          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                            {inn.fallOfWickets.map((f) => (
                              <div
                                key={f.wicket_number}
                                className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#12161F] p-3 text-xs"
                              >
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#DFB44D]">
                                  <UserIcon className="h-4 w-4" />
                                </span>
                                <div>
                                  <div className="font-bold text-white">
                                    {playerName(f.dismissed_batter_id)}
                                  </div>
                                  <div className="text-slate-400">
                                    {f.wicket_number}-{f.team_score}, Over {f.over}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

              {activeTab === 'bbb' && (
                <div className="rounded-xl bg-[#1B1F27] p-4 text-xs text-slate-300">
                  <div className="mb-2 font-bold text-white">Recent Ball-by-Ball Sequence</div>
                  <div className="flex flex-wrap gap-2">
                    {(getActiveInnings(selected).ballLog || []).map((b, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-white/10 px-2.5 py-1 font-display font-bold text-white"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(activeTab === 'overs' || activeTab === 'charts') && (
                <div className="rounded-xl bg-[#1B1F27] p-6 text-center text-xs text-slate-400">
                  Over-by-over progression and run-rate charts will populate automatically for newly
                  scored matches.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
