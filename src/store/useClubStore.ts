import { useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  addDoc,
  updateDoc,
  increment,
} from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured, APP_ID } from '../lib/firebase';
import {
  applyEvent,
  undoLastEvent,
  DEFAULT_MATCH_CONFIG,
  type CricketEvent,
  type MatchConfig,
  type ScorecardState,
  type EngineResult,
  type BatterStat,
  type BowlerStat,
  type ExtrasLedger,
  type FallOfWicket,
} from '../engine/cricketEngine';

export type UserRole = 'admin' | 'scorer' | 'viewer';

export interface TeamProfile {
  id: string;
  name: string;
  shortName: string;
  logoUrl?: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  teamId?: string;
  role: 'Batter' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper';
  photoUrl?: string;
  totalMatches: number;
  totalRuns: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  highestScore: number;
  wickets: number;
  runsConceded: number;
  ballsBowled: number;
  motmCount: number;
}

export interface InningsSnapshot {
  teamName: string;
  teamLogoUrl?: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  scoreDisplay: string;
  target: number | null;
  extras: ExtrasLedger;
  batters: Record<string, BatterStat>;
  bowlers: Record<string, BowlerStat>;
  fallOfWickets: FallOfWicket[];
  didNotBatIds: string[];
  ballLog: string[];
}

export interface MatchRecord {
  id: string;
  tournament?: string;
  stage?: string;
  opponent: string;
  team1Name?: string;
  team2Name?: string;
  team1LogoUrl?: string;
  team2LogoUrl?: string;
  date: string;
  venue: string;
  overs: number;
  tossWinner: string;
  status: 'live' | 'completed';
  resultText: string;
  motmPlayerId: string;
  motmPlayerName: string;
  team1Score: string;
  team2Score?: string;
  innings1?: InningsSnapshot;
  innings2?: InningsSnapshot;
  batters: Record<string, BatterStat>;
  bowlers: Record<string, BowlerStat>;
  superOver?: ScorecardState['super_over'];
}

export interface LiveBroadcastMeta {
  tournament: string;
  stage: string;
  opponent: string;
  venue: string;
  tickerText: string;
  showSocialBanner: boolean;
  popupEvent: {
    id: number;
    title: string;
    sub: string;
    kind: 'four' | 'six' | 'wicket';
    batterName?: string;
    batterRuns?: number;
    batterBalls?: number;
    batterFours?: number;
    batterSixes?: number;
    dismissalText?: string;
    fowText?: string;
  } | null;
}

export interface LiveBundle {
  config: MatchConfig;
  initialState: ScorecardState;
  state: ScorecardState;
  innings1Snapshot?: InningsSnapshot | null;
  meta: LiveBroadcastMeta;
}

const SEED_TEAMS: TeamProfile[] = [
  { id: 'T1', name: 'Al Qaim CC', shortName: 'AQCC', logoUrl: '/logo.png' },
  { id: 'T2', name: 'Sargodha Stallions', shortName: 'SGS', logoUrl: '' },
  { id: 'T3', name: 'Challengers XI', shortName: 'CHX', logoUrl: '' },
];

const SEED_PLAYERS: PlayerProfile[] = [
  { id: 'P1', name: 'Ali Raza', teamId: 'T1', role: 'All-Rounder', totalMatches: 18, totalRuns: 642, ballsFaced: 438, fours: 58, sixes: 27, highestScore: 89, wickets: 21, runsConceded: 412, ballsBowled: 360, motmCount: 5 },
  { id: 'P2', name: 'Usman Tariq', teamId: 'T1', role: 'Batter', totalMatches: 16, totalRuns: 578, ballsFaced: 401, fours: 64, sixes: 18, highestScore: 94, wickets: 2, runsConceded: 64, ballsBowled: 48, motmCount: 3 },
  { id: 'P3', name: 'Hamza Malik', teamId: 'T1', role: 'Bowler', totalMatches: 17, totalRuns: 145, ballsFaced: 112, fours: 12, sixes: 6, highestScore: 31, wickets: 32, runsConceded: 389, ballsBowled: 396, motmCount: 4 },
  { id: 'P4', name: 'Bilal Ahmed', teamId: 'T1', role: 'Wicket-Keeper', totalMatches: 15, totalRuns: 410, ballsFaced: 318, fours: 42, sixes: 11, highestScore: 72, wickets: 0, runsConceded: 0, ballsBowled: 0, motmCount: 2 },
  { id: 'P5', name: 'Zain Abbas', teamId: 'T1', role: 'Bowler', totalMatches: 14, totalRuns: 88, ballsFaced: 74, fours: 7, sixes: 3, highestScore: 24, wickets: 24, runsConceded: 310, ballsBowled: 312, motmCount: 2 },
  { id: 'P6', name: 'Saad Khan', teamId: 'T1', role: 'All-Rounder', totalMatches: 12, totalRuns: 305, ballsFaced: 230, fours: 28, sixes: 14, highestScore: 63, wickets: 14, runsConceded: 240, ballsBowled: 210, motmCount: 1 },
];

