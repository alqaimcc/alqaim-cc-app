export type ExtraType =
  | 'none'
  | 'wide'
  | 'noball'
  | 'noball_bat'
  | 'noball_byes'
  | 'noball_leg_byes'
  | 'bye'
  | 'leg_bye'
  | 'penalty_bat'
  | 'penalty_field';

export type DismissalType =
  | 'bowled'
  | 'caught'
  | 'lbw'
  | 'stumped'
  | 'hit_wicket'
  | 'run_out'
  | 'retired_hurt'
  | 'retired_out'
  | 'hit_ball_twice'
  | 'obstructing_the_field'
  | 'timed_out';

export type MatchStatus =
  | 'LIVE'
  | 'INNINGS_BREAK'
  | 'SUPER_OVER_PENDING'
  | 'COMPLETED';

export interface MatchConfig {
  players_per_side: number;
  last_man_stands?: boolean;
  max_overs: number | null;
  legal_balls_per_over: number;
  max_overs_per_bowler?: number | null;
  wide_penalty_runs?: number;
  wide_rebowl?: boolean;
  noball_penalty_runs?: number;
  noball_rebowl?: boolean;
  free_hit_on_noball?: boolean;
  free_hit_scope?: 'all_noballs' | 'foot_fault_only';
  super_over_on_tie?: boolean;
  super_over_max_overs?: number;
  super_over_max_wickets?: number;
  hat_trick_mode?: 'strict_consecutive_deliveries' | 'ignore_non_wicket_extras';
}

export interface BatterStat {
  id: string;
  name?: string;
  runs: number;
  balls_faced: number;
  fours: number;
  sixes: number;
  is_out: boolean;
  dismissal_text?: string;
}

export interface BowlerStat {
  id: string;
  name?: string;
  legal_balls: number;
  maidens: number;
  runs_conceded: number;
  wickets: number;
}

export interface ExtrasLedger {
  Wd: number;
  NB: number;
  B: number;
  LB: number;
  P_bat: number;
  P_field: number;
}

export interface FallOfWicket {
  wicket_number: number;
  team_score: number;
  over: string;
  dismissed_batter_id: string;
}

export interface SuperOverInnings {
  team_name: string;
  runs: number;
  wickets: number;
  legal_balls: number;
  score_display: string;
  batters: Record<string, BatterStat>;
  bowlers: Record<string, BowlerStat>;
}

export interface SuperOverState {
  active_innings: 1 | 2;
  target: number | null;
  innings1: SuperOverInnings;
  innings2: SuperOverInnings;
  winner?: 'Team 1' | 'Team 2' | 'Tie';
}

export interface ScorecardState {
  innings_number: 1 | 2;
  team1_name?: string;
  team2_name?: string;
  runs: number;
  wickets: number;
  legal_balls: number;
  score_display: string;
  target: number | null;
  status: MatchStatus;
  striker_id: string;
  non_striker_id: string;
  current_bowler_id: string;
  previous_over_bowlers: string[];
  current_over_bowlers: string[];
  current_over_bowler_runs: number;
  current_over_legal_balls: number;
  is_free_hit: boolean;
  extras: ExtrasLedger;
  batters: Record<string, BatterStat>;
  bowlers: Record<string, BowlerStat>;
  fall_of_wickets: FallOfWicket[];
  last_over_balls: string[];
  prompt_new_bowler: boolean;
  crr: number;
  rrr: number | null;
  balls_remaining: number | null;
  result_text: string | null;
  milestones: string[];
  super_over?: SuperOverState | null;
  events: CricketEvent[];
}

export interface DeliveryEvent {
  type: 'delivery';
  extra_type?: ExtraType;
  runs?: number;
  runs_off_bat?: number;
  additional_runs?: number;
  physical_runs?: number;
  short_runs?: number;
  deliberate_short_run?: boolean;
  bat_contact?: boolean;
  runs_completed_before_throw?: number;
  run_in_progress_crossed?: boolean;
  overthrow_boundary?: boolean;
  is_boundary_four?: boolean;
  is_boundary_six?: boolean;
  is_wicket?: boolean;
  dismissal_type?: DismissalType;
  dismissed_batter_id?: string;
  fielder_id?: string;
  incoming_batter_id?: string;
  incoming_batter_end?: 'striker' | 'non_striker';
  pre_release?: boolean;
  is_foot_fault?: boolean;
  super_over_innings?: 1 | 2;
}

