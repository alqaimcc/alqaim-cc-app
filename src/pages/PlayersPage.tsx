import { useState } from 'react';
import { Award, Plus, Search, TrendingUp } from 'lucide-react';
import type { PlayerProfile } from '../store/useClubStore';

interface PlayersPageProps {
  players: PlayerProfile[];
  canEdit: boolean;
  onAddPlayer: (name: string, role: PlayerProfile['role']) => Promise<unknown>;
}

export function PlayersPage({ players, canEdit, onAddPlayer }: PlayersPageProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<PlayerProfile['role']>('All-Rounder');

  const filtered = players.filter((p) => {
    const matchesName = p.name.toLowerCase().includes(query.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || p.role === roleFilter;
    return matchesName && matchesRole;
  });

  const topBatter = [...players].sort((a, b) => b.totalRuns - a.totalRuns)[0];
  const topBowler = [...players].sort((a, b) => b.wickets - a.wickets)[0];
  const topMotm = [...players].sort((a, b) => b.motmCount - a.motmCount)[0];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onAddPlayer(newName.trim(), newRole);
    setNewName('');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#DFB44D]/35 bg-gradient-to-r from-[#182642] via-[#0D1526] to-[#182642] p-6 shadow-xl">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-4">
            <img src="/logo.png" alt="Al Qaim CC" className="h-20 w-20 object-contain" />
            <div>
              <span className="inline-block rounded-full bg-[#D61F26] px-2.5 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-widest text-white">
                Official Club Roster
              </span>
              <h1 className="mt-1 font-display text-2xl font-black uppercase tracking-wide text-white sm:text-3xl">
                Al Qaim CC Mahnianwala
              </h1>
              <p className="text-sm text-slate-300">
                Career batting, bowling, strike rates, economy &amp; Man of the Match leaderboards.
              </p>
            </div>
          </div>

          <div className="grid w-full grid-cols-3 gap-3 md:w-auto">
            <div className="rounded-xl border border-[#DFB44D]/30 bg-[#0D1526]/80 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-[#DFB44D]">Top Scorer</div>
              <div className="mt-1 truncate font-display text-sm font-extrabold">{topBatter?.name ?? '—'}</div>
              <div className="text-xs text-slate-300">{topBatter?.totalRuns ?? 0} runs</div>
            </div>
            <div className="rounded-xl border border-[#DFB44D]/30 bg-[#0D1526]/80 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-[#DFB44D]">Top Wickets</div>
              <div className="mt-1 truncate font-display text-sm font-extrabold">{topBowler?.name ?? '—'}</div>
              <div className="text-xs text-slate-300">{topBowler?.wickets ?? 0} wkts</div>
            </div>
            <div className="rounded-xl border border-[#DFB44D]/30 bg-[#0D1526]/80 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-[#DFB44D]">Most MOTM</div>
              <div className="mt-1 truncate font-display text-sm font-extrabold">{topMotm?.name ?? '—'}</div>
              <div className="text-xs text-slate-300">{topMotm?.motmCount ?? 0} trophies</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Add Player */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search player..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#182642] py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-[#DFB44D]"
            />
          </div>
          {['ALL', 'Batter', 'Bowler', 'All-Rounder', 'Wicket-Keeper'].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase transition ${
                roleFilter === r
                  ? 'bg-[#DFB44D] text-[#0D1526]'
                  : 'border border-white/10 bg-[#182642] text-slate-300 hover:bg-white/10'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {canEdit && (
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="New player name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#182642] px-3 py-1.5 text-sm text-white outline-none focus:border-[#DFB44D]"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as PlayerProfile['role'])}
              className="rounded-lg border border-white/15 bg-[#182642] px-2.5 py-1.5 text-sm text-white outline-none"
            >
              <option value="Batter">Batter</option>
              <option value="Bowler">Bowler</option>
              <option value="All-Rounder">All-Rounder</option>
              <option value="Wicket-Keeper">Wicket-Keeper</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-[#D61F26] px-3 py-1.5 text-xs font-bold uppercase text-white hover:bg-red-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        )}
      </div>

      {/* Player Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => {
          const sr = p.ballsFaced > 0 ? ((p.totalRuns / p.ballsFaced) * 100).toFixed(1) : '0.0';
          const econ = p.ballsBowled > 0 ? (p.runsConceded / (p.ballsBowled / 6)).toFixed(2) : '0.00';
          return (
            <div
              key={p.id}
              className="rounded-2xl border border-[#DFB44D]/25 bg-[#182642]/80 p-5 shadow-lg transition hover:border-[#DFB44D]/60"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-white">{p.name}</h3>
                  <span className="inline-block rounded bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#DFB44D]">
                    {p.role}
                  </span>
                </div>
                {p.motmCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DFB44D]/20 px-2.5 py-1 text-xs font-bold text-[#DFB44D]">
                    <Award className="h-3.5 w-3.5" /> {p.motmCount} MOTM
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#0D1526]/80 p-3 text-center">
                <div>
                  <div className="text-[10px] uppercase text-slate-400">Matches</div>
                  <div className="font-display text-base font-bold text-white">{p.totalMatches}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-400">Runs (HS)</div>
                  <div className="font-display text-base font-bold text-[#DFB44D]">
                    {p.totalRuns} <span className="text-xs text-slate-400">({p.highestScore})</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-400">Wickets</div>
                  <div className="font-display text-base font-bold text-emerald-400">{p.wickets}</div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5 text-[#DFB44D]" /> SR: {sr}
                </span>
                <span>4s/6s: {p.fours}/{p.sixes}</span>
                <span>Econ: {econ}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