const SEED_MATCHES: MatchRecord[] = [
  {
    id: 'M1',
    tournament: 'Mahnianwala Champions Trophy 2026',
    stage: 'Final',
    opponent: 'Sargodha Stallions',
    team1Name: 'Al Qaim CC',
    team2Name: 'Sargodha Stallions',
    team1LogoUrl: '/logo.png',
    date: '2026-12-20',
    venue: 'Mahnianwala Cricket Ground',
    overs: 20,
    tossWinner: 'Al Qaim CC',
    status: 'completed',
    resultText: 'Al Qaim CC won by 24 runs',
    motmPlayerId: 'P1',
    motmPlayerName: 'Ali Raza',
    team1Score: '176/5 (20.0)',
    team2Score: '152/8 (20.0)',
    innings1: {
      teamName: 'Al Qaim CC',
      teamLogoUrl: '/logo.png',
      runs: 176,
      wickets: 5,
      legalBalls: 120,
      scoreDisplay: '176/5 (20.0)',
      target: null,
      extras: { Wd: 6, NB: 2, B: 1, LB: 3, P_bat: 0, P_field: 0 },
      batters: {
        P1: { id: 'P1', name: 'Ali Raza', runs: 74, balls_faced: 44, fours: 7, sixes: 4, is_out: false },
        P2: { id: 'P2', name: 'Usman Tariq', runs: 48, balls_faced: 35, fours: 6, sixes: 1, is_out: true, dismissal_text: 'c Fielder b Bowler' },
        P4: { id: 'P4', name: 'Bilal Ahmed', runs: 42, balls_faced: 29, fours: 4, sixes: 2, is_out: true, dismissal_text: 'b Bowler' },
      },
      bowlers: {
        P3: { id: 'P3', name: 'Hamza Malik', legal_balls: 24, maidens: 1, runs_conceded: 22, wickets: 3 },
      },
      fallOfWickets: [
        { wicket_number: 1, team_score: 88, over: '10.2', dismissed_batter_id: 'P2' },
        { wicket_number: 2, team_score: 145, over: '16.4', dismissed_batter_id: 'P4' },
      ],
      didNotBatIds: ['P3', 'P5', 'P6'],
      ballLog: ['1', '4', '0', '6', '1', 'W'],
    },
    innings2: {
      teamName: 'Sargodha Stallions',
      runs: 152,
      wickets: 8,
      legalBalls: 120,
      scoreDisplay: '152/8 (20.0)',
      target: 177,
      extras: { Wd: 4, NB: 1, B: 0, LB: 2, P_bat: 0, P_field: 0 },
      batters: {},
      bowlers: {
        P3: { id: 'P3', name: 'Hamza Malik', legal_balls: 24, maidens: 1, runs_conceded: 22, wickets: 3 },
        P1: { id: 'P1', name: 'Ali Raza', legal_balls: 24, maidens: 0, runs_conceded: 28, wickets: 2 },
      },
      fallOfWickets: [],
      didNotBatIds: [],
      ballLog: ['0', '1', 'W', '4', '0', '2'],
    },
    batters: {
      P1: { id: 'P1', name: 'Ali Raza', runs: 74, balls_faced: 44, fours: 7, sixes: 4, is_out: false },
      P2: { id: 'P2', name: 'Usman Tariq', runs: 48, balls_faced: 35, fours: 6, sixes: 1, is_out: true, dismissal_text: 'c Fielder b Bowler' },
    },
    bowlers: {
      P3: { id: 'P3', name: 'Hamza Malik', legal_balls: 24, maidens: 1, runs_conceded: 22, wickets: 3 },
      P1: { id: 'P1', name: 'Ali Raza', legal_balls: 24, maidens: 0, runs_conceded: 28, wickets: 2 },
    },
  },
];