export interface ChangeBowlerEvent {
  type: 'change_bowler';
  new_bowler_id: string;
  mid_over_injury?: boolean;
}

export interface StartSuperOverEvent {
  type: 'start_super_over';
  team1_striker_id: string;
  team1_non_striker_id: string;
  team2_bowler_id: string;
}

export interface SuperOverSummaryEvent {
  type: 'super_over_result';
  innings1: {
    runs: number;
    wickets: number;
    legal_balls: number;
    batters: Record<string, Partial<BatterStat>>;
    bowlers: Record<string, Partial<BowlerStat>>;
  };
  innings2: {
    runs: number;
    wickets: number;
    legal_balls: number;
    batters: Record<string, Partial<BatterStat>>;
    bowlers: Record<string, Partial<BowlerStat>>;
  };
}

export type CricketEvent =
  | DeliveryEvent
  | ChangeBowlerEvent
  | StartSuperOverEvent
  | SuperOverSummaryEvent;

export interface EngineResult {
  accepted: boolean;
  error?: {
    code: string;
    message: string;
  };
  state: ScorecardState;
  fow_added?: FallOfWicket;
  milestones?: string[];
}

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  players_per_side: 11,
  last_man_stands: false,
  max_overs: 20,
  legal_balls_per_over: 6,
  wide_penalty_runs: 1,
  wide_rebowl: true,
  noball_penalty_runs: 1,
  noball_rebowl: true,
  free_hit_on_noball: true,
  free_hit_scope: 'all_noballs',
  super_over_on_tie: true,
  super_over_max_overs: 1,
  super_over_max_wickets: 2,
  hat_trick_mode: 'strict_consecutive_deliveries',
};

const FREE_HIT_ALLOWED_DISMISSALS = new Set<DismissalType>([
  'run_out',
  'hit_ball_twice',
  'obstructing_the_field',
]);

const BOWLER_CREDITED_DISMISSALS = new Set<DismissalType>([
  'bowled',
  'caught',
  'lbw',
  'stumped',
  'hit_wicket',
]);

export function formatOvers(legalBalls: number, legalBallsPerOver = 6): string {
  const completed = Math.floor(legalBalls / legalBallsPerOver);
  const balls = legalBalls % legalBallsPerOver;
  return `${completed}.${balls}`;
}