export function createInitialScorecard(
  strikerId = 'P1',
  nonStrikerId = 'P2',
  bowlerId = 'P3',
  team1Name = 'Al Qaim CC',
  team2Name = 'Challengers XI',
  maxOvers = 20
): ScorecardState {
  return {
    innings_number: 1,
    team1_name: team1Name,
    team2_name: team2Name,
    runs: 0,
    wickets: 0,
    legal_balls: 0,
    score_display: '0/0 (0.0)',
    target: null,
    status: 'LIVE',
    striker_id: strikerId,
    non_striker_id: nonStrikerId,
    current_bowler_id: bowlerId,
    previous_over_bowlers: [],
    current_over_bowlers: [bowlerId],
    current_over_bowler_runs: 0,
    current_over_legal_balls: 0,
    is_free_hit: false,
    extras: { Wd: 0, NB: 0, B: 0, LB: 0, P_bat: 0, P_field: 0 },
    batters: {
      [strikerId]: { id: strikerId, runs: 0, balls_faced: 0, fours: 0, sixes: 0, is_out: false },
      [nonStrikerId]: { id: nonStrikerId, runs: 0, balls_faced: 0, fours: 0, sixes: 0, is_out: false },
    },
    bowlers: {
      [bowlerId]: { id: bowlerId, legal_balls: 0, maidens: 0, runs_conceded: 0, wickets: 0 },
    },
    fall_of_wickets: [],
    last_over_balls: [],
    prompt_new_bowler: false,
    crr: 0,
    rrr: null,
    balls_remaining: maxOvers * 6,
    result_text: null,
    milestones: [],
    super_over: null,
    events: [],
  };
}

function createDefaultBundle(): LiveBundle {
  const initialState = createInitialScorecard('P1', 'P2', 'P3', 'Al Qaim CC', 'Challengers XI', 20);
  return {
    config: { ...DEFAULT_MATCH_CONFIG },
    initialState,
    state: initialState,
    innings1Snapshot: null,
    meta: {
      tournament: 'Al Qaim CC Club Series 2026',
      stage: 'League Match',
      opponent: 'Challengers XI',
      venue: 'Mahnianwala Cricket Ground',
      tickerText: 'AL QAIM CRICKET CLUB MAHNIANWALA • LIVE BROADCAST & SCORECARD HUB • SUBSCRIBE ON YOUTUBE, FACEBOOK & TIKTOK',
      showSocialBanner: true,
      popupEvent: null,
    },
  };
}

export function calcImpactPoints(batter?: BatterStat, bowler?: BowlerStat): number {
  let pts = 0;
  if (batter) {
    pts += batter.runs;
    pts += batter.fours * 1;
    pts += batter.sixes * 2;
    if (batter.runs >= 100) pts += 25;
    else if (batter.runs >= 50) pts += 10;
  }
  if (bowler) {
    pts += bowler.wickets * 20;
    if (bowler.wickets >= 5) pts += 20;
    else if (bowler.wickets >= 3) pts += 10;
    if (bowler.legal_balls >= 6) {
      const econ = bowler.runs_conceded / (bowler.legal_balls / 6);
      if (econ < 6.0) pts += 5;
    }
  }
  return pts;
}

const LS_TEAMS = 'alqaim_teams_v3';
const LS_PLAYERS = 'alqaim_players_v3';
const LS_MATCHES = 'alqaim_matches_v3';
const LS_LIVE = 'alqaim_live_v3';
const LS_ROLE = 'alqaim_role_v3';
const BC_CHANNEL = 'alqaim_cc_sync_v3';

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function useClubStore() {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<UserRole>(() => readLS(LS_ROLE, 'admin'));
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [teams, setTeams] = useState<TeamProfile[]>(() => readLS(LS_TEAMS, SEED_TEAMS));
  const [players, setPlayers] = useState<PlayerProfile[]>(() => readLS(LS_PLAYERS, SEED_PLAYERS));
  const [matches, setMatches] = useState<MatchRecord[]>(() => readLS(LS_MATCHES, SEED_MATCHES));
  const [bundle, setBundle] = useState<LiveBundle>(() => readLS(LS_LIVE, createDefaultBundle()));

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Listen to user role in Firestore if signed in
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) return;
    const roleRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'roles', user.uid);
    const unsub = onSnapshot(roleRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as { role?: UserRole };
        if (data.role) setUserRole(data.role);
      } else {
        // Default authenticated user role is 'scorer' unless promoted to 'admin'
        setUserRole('scorer');
      }
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (isFirebaseConfigured && db) {
      const teamsRef = collection(db, 'artifacts', APP_ID, 'public', 'data', 'teams');
      const playersRef = collection(db, 'artifacts', APP_ID, 'public', 'data', 'players');
      const matchesRef = collection(db, 'artifacts', APP_ID, 'public', 'data', 'matches');
      const liveRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'live_state', 'current');

      const u0 = onSnapshot(teamsRef, (snap) => {
        if (!snap.empty) {
          setTeams(snap.docs.map((d) => ({ ...(d.data() as TeamProfile), id: d.id })));
        }
      });
      const u1 = onSnapshot(playersRef, (snap) => {
        if (!snap.empty) {
          setPlayers(snap.docs.map((d) => ({ ...(d.data() as PlayerProfile), id: d.id })));
        }
      });
      const u2 = onSnapshot(matchesRef, (snap) => {
        if (!snap.empty) {
          setMatches(snap.docs.map((d) => ({ ...(d.data() as MatchRecord), id: d.id })));
        }
      });
      const u3 = onSnapshot(liveRef, (snap) => {
        if (snap.exists()) {
          setBundle(snap.data() as LiveBundle);
        }
      });
      return () => {
        u0();
        u1();
        u2();
        u3();
      };
    }

    const bc = 'BroadcastChannel' in window ? new BroadcastChannel(BC_CHANNEL) : null;
    if (bc) {
      bc.onmessage = (ev) => {
        if (ev.data?.type === 'LIVE_UPDATE') setBundle(ev.data.payload);
        if (ev.data?.type === 'PLAYERS_UPDATE') setPlayers(ev.data.payload);
        if (ev.data?.type === 'MATCHES_UPDATE') setMatches(ev.data.payload);
        if (ev.data?.type === 'TEAMS_UPDATE') setTeams(ev.data.payload);
      };
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === LS_LIVE && e.newValue) setBundle(JSON.parse(e.newValue));
      if (e.key === LS_PLAYERS && e.newValue) setPlayers(JSON.parse(e.newValue));
      if (e.key === LS_MATCHES && e.newValue) setMatches(JSON.parse(e.newValue));
      if (e.key === LS_TEAMS && e.newValue) setTeams(JSON.parse(e.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => {
      bc?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const persistBundle = useCallback(async (next: LiveBundle) => {
    setBundle(next);
    localStorage.setItem(LS_LIVE, JSON.stringify(next));
    if ('BroadcastChannel' in window) {
      const bc = new BroadcastChannel(BC_CHANNEL);
      bc.postMessage({ type: 'LIVE_UPDATE', payload: next });
      bc.close();
    }
    if (isFirebaseConfigured && db) {
      const liveRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'live_state', 'current');
      await setDoc(liveRef, next);
    }
  }, []);

  const switchLocalRole = useCallback(
    async (role: UserRole) => {
      setUserRole(role);
      localStorage.setItem(LS_ROLE, JSON.stringify(role));
      if (isFirebaseConfigured && db && user) {
        const roleRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'roles', user.uid);
        await setDoc(roleRef, { role, email: user.email || '' }, { merge: true });
      }
    },
    [user]
  );

  const addTeam = useCallback(
    async (name: string, shortName?: string, logoUrl?: string): Promise<TeamProfile> => {
      const existing = teams.find((t) => t.name.toLowerCase() === name.trim().toLowerCase());
      if (existing) return existing;

      const cleanShort =
        shortName?.trim() ||
        name
          .trim()
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
          .slice(0, 4);

      const newTeam: TeamProfile = {
        id: `T${Date.now()}`,
        name: name.trim(),
        shortName: cleanShort,
        logoUrl: logoUrl || '',
      };

      if (isFirebaseConfigured && db) {
        const ref = await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'teams'), newTeam);
        newTeam.id = ref.id;
      } else {
        const next = [...teams, newTeam];
        setTeams(next);
        localStorage.setItem(LS_TEAMS, JSON.stringify(next));
      }
      return newTeam;
    },
    [teams]
  );

  const addPlayer = useCallback(
    async (
      name: string,
      role: PlayerProfile['role'] = 'All-Rounder',
      teamId?: string
    ): Promise<PlayerProfile> => {
      const existing = players.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
      if (existing) return existing;

      const newP: PlayerProfile = {
        id: `P${Date.now()}`,
        name: name.trim(),
        teamId: teamId || 'T1',
        role,
        totalMatches: 0,
        totalRuns: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        highestScore: 0,
        wickets: 0,
        runsConceded: 0,
        ballsBowled: 0,
        motmCount: 0,
      };
      if (isFirebaseConfigured && db) {
        const ref = await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'players'), newP);
        newP.id = ref.id;
      } else {
        const next = [...players, newP];
        setPlayers(next);
        localStorage.setItem(LS_PLAYERS, JSON.stringify(next));
      }
      return newP;
    },
    [players]
  );

  const dispatchEvent = useCallback(
    async (event: CricketEvent): Promise<EngineResult> => {
      const res = applyEvent(bundle.config, bundle.state, event);
      if (!res.accepted) return res;

      let popupEvent = bundle.meta.popupEvent;
      if (event.type === 'delivery') {
        if (event.is_wicket) {
          const dId = event.dismissed_batter_id || bundle.state.striker_id;
          const dBatter = res.state.batters[dId];
          const bName = players.find((p) => p.id === dId)?.name || dId;
          const bowlerName =
            players.find((p) => p.id === bundle.state.current_bowler_id)?.name ||
            bundle.state.current_bowler_id;
          const fName = event.fielder_id
            ? players.find((p) => p.id === event.fielder_id)?.name || event.fielder_id
            : undefined;
          const dType = event.dismissal_type || 'bowled';
          const prettyDismissal =
            dType === 'caught'
              ? fName
                ? `c ${fName} b ${bowlerName}`
                : `c & b ${bowlerName}`
              : dType === 'bowled'
                ? `b ${bowlerName}`
                : dType === 'lbw'
                  ? `lbw b ${bowlerName}`
                  : dType === 'stumped'
                    ? `st ${fName || 'wk'} b ${bowlerName}`
                    : dType === 'run_out'
                      ? fName
                        ? `run out (${fName})`
                        : 'run out'
                      : dType.replace(/_/g, ' ');

          popupEvent = {
            id: Date.now(),
            title: 'WICKET!',
            sub: `${dType.toUpperCase()}`,
            kind: 'wicket',
            batterName: bName,
            batterRuns: dBatter?.runs ?? 0,
            batterBalls: dBatter?.balls_faced ?? 0,
            batterFours: dBatter?.fours ?? 0,
            batterSixes: dBatter?.sixes ?? 0,
            dismissalText: prettyDismissal,
            fowText: res.fow_added
              ? `FOW: ${res.fow_added.wicket_number}-${res.fow_added.team_score} (${res.fow_added.over})`
              : undefined,
          };
        } else if (event.is_boundary_six) {
          popupEvent = { id: Date.now(), title: 'SIX!', sub: 'MAXIMUM!', kind: 'six' };
        } else if (event.is_boundary_four || event.overthrow_boundary) {
          popupEvent = { id: Date.now(), title: 'FOUR!', sub: 'CRACKING SHOT', kind: 'four' };
        }
      }

      await persistBundle({
        ...bundle,
        state: res.state,
        meta: { ...bundle.meta, popupEvent },
      });
      return res;
    },
    [bundle, persistBundle]
  );

  const undoLast = useCallback(async () => {
    const reverted = undoLastEvent(bundle.config, bundle.initialState, bundle.state.events);
    await persistBundle({
      ...bundle,
      state: reverted,
      meta: { ...bundle.meta, popupEvent: null },
    });
  }, [bundle, persistBundle]);

  const startNewMatch = useCallback(
    async (opts: {
      tournament?: string;
      stage?: string;
      team1Name?: string;
      opponent: string;
      venue: string;
      maxOvers: number;
      strikerId: string;
      nonStrikerId: string;
      bowlerId: string;
    }) => {
      const config: MatchConfig = {
        ...DEFAULT_MATCH_CONFIG,
        max_overs: opts.maxOvers,
        max_overs_per_bowler: Math.max(1, Math.floor(opts.maxOvers / 5)),
      };
      const t1 = opts.team1Name?.trim() || 'Al Qaim CC';
      const initialState = createInitialScorecard(
        opts.strikerId,
        opts.nonStrikerId,
        opts.bowlerId,
        t1,
        opts.opponent,
        opts.maxOvers
      );
      await persistBundle({
        config,
        initialState,
        state: initialState,
        innings1Snapshot: null,
        meta: {
          ...bundle.meta,
          tournament: opts.tournament || bundle.meta.tournament,
          stage: opts.stage || bundle.meta.stage,
          opponent: opts.opponent,
          venue: opts.venue,
          popupEvent: null,
        },
      });
    },
    [bundle.meta, persistBundle]
  );

  const buildInningsSnapshot = useCallback(
    (st: ScorecardState, teamName: string): InningsSnapshot => {
      const teamLogoUrl = teams.find((t) => t.name === teamName)?.logoUrl;
      const battedIds = new Set(Object.keys(st.batters));
      const teamId = teams.find((t) => t.name === teamName)?.id;
      const didNotBatIds = players
        .filter((p) => (!teamId || p.teamId === teamId) && !battedIds.has(p.id))
        .map((p) => p.id);

      return {
        teamName,
        teamLogoUrl,
        runs: st.runs,
        wickets: st.wickets,
        legalBalls: st.legal_balls,
        scoreDisplay: st.score_display,
        target: st.target,
        extras: st.extras,
        batters: st.batters,
        bowlers: st.bowlers,
        fallOfWickets: st.fall_of_wickets,
        didNotBatIds,
        ballLog: st.last_over_balls,
      };
    },
    [players, teams]
  );

  const startSecondInnings = useCallback(
    async (strikerId: string, nonStrikerId: string, bowlerId: string) => {
      const innings1Snapshot = buildInningsSnapshot(
        bundle.state,
        bundle.state.team1_name || 'Al Qaim CC'
      );
      const target = bundle.state.runs + 1;
      const nextInit = createInitialScorecard(
        strikerId,
        nonStrikerId,
        bowlerId,
        bundle.state.team1_name,
        bundle.state.team2_name,
        bundle.config.max_overs ?? 20
      );
      nextInit.innings_number = 2;
      nextInit.target = target;
      await persistBundle({
        ...bundle,
        initialState: nextInit,
        state: nextInit,
        innings1Snapshot,
        meta: { ...bundle.meta, popupEvent: null },
      });
    },
    [buildInningsSnapshot, bundle, persistBundle]
  );

  const updateMeta = useCallback(
    async (patch: Partial<LiveBroadcastMeta>) => {
      await persistBundle({
        ...bundle,
        meta: { ...bundle.meta, ...patch },
      });
    },
    [bundle, persistBundle]
  );

  const finalizeAndSaveMatch = useCallback(
    async (motmPlayerId: string, resultText: string) => {
      const motmPlayer = players.find((p) => p.id === motmPlayerId);
      const t1Name = bundle.state.team1_name || 'Al Qaim CC';
      const t2Name = bundle.state.team2_name || bundle.meta.opponent;
      const t1Logo = teams.find((t) => t.name === t1Name)?.logoUrl || '/logo.png';
      const t2Logo = teams.find((t) => t.name === t2Name)?.logoUrl || '';

      const i1 =
        bundle.innings1Snapshot ||
        (bundle.state.innings_number === 1
          ? buildInningsSnapshot(bundle.state, t1Name)
          : undefined);
      const i2 =
        bundle.state.innings_number === 2
          ? buildInningsSnapshot(bundle.state, t2Name)
          : undefined;

      const record: MatchRecord = {
        id: `M${Date.now()}`,
        tournament: bundle.meta.tournament,
        stage: bundle.meta.stage,
        opponent: bundle.meta.opponent,
        team1Name: t1Name,
        team2Name: t2Name,
        team1LogoUrl: t1Logo,
        team2LogoUrl: t2Logo,
        date: new Date().toISOString().slice(0, 10),
        venue: bundle.meta.venue,
        overs: bundle.config.max_overs ?? 20,
        tossWinner: t1Name,
        status: 'completed',
        resultText,
        motmPlayerId,
        motmPlayerName: motmPlayer?.name ?? motmPlayerId,
        team1Score: i1?.scoreDisplay || bundle.state.score_display,
        team2Score: i2?.scoreDisplay,
        innings1: i1,
        innings2: i2,
        batters: bundle.state.batters,
        bowlers: bundle.state.bowlers,
        superOver: bundle.state.super_over,
      };

      const updatedPlayers = players.map((p) => {
        const bat = bundle.state.batters[p.id];
        const bowl = bundle.state.bowlers[p.id];
        const played = Boolean(bat || bowl);
        if (!played && p.id !== motmPlayerId) return p;
        return {
          ...p,
          totalMatches: p.totalMatches + (played ? 1 : 0),
          totalRuns: p.totalRuns + (bat?.runs ?? 0),
          ballsFaced: p.ballsFaced + (bat?.balls_faced ?? 0),
          fours: p.fours + (bat?.fours ?? 0),
          sixes: p.sixes + (bat?.sixes ?? 0),
          highestScore: Math.max(p.highestScore, bat?.runs ?? 0),
          wickets: p.wickets + (bowl?.wickets ?? 0),
          runsConceded: p.runsConceded + (bowl?.runs_conceded ?? 0),
          ballsBowled: p.ballsBowled + (bowl?.legal_balls ?? 0),
          motmCount: p.motmCount + (p.id === motmPlayerId ? 1 : 0),
        };
      });

      if (isFirebaseConfigured && db) {
        await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'matches'), record);
        for (const p of updatedPlayers) {
          const bat = bundle.state.batters[p.id];
          const bowl = bundle.state.bowlers[p.id];
          if (bat || bowl || p.id === motmPlayerId) {
            const pRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'players', p.id);
            await updateDoc(pRef, {
              totalMatches: increment(bat || bowl ? 1 : 0),
              totalRuns: increment(bat?.runs ?? 0),
              ballsFaced: increment(bat?.balls_faced ?? 0),
              fours: increment(bat?.fours ?? 0),
              sixes: increment(bat?.sixes ?? 0),
              highestScore: p.highestScore,
              wickets: increment(bowl?.wickets ?? 0),
              runsConceded: increment(bowl?.runs_conceded ?? 0),
              ballsBowled: increment(bowl?.legal_balls ?? 0),
              motmCount: increment(p.id === motmPlayerId ? 1 : 0),
            });
          }
        }
      } else {
        setPlayers(updatedPlayers);
        localStorage.setItem(LS_PLAYERS, JSON.stringify(updatedPlayers));
        const nextMatches = [record, ...matches];
        setMatches(nextMatches);
        localStorage.setItem(LS_MATCHES, JSON.stringify(nextMatches));
      }
    },
    [buildInningsSnapshot, bundle, matches, players, teams]
  );

  const signInWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured in .env');
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signInWithGoogle = async () => {
    if (!auth) throw new Error('Firebase is not configured in .env');
    await signInWithPopup(auth, googleProvider);
  };

  const signOutUser = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  return {
    user,
    userRole,
    switchLocalRole,
    authLoading,
    isFirebaseConfigured,
    teams,
    players,
    matches,
    bundle,
    dispatchEvent,
    undoLast,
    startNewMatch,
    startSecondInnings,
    updateMeta,
    addTeam,
    addPlayer,
    finalizeAndSaveMatch,
    signInWithEmail,
    signInWithGoogle,
    signOutUser,
  };
}