export function formatScoreDisplay(
  runs: number,
  wickets: number,
  legalBalls: number,
  legalBallsPerOver = 6
): string {
  return `${runs}/${wickets} (${formatOvers(legalBalls, legalBallsPerOver)})`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function cloneState(state: ScorecardState): ScorecardState {
  return JSON.parse(JSON.stringify(state)) as ScorecardState;
}

function getAllOutWickets(cfg: MatchConfig): number {
  return cfg.last_man_stands ? cfg.players_per_side : cfg.players_per_side - 1;
}

function getMaxOversPerBowler(cfg: MatchConfig): number | null {
  if (cfg.max_overs_per_bowler !== undefined) {
    return cfg.max_overs_per_bowler;
  }
  if (cfg.max_overs === null) return null;
  return Math.floor(cfg.max_overs / 5);
}

function ensureBatter(state: ScorecardState, id: string): BatterStat {
  if (!state.batters[id]) {
    state.batters[id] = {
      id,
      runs: 0,
      balls_faced: 0,
      fours: 0,
      sixes: 0,
      is_out: false,
    };
  }
  return state.batters[id];
}

function ensureBowler(state: ScorecardState, id: string): BowlerStat {
  if (!state.bowlers[id]) {
    state.bowlers[id] = {
      id,
      legal_balls: 0,
      maidens: 0,
      runs_conceded: 0,
      wickets: 0,
    };
  }
  return state.bowlers[id];
}

function formatDismissalText(
  dismissalType: DismissalType,
  bowlerId: string,
  fielderId?: string
): string {
  switch (dismissalType) {
    case 'bowled':
      return `b ${bowlerId}`;
    case 'caught':
      return fielderId ? `c ${fielderId} b ${bowlerId}` : `c & b ${bowlerId}`;
    case 'lbw':
      return `lbw b ${bowlerId}`;
    case 'stumped':
      return `st ${fielderId ?? 'wk'} b ${bowlerId}`;
    case 'hit_wicket':
      return `hit wicket b ${bowlerId}`;
    case 'run_out':
      return fielderId ? `run out (${fielderId})` : 'run out';
    default:
      return dismissalType.replace(/_/g, ' ');
  }
}

function recomputeRates(state: ScorecardState, cfg: MatchConfig): void {
  const lbo = cfg.legal_balls_per_over || 6;
  state.score_display = formatScoreDisplay(state.runs, state.wickets, state.legal_balls, lbo);
  state.crr = state.legal_balls > 0 ? round2((state.runs * lbo) / state.legal_balls) : 0;

  if (cfg.max_overs !== null) {
    const totalBalls = cfg.max_overs * lbo;
    const rem = Math.max(0, totalBalls - state.legal_balls);
    state.balls_remaining = rem;
    if (state.innings_number === 2 && state.target !== null && state.status === 'LIVE') {
      const runsNeeded = state.target - state.runs;
      state.rrr = rem > 0 && runsNeeded > 0 ? round2((runsNeeded * lbo) / rem) : null;
    } else {
      state.rrr = null;
    }
  } else {
    state.balls_remaining = null;
    state.rrr = null;
  }
}

export function applyEvent(
  rawConfig: Partial<MatchConfig>,
  currentState: ScorecardState,
  event: CricketEvent
): EngineResult {
  const cfg: MatchConfig = { ...DEFAULT_MATCH_CONFIG, ...rawConfig };
  const lbo = cfg.legal_balls_per_over || 6;
  const allOutWickets = getAllOutWickets(cfg);
  const maxBowlerOvers = getMaxOversPerBowler(cfg);

  // Handle Super Over summary / completion (Scenario 15)
  if (event.type === 'super_over_result') {
    if (currentState.status !== 'SUPER_OVER_PENDING') {
      return {
        accepted: false,
        error: {
          code: 'SUPER_OVER_NOT_PENDING',
          message: 'Super Over can only be recorded when status is SUPER_OVER_PENDING.',
        },
        state: currentState,
      };
    }
    const next = cloneState(currentState);
    const i1 = event.innings1;
    const i2 = event.innings2;
    const soWinner: 'Team 1' | 'Team 2' | 'Tie' =
      i1.runs > i2.runs ? 'Team 1' : i2.runs > i1.runs ? 'Team 2' : 'Tie';

    const mapBatters = (bMap: Record<string, Partial<BatterStat>>): Record<string, BatterStat> => {
      const out: Record<string, BatterStat> = {};
      for (const [id, st] of Object.entries(bMap)) {
        out[id] = {
          id,
          name: st.name,
          runs: st.runs ?? 0,
          balls_faced: st.balls_faced ?? 0,
          fours: st.fours ?? 0,
          sixes: st.sixes ?? 0,
          is_out: st.is_out ?? false,
          dismissal_text: st.dismissal_text,
        };
      }
      return out;
    };

    const mapBowlers = (wMap: Record<string, Partial<BowlerStat>>): Record<string, BowlerStat> => {
      const out: Record<string, BowlerStat> = {};
      for (const [id, st] of Object.entries(wMap)) {
        out[id] = {
          id,
          name: st.name,
          legal_balls: st.legal_balls ?? 0,
          maidens: st.maidens ?? 0,
          runs_conceded: st.runs_conceded ?? 0,
          wickets: st.wickets ?? 0,
        };
      }
      return out;
    };

    next.super_over = {
      active_innings: 2,
      target: i1.runs + 1,
      innings1: {
        team_name: next.team1_name ?? 'Team 1',
        runs: i1.runs,
        wickets: i1.wickets,
        legal_balls: i1.legal_balls,
        score_display: formatScoreDisplay(i1.runs, i1.wickets, i1.legal_balls, lbo),
        batters: mapBatters(i1.batters),
        bowlers: mapBowlers(i1.bowlers),
      },
      innings2: {
        team_name: next.team2_name ?? 'Team 2',
        runs: i2.runs,
        wickets: i2.wickets,
        legal_balls: i2.legal_balls,
        score_display: formatScoreDisplay(i2.runs, i2.wickets, i2.legal_balls, lbo),
        batters: mapBatters(i2.batters),
        bowlers: mapBowlers(i2.bowlers),
      },
      winner: soWinner,
    };
    next.status = 'COMPLETED';
    next.result_text =
      soWinner === 'Tie'
        ? 'Match Tied (Super Over Tied)'
        : `Match Tied (${soWinner} won the Super Over)`;
    next.events = [...next.events, event];
    return { accepted: true, state: next };
  }

  if (event.type === 'start_super_over') {
    const next = cloneState(currentState);
    next.super_over = {
      active_innings: 1,
      target: null,
      innings1: {
        team_name: next.team1_name ?? 'Team 1',
        runs: 0,
        wickets: 0,
        legal_balls: 0,
        score_display: '0/0 (0.0)',
        batters: {},
        bowlers: {},
      },
      innings2: {
        team_name: next.team2_name ?? 'Team 2',
        runs: 0,
        wickets: 0,
        legal_balls: 0,
        score_display: '0/0 (0.0)',
        batters: {},
        bowlers: {},
      },
    };
    next.events = [...next.events, event];
    return { accepted: true, state: next };
  }

  if (currentState.status !== 'LIVE') {
    return {
      accepted: false,
      error: {
        code: 'MATCH_NOT_LIVE',
        message: `Cannot accept ${event.type} when match status is ${currentState.status}.`,
      },
      state: currentState,
    };
  }

  // Handle change_bowler event (Scenario 12)
  if (event.type === 'change_bowler') {
    if (currentState.previous_over_bowlers.includes(event.new_bowler_id)) {
      return {
        accepted: false,
        error: {
          code: 'CONSECUTIVE_OVER_VIOLATION',
          message: `Bowler ${event.new_bowler_id} bowled in the previous over and cannot bowl consecutive overs.`,
        },
        state: currentState,
      };
    }

    const candidate = currentState.bowlers[event.new_bowler_id];
    if (
      maxBowlerOvers !== null &&
      candidate &&
      candidate.legal_balls >= maxBowlerOvers * lbo
    ) {
      return {
        accepted: false,
        error: {
          code: 'BOWLER_QUOTA_EXCEEDED',
          message: `Bowler ${event.new_bowler_id} has already completed their maximum ${maxBowlerOvers} overs.`,
        },
        state: currentState,
      };
    }

    const next = cloneState(currentState);
    ensureBowler(next, event.new_bowler_id);
    next.current_bowler_id = event.new_bowler_id;
    next.prompt_new_bowler = false;
    if (!next.current_over_bowlers.includes(event.new_bowler_id)) {
      next.current_over_bowlers.push(event.new_bowler_id);
    }
    next.events = [...next.events, event];
    return { accepted: true, state: next };
  }

  // Delivery event
  if (event.type === 'delivery') {
    // 1. Validate Free Hit dismissals (unless pre-release)
    if (
      !event.pre_release &&
      currentState.is_free_hit &&
      event.is_wicket &&
      event.dismissal_type &&
      !FREE_HIT_ALLOWED_DISMISSALS.has(event.dismissal_type)
    ) {
      return {
        accepted: false,
        error: {
          code: 'INVALID_DISMISSAL_ON_FREE_HIT',
          message: `${event.dismissal_type} is not allowed on a Free Hit. Allowed: run_out, hit_ball_twice, obstructing_the_field.`,
        },
        state: currentState,
      };
    }

    // 2. Validate bowler quota if starting/continuing an over
    const activeBowler = currentState.bowlers[currentState.current_bowler_id];
    if (
      !event.pre_release &&
      maxBowlerOvers !== null &&
      activeBowler &&
      activeBowler.legal_balls >= maxBowlerOvers * lbo
    ) {
      return {
        accepted: false,
        error: {
          code: 'BOWLER_QUOTA_EXCEEDED',
          message: `Bowler ${currentState.current_bowler_id} has reached the ${maxBowlerOvers}-over limit.`,
        },
        state: currentState,
      };
    }

    const next = cloneState(currentState);
    const striker = ensureBatter(next, next.striker_id);
    ensureBatter(next, next.non_striker_id);
    const bowler = ensureBowler(next, next.current_bowler_id);
    if (!next.current_over_bowlers.includes(next.current_bowler_id)) {
      next.current_over_bowlers.push(next.current_bowler_id);
    }

    const prevBatterRuns = striker.runs;
    const prevBowlerWickets = bowler.wickets;
    const milestones: string[] = [];
    let fowAdded: FallOfWicket | undefined;

    // Pre-release (Mankad) — delivery never bowled
    if (event.pre_release) {
      if (event.is_wicket) {
        const dismissedId = event.dismissed_batter_id ?? next.non_striker_id;
        const dismissed = ensureBatter(next, dismissedId);
        dismissed.is_out = true;
        dismissed.dismissal_text = formatDismissalText(
          event.dismissal_type ?? 'run_out',
          next.current_bowler_id,
          event.fielder_id ?? next.current_bowler_id
        );
        next.wickets += 1;
        fowAdded = {
          wicket_number: next.wickets,
          team_score: next.runs,
          over: formatOvers(next.legal_balls, lbo),
          dismissed_batter_id: dismissedId,
        };
        next.fall_of_wickets.push(fowAdded);

        const incomingId = event.incoming_batter_id;
        if (incomingId) {
          ensureBatter(next, incomingId);
          const end =
            event.incoming_batter_end ??
            (dismissedId === next.striker_id ? 'striker' : 'non_striker');
          if (end === 'striker') {
            next.striker_id = incomingId;
          } else {
            next.non_striker_id = incomingId;
          }
        }
      }
      recomputeRates(next, cfg);
      next.events = [...next.events, event];
      return { accepted: true, state: next, fow_added: fowAdded, milestones };
    }

    const extraType: ExtraType = event.extra_type ?? 'none';
    const isWide = extraType === 'wide';
    const isNoBall =
      extraType === 'noball' ||
      extraType === 'noball_bat' ||
      extraType === 'noball_byes' ||
      extraType === 'noball_leg_byes';
    const isLegalBall = !isWide && !isNoBall && extraType !== 'penalty_bat' && extraType !== 'penalty_field';

    // Determine base runs before short-run adjustments
    let rawAdditional = 0;
    if (event.overthrow_boundary) {
      rawAdditional =
        (event.runs_completed_before_throw ?? 0) +
        (event.run_in_progress_crossed ? 1 : 0) +
        4;
    } else if (extraType === 'none') {
      rawAdditional = event.runs_off_bat ?? event.runs ?? 0;
    } else if (extraType === 'noball' || extraType === 'noball_bat') {
      rawAdditional = event.runs_off_bat ?? event.additional_runs ?? event.runs ?? 0;
    } else {
      rawAdditional = event.additional_runs ?? event.runs ?? 0;
    }

    const shortRuns = event.short_runs ?? 0;
    const deliberateShort = Boolean(event.deliberate_short_run);
    const effectiveAdditional = deliberateShort
      ? 0
      : Math.max(0, rawAdditional - shortRuns);

    const physicalRuns = event.physical_runs ?? rawAdditional;

    let teamRunsDelta = 0;
    let bowlerRunsDelta = 0;
    let batterRunsDelta = 0;
    let ballsFacedDelta = 0;

    if (isWide) {
      const wdPenalty = cfg.wide_penalty_runs ?? 1;
      const totalWd = wdPenalty + effectiveAdditional;
      next.extras.Wd += totalWd;
      teamRunsDelta += totalWd;
      bowlerRunsDelta += totalWd;
      // Wide preserves Free Hit
    } else if (isNoBall) {
      const nbPenalty = cfg.noball_penalty_runs ?? 1;
      next.extras.NB += nbPenalty;
      teamRunsDelta += nbPenalty;
      bowlerRunsDelta += nbPenalty;
      ballsFacedDelta += 1;

      if (extraType === 'noball_byes') {
        next.extras.B += effectiveAdditional;
        teamRunsDelta += effectiveAdditional;
      } else if (extraType === 'noball_leg_byes') {
        next.extras.LB += effectiveAdditional;
        teamRunsDelta += effectiveAdditional;
      } else {
        // noball or noball_bat
        batterRunsDelta += effectiveAdditional;
        teamRunsDelta += effectiveAdditional;
        bowlerRunsDelta += effectiveAdditional;
      }

      if (cfg.free_hit_on_noball) {
        if (cfg.free_hit_scope === 'foot_fault_only') {
          if (event.is_foot_fault !== false) next.is_free_hit = true;
        } else {
          next.is_free_hit = true;
        }
      }
    } else if (extraType === 'bye') {
      next.extras.B += effectiveAdditional;
      teamRunsDelta += effectiveAdditional;
      ballsFacedDelta += 1;
      next.is_free_hit = false;
    } else if (extraType === 'leg_bye') {
      next.extras.LB += effectiveAdditional;
      teamRunsDelta += effectiveAdditional;
      ballsFacedDelta += 1;
      next.is_free_hit = false;
    } else if (extraType === 'penalty_bat') {
      next.extras.P_bat += 5;
      teamRunsDelta += 5;
    } else if (extraType === 'penalty_field') {
      next.extras.P_field += 5;
    } else {
      // Legal bat delivery
      batterRunsDelta += effectiveAdditional;
      teamRunsDelta += effectiveAdditional;
      bowlerRunsDelta += effectiveAdditional;
      ballsFacedDelta += 1;
      next.is_free_hit = false;
    }

    if (deliberateShort) {
      next.extras.P_field += 5;
    }

    // Apply ledger updates
    next.runs += teamRunsDelta;
    striker.runs += batterRunsDelta;
    striker.balls_faced += ballsFacedDelta;
    bowler.runs_conceded += bowlerRunsDelta;
    next.current_over_bowler_runs += bowlerRunsDelta;

    // Boundaries
    const hasBatContact =
      event.bat_contact === true ||
      extraType === 'none' ||
      extraType === 'noball' ||
      extraType === 'noball_bat';

    if (hasBatContact && !deliberateShort) {
      if (event.overthrow_boundary) {
        striker.fours += 1; // Law 19.8: overthrow boundary counts as four, never six
      } else {
        if (event.is_boundary_four) striker.fours += 1;
        if (event.is_boundary_six) striker.sixes += 1;
      }
    }

    if (isLegalBall) {
      next.legal_balls += 1;
      bowler.legal_balls += 1;
      next.current_over_legal_balls += 1;
    }

    // Ball label for HUD
    const ballTag = isWide
      ? `${teamRunsDelta}Wd`
      : isNoBall
        ? `${teamRunsDelta}NB`
        : event.is_wicket
          ? 'W'
          : `${teamRunsDelta}`;
    next.last_over_balls = [...next.last_over_balls.slice(-5), ballTag];

    // Batter milestones
    if (prevBatterRuns < 50 && striker.runs >= 50) {
      milestones.push(`half_century:${striker.id}`);
    }
    if (prevBatterRuns < 100 && striker.runs >= 100) {
      milestones.push(`century:${striker.id}`);
    }

    // Handle Wicket
    if (event.is_wicket) {
      const dismissalType = event.dismissal_type ?? 'bowled';
      const dismissedId = event.dismissed_batter_id ?? next.striker_id;
      const dismissed = ensureBatter(next, dismissedId);
      dismissed.is_out = true;
      dismissed.dismissal_text = formatDismissalText(
        dismissalType,
        next.current_bowler_id,
        event.fielder_id
      );

      next.wickets += 1;
      if (BOWLER_CREDITED_DISMISSALS.has(dismissalType)) {
        bowler.wickets += 1;
        if (prevBowlerWickets < 3 && bowler.wickets >= 3) {
          milestones.push(`3_wicket_haul:${bowler.id}`);
        }
        if (prevBowlerWickets < 5 && bowler.wickets >= 5) {
          milestones.push(`5_wicket_haul:${bowler.id}`);
        }
      }

      fowAdded = {
        wicket_number: next.wickets,
        team_score: next.runs,
        over: formatOvers(next.legal_balls, lbo),
        dismissed_batter_id: dismissedId,
      };
      next.fall_of_wickets.push(fowAdded);
    }

    // Strike Rotation: Step 1 (Physical runs crossed)
    const isCaught = event.is_wicket && event.dismissal_type === 'caught';
    if (!isCaught && physicalRuns % 2 === 1) {
      const tmp = next.striker_id;
      next.striker_id = next.non_striker_id;
      next.non_striker_id = tmp;
    }

    // Step 2 (Wicket replacement)
    if (event.is_wicket && event.incoming_batter_id && next.wickets < allOutWickets) {
      const incomingId = event.incoming_batter_id;
      ensureBatter(next, incomingId);
      const dismissedId = event.dismissed_batter_id ?? next.striker_id;
      const survivorId =
        dismissedId === next.striker_id ? next.non_striker_id : next.striker_id;

      if (event.incoming_batter_end === 'striker') {
        next.striker_id = incomingId;
        next.non_striker_id = survivorId;
      } else if (event.incoming_batter_end === 'non_striker') {
        next.non_striker_id = incomingId;
        next.striker_id = survivorId;
      } else if (isCaught) {
        // MCC 2022 Law 18.11: incoming batter takes strike on caught dismissal
        next.striker_id = incomingId;
        next.non_striker_id = survivorId;
      } else if (dismissedId === next.striker_id) {
        next.striker_id = incomingId;
      } else if (dismissedId === next.non_striker_id) {
        next.non_striker_id = incomingId;
      } else {
        next.striker_id = incomingId;
      }
    }

    // Step 3 (End of Over)
    const overCompleted = isLegalBall && next.legal_balls % lbo === 0;
    if (overCompleted) {
      // Maiden check: single bowler bowled all legal balls in over with 0 bowler runs
      if (
        next.current_over_bowlers.length === 1 &&
        next.current_over_bowler_runs === 0 &&
        next.current_over_legal_balls === lbo
      ) {
        bowler.maidens += 1;
      }
      next.previous_over_bowlers = [...next.current_over_bowlers];
      next.current_over_bowlers = [];
      next.current_over_bowler_runs = 0;
      next.current_over_legal_balls = 0;
      next.prompt_new_bowler = true;

      // End-of-over strike swap
      const tmp = next.striker_id;
      next.striker_id = next.non_striker_id;
      next.non_striker_id = tmp;
    }

    // Check innings / match completion
    const oversComplete =
      cfg.max_overs !== null && next.legal_balls >= cfg.max_overs * lbo;
    const isAllOut = next.wickets >= allOutWickets;

    if (next.innings_number === 1) {
      if (isAllOut || oversComplete) {
        next.status = 'INNINGS_BREAK';
        next.prompt_new_bowler = false;
      }
    } else if (next.innings_number === 2 && next.target !== null) {
      if (next.runs >= next.target) {
        next.status = 'COMPLETED';
        next.prompt_new_bowler = false;
        const wicketsRemaining = allOutWickets - next.wickets;
        const ballsRem =
          cfg.max_overs !== null ? Math.max(0, cfg.max_overs * lbo - next.legal_balls) : null;
        const t2 = next.team2_name ?? 'Team 2';
        next.result_text =
          ballsRem !== null
            ? `${t2} won by ${wicketsRemaining} wickets (with ${ballsRem} balls remaining)`
            : `${t2} won by ${wicketsRemaining} wickets`;
      } else if (isAllOut || oversComplete) {
        next.prompt_new_bowler = false;
        if (next.runs === next.target - 1) {
          if (cfg.super_over_on_tie) {
            next.status = 'SUPER_OVER_PENDING';
          } else {
            next.status = 'COMPLETED';
            next.result_text = 'Match Tied';
          }
        } else {
          next.status = 'COMPLETED';
          const margin = next.target - 1 - next.runs;
          const t1 = next.team1_name ?? 'Team 1';
          next.result_text = `${t1} won by ${margin} runs`;
        }
      }
    }

    next.milestones = [...next.milestones, ...milestones];
    recomputeRates(next, cfg);
    next.events = [...next.events, event];

    return {
      accepted: true,
      state: next,
      fow_added: fowAdded,
      milestones,
    };
  }

  return {
    accepted: false,
    error: { code: 'UNKNOWN_EVENT', message: 'Unsupported event type.' },
    state: currentState,
  };
}

export function replay(
  config: Partial<MatchConfig>,
  initialState: ScorecardState,
  events: CricketEvent[]
): ScorecardState {
  let state = cloneState({ ...initialState, events: [] });
  for (const ev of events) {
    const res = applyEvent(config, state, ev);
    if (res.accepted) {
      state = res.state;
    }
  }
  return state;
}

export function undoLastEvent(
  config: Partial<MatchConfig>,
  initialState: ScorecardState,
  events: CricketEvent[]
): ScorecardState {
  if (events.length === 0) return cloneState(initialState);
  return replay(config, initialState, events.slice(0, -1));
}
