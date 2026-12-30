import { describe, it, expect } from 'vitest';
import {
  applyEvent,
  DEFAULT_MATCH_CONFIG,
  formatOvers,
  type ScorecardState,
} from './cricketEngine';

function makeBaseState(overrides: Partial<ScorecardState> = {}): ScorecardState {
  return {
    innings_number: 1,
    team1_name: 'Team 1',
    team2_name: 'Team 2',
    runs: 0,
    wickets: 0,
    legal_balls: 0,
    score_display: '0/0 (0.0)',
    target: null,
    status: 'LIVE',
    striker_id: 'B1',
    non_striker_id: 'B2',
    current_bowler_id: 'W1',
    previous_over_bowlers: [],
    current_over_bowlers: ['W1'],
    current_over_bowler_runs: 0,
    current_over_legal_balls: 0,
    is_free_hit: false,
    extras: { Wd: 0, NB: 0, B: 0, LB: 0, P_bat: 0, P_field: 0 },
    batters: {},
    bowlers: {},
    fall_of_wickets: [],
    last_over_balls: [],
    prompt_new_bowler: false,
    crr: 0,
    rrr: null,
    balls_remaining: 120,
    result_text: null,
    milestones: [],
    super_over: null,
    events: [],
    ...overrides,
  };
}

describe('MCC Cricket Scoring Engine — 15 Edge-Case Scenarios', () => {
  it('1. No-Ball + 2 Byes (Extras Split, Ball Faced & Maiden Broken)', () => {
    const state = makeBaseState({
      runs: 40,
      wickets: 1,
      legal_balls: 32,
      score_display: '40/1 (5.2)',
      striker_id: 'B1',
      non_striker_id: 'B2',
      current_bowler_id: 'W1',
      current_over_bowlers: ['W1'],
      current_over_bowler_runs: 0,
      current_over_legal_balls: 2,
      extras: { Wd: 2, NB: 0, B: 0, LB: 0, P_bat: 0, P_field: 0 },
      batters: {
        B0: { id: 'B0', runs: 8, balls_faced: 6, fours: 1, sixes: 0, is_out: true },
        B1: { id: 'B1', runs: 18, balls_faced: 12, fours: 2, sixes: 0, is_out: false },
        B2: { id: 'B2', runs: 12, balls_faced: 14, fours: 1, sixes: 0, is_out: false },
      },
      bowlers: {
        W0: { id: 'W0', legal_balls: 24, maidens: 0, runs_conceded: 28, wickets: 1 },
        W1: { id: 'W1', legal_balls: 8, maidens: 0, runs_conceded: 12, wickets: 0 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'noball_byes',
      additional_runs: 2,
      physical_runs: 2,
      is_wicket: false,
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('43/1 (5.2)');
    expect(res.state.is_free_hit).toBe(true);
    expect(res.state.extras).toEqual({ Wd: 2, NB: 1, B: 2, LB: 0, P_bat: 0, P_field: 0 });
    expect(res.state.batters.B1.runs).toBe(18);
    expect(res.state.batters.B1.balls_faced).toBe(13);
    expect(res.state.bowlers.W1.runs_conceded).toBe(13);
    expect(formatOvers(res.state.bowlers.W1.legal_balls)).toBe('1.2');
    expect(res.state.current_over_bowler_runs).toBe(1);
    expect(res.state.striker_id).toBe('B1');
    expect(res.state.non_striker_id).toBe('B2');
  });

  it('2. Wide + 4 Boundary Runs (5 Wides) During Active Free Hit', () => {
    const state = makeBaseState({
      runs: 60,
      wickets: 2,
      legal_balls: 51,
      score_display: '60/2 (8.3)',
      striker_id: 'B3',
      non_striker_id: 'B4',
      current_bowler_id: 'W2',
      current_over_bowlers: ['W2'],
      is_free_hit: true,
      extras: { Wd: 0, NB: 1, B: 0, LB: 0, P_bat: 0, P_field: 0 },
      batters: {
        B3: { id: 'B3', runs: 10, balls_faced: 8, fours: 1, sixes: 0, is_out: false },
        B4: { id: 'B4', runs: 20, balls_faced: 15, fours: 2, sixes: 0, is_out: false },
      },
      bowlers: {
        W2: { id: 'W2', legal_balls: 9, maidens: 0, runs_conceded: 14, wickets: 1 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'wide',
      additional_runs: 4,
      physical_runs: 0,
      is_wicket: false,
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('65/2 (8.3)');
    expect(res.state.is_free_hit).toBe(true);
    expect(res.state.extras.Wd).toBe(5);
    expect(res.state.batters.B3.runs).toBe(10);
    expect(res.state.batters.B3.balls_faced).toBe(8);
    expect(res.state.batters.B3.fours).toBe(1);
    expect(res.state.bowlers.W2.runs_conceded).toBe(19);
    expect(res.state.bowlers.W2.legal_balls).toBe(9);
    expect(res.state.striker_id).toBe('B3');
    expect(res.state.non_striker_id).toBe('B4');
  });

  it('3. Stumped Off a Wide on Ball 11.5 (Non-Free Hit)', () => {
    const state = makeBaseState({
      runs: 90,
      wickets: 4,
      legal_balls: 71,
      score_display: '90/4 (11.5)',
      striker_id: 'B5',
      non_striker_id: 'B6',
      current_bowler_id: 'W3',
      current_over_bowlers: ['W3'],
      current_over_bowler_runs: 0,
      current_over_legal_balls: 5,
      is_free_hit: false,
      batters: {
        B5: { id: 'B5', runs: 14, balls_faced: 12, fours: 1, sixes: 0, is_out: false },
        B6: { id: 'B6', runs: 22, balls_faced: 19, fours: 2, sixes: 0, is_out: false },
      },
      bowlers: {
        W3: { id: 'W3', legal_balls: 17, maidens: 0, runs_conceded: 20, wickets: 1 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'wide',
      additional_runs: 0,
      physical_runs: 0,
      is_wicket: true,
      dismissal_type: 'stumped',
      dismissed_batter_id: 'B5',
      fielder_id: 'K1',
      incoming_batter_id: 'B7',
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('91/5 (11.5)');
    expect(res.state.prompt_new_bowler).toBe(false);
    expect(res.state.extras.Wd).toBe(1);
    expect(res.state.batters.B5.balls_faced).toBe(12);
    expect(res.state.batters.B5.is_out).toBe(true);
    expect(res.state.batters.B5.dismissal_text).toBe('st K1 b W3');
    expect(res.state.bowlers.W3.wickets).toBe(2);
    expect(res.state.bowlers.W3.runs_conceded).toBe(21);
    expect(res.state.current_over_bowler_runs).toBe(1);
    expect(res.state.striker_id).toBe('B7');
    expect(res.state.non_striker_id).toBe('B6');
    expect(res.fow_added).toEqual({
      wicket_number: 5,
      team_score: 91,
      over: '11.5',
      dismissed_batter_id: 'B5',
    });
  });

  it('4. Invalid Dismissal (LBW) Submitted on a Free Hit', () => {
    const state = makeBaseState({
      runs: 110,
      wickets: 2,
      legal_balls: 91,
      score_display: '110/2 (15.1)',
      striker_id: 'B3',
      non_striker_id: 'B4',
      current_bowler_id: 'W4',
      is_free_hit: true,
      batters: {
        B3: { id: 'B3', runs: 35, balls_faced: 22, fours: 4, sixes: 1, is_out: false },
        B4: { id: 'B4', runs: 15, balls_faced: 14, fours: 1, sixes: 0, is_out: false },
      },
      bowlers: {
        W4: { id: 'W4', legal_balls: 13, maidens: 0, runs_conceded: 18, wickets: 0 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'none',
      runs_off_bat: 0,
      is_wicket: true,
      dismissal_type: 'lbw',
      dismissed_batter_id: 'B3',
    });

    expect(res.accepted).toBe(false);
    expect(res.error?.code).toBe('INVALID_DISMISSAL_ON_FREE_HIT');
    expect(res.state.score_display).toBe('110/2 (15.1)');
    expect(res.state.is_free_hit).toBe(true);
    expect(res.state.batters.B3.is_out).toBe(false);
  });

  it('5. Non-Striker Run Out + No-Ball + 1 Run Off Bat on Active Free Hit', () => {
    const state = makeBaseState({
      runs: 75,
      wickets: 3,
      legal_balls: 62,
      score_display: '75/3 (10.2)',
      striker_id: 'B4',
      non_striker_id: 'B5',
      current_bowler_id: 'W1',
      is_free_hit: true,
      batters: {
        B4: { id: 'B4', runs: 12, balls_faced: 9, fours: 1, sixes: 0, is_out: false },
        B5: { id: 'B5', runs: 19, balls_faced: 16, fours: 2, sixes: 0, is_out: false },
      },
      bowlers: {
        W1: { id: 'W1', legal_balls: 14, maidens: 0, runs_conceded: 16, wickets: 1 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'noball_bat',
      runs_off_bat: 1,
      physical_runs: 1,
      is_wicket: true,
      dismissal_type: 'run_out',
      dismissed_batter_id: 'B5',
      fielder_id: 'F2',
      incoming_batter_id: 'B6',
      incoming_batter_end: 'non_striker',
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('77/4 (10.2)');
    expect(res.state.is_free_hit).toBe(true);
    expect(res.state.extras.NB).toBe(1);
    expect(res.state.batters.B4.runs).toBe(13);
    expect(res.state.batters.B4.balls_faced).toBe(10);
    expect(res.state.batters.B5.is_out).toBe(true);
    expect(res.state.bowlers.W1.runs_conceded).toBe(18);
    expect(res.state.bowlers.W1.wickets).toBe(1);
    expect(res.state.striker_id).toBe('B4');
    expect(res.state.non_striker_id).toBe('B6');
  });

  it('6. Caught Out Mid-Over After Batters Crossed (MCC 2022 Law 18.11)', () => {
    const state = makeBaseState({
      runs: 120,
      wickets: 2,
      legal_balls: 86,
      score_display: '120/2 (14.2)',
      striker_id: 'B3',
      non_striker_id: 'B4',
      current_bowler_id: 'W2',
      batters: {
        B3: { id: 'B3', runs: 44, balls_faced: 30, fours: 5, sixes: 1, is_out: false },
        B4: { id: 'B4', runs: 28, balls_faced: 25, fours: 2, sixes: 0, is_out: false },
      },
      bowlers: {
        W2: { id: 'W2', legal_balls: 20, maidens: 0, runs_conceded: 24, wickets: 1 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'none',
      runs_off_bat: 0,
      physical_runs: 1,
      is_wicket: true,
      dismissal_type: 'caught',
      dismissed_batter_id: 'B3',
      fielder_id: 'F3',
      incoming_batter_id: 'B5',
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('120/3 (14.3)');
    expect(res.state.batters.B3.balls_faced).toBe(31);
    expect(res.state.batters.B3.is_out).toBe(true);
    expect(res.state.batters.B3.dismissal_text).toBe('c F3 b W2');
    expect(res.state.bowlers.W2.wickets).toBe(2);
    expect(res.state.striker_id).toBe('B5');
    expect(res.state.non_striker_id).toBe('B4');
  });

  it('7. Caught Out on Last Legal Ball (14.5) After Crossing + Quota & Milestone', () => {
    const state = makeBaseState({
      runs: 125,
      wickets: 3,
      legal_balls: 89,
      score_display: '125/3 (14.5)',
      striker_id: 'B5',
      non_striker_id: 'B4',
      current_bowler_id: 'W2',
      current_over_bowlers: ['W2'],
      current_over_legal_balls: 5,
      current_over_bowler_runs: 5,
      batters: {
        B5: { id: 'B5', runs: 5, balls_faced: 4, fours: 1, sixes: 0, is_out: false },
        B4: { id: 'B4', runs: 28, balls_faced: 25, fours: 2, sixes: 0, is_out: false },
      },
      bowlers: {
        W2: { id: 'W2', legal_balls: 23, maidens: 0, runs_conceded: 29, wickets: 2 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'none',
      runs_off_bat: 0,
      physical_runs: 1,
      is_wicket: true,
      dismissal_type: 'caught',
      dismissed_batter_id: 'B5',
      fielder_id: 'F1',
      incoming_batter_id: 'B6',
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('125/4 (15.0)');
    expect(res.state.prompt_new_bowler).toBe(true);
    expect(res.state.bowlers.W2.wickets).toBe(3);
    expect(res.state.bowlers.W2.legal_balls).toBe(24);
    expect(res.state.previous_over_bowlers).toEqual(['W2']);
    expect(res.state.striker_id).toBe('B4');
    expect(res.state.non_striker_id).toBe('B6');
    expect(res.milestones).toContain('3_wicket_haul:W2');
  });

  it('8. Single Run on the 6th Legal Ball (6.5) — Double Swap Retention', () => {
    const state = makeBaseState({
      runs: 48,
      wickets: 1,
      legal_balls: 41,
      score_display: '48/1 (6.5)',
      striker_id: 'B1',
      non_striker_id: 'B2',
      current_bowler_id: 'W1',
      current_over_bowlers: ['W1'],
      current_over_legal_balls: 5,
      batters: {
        B1: { id: 'B1', runs: 29, balls_faced: 22, fours: 3, sixes: 0, is_out: false },
        B2: { id: 'B2', runs: 14, balls_faced: 19, fours: 1, sixes: 0, is_out: false },
      },
      bowlers: {
        W1: { id: 'W1', legal_balls: 11, maidens: 0, runs_conceded: 15, wickets: 1 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'none',
      runs_off_bat: 1,
      physical_runs: 1,
      is_wicket: false,
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('49/1 (7.0)');
    expect(res.state.prompt_new_bowler).toBe(true);
    expect(res.state.batters.B1.runs).toBe(30);
    expect(res.state.batters.B1.balls_faced).toBe(23);
    expect(res.state.bowlers.W1.runs_conceded).toBe(16);
    expect(res.state.bowlers.W1.legal_balls).toBe(12);
    expect(res.state.previous_over_bowlers).toEqual(['W1']);
    expect(res.state.striker_id).toBe('B1');
    expect(res.state.non_striker_id).toBe('B2');
  });

  it('9. Accidental Short Run (2 Physical Runs, 1 Short)', () => {
    const state = makeBaseState({
      runs: 55,
      wickets: 2,
      legal_balls: 43,
      score_display: '55/2 (7.1)',
      striker_id: 'B3',
      non_striker_id: 'B4',
      current_bowler_id: 'W3',
      batters: {
        B3: { id: 'B3', runs: 20, balls_faced: 15, fours: 2, sixes: 0, is_out: false },
        B4: { id: 'B4', runs: 18, balls_faced: 12, fours: 2, sixes: 0, is_out: false },
      },
      bowlers: {
        W3: { id: 'W3', legal_balls: 7, maidens: 0, runs_conceded: 10, wickets: 0 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'none',
      runs_off_bat: 2,
      physical_runs: 2,
      short_runs: 1,
      deliberate_short_run: false,
      is_wicket: false,
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('56/2 (7.2)');
    expect(res.state.batters.B3.runs).toBe(21);
    expect(res.state.batters.B3.balls_faced).toBe(16);
    expect(res.state.bowlers.W3.runs_conceded).toBe(11);
    expect(res.state.striker_id).toBe('B3');
    expect(res.state.non_striker_id).toBe('B4');
  });

  it('10. Overthrow Boundary (Law 19.8: 1 Completed + 1 Crossed + 4 Boundary)', () => {
    const state = makeBaseState({
      runs: 82,
      wickets: 2,
      legal_balls: 63,
      score_display: '82/2 (10.3)',
      striker_id: 'B2',
      non_striker_id: 'B4',
      current_bowler_id: 'W4',
      batters: {
        B2: { id: 'B2', runs: 48, balls_faced: 35, fours: 4, sixes: 1, is_out: false },
        B4: { id: 'B4', runs: 10, balls_faced: 11, fours: 1, sixes: 0, is_out: false },
      },
      bowlers: {
        W4: { id: 'W4', legal_balls: 9, maidens: 0, runs_conceded: 14, wickets: 0 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'none',
      bat_contact: true,
      runs_completed_before_throw: 1,
      run_in_progress_crossed: true,
      overthrow_boundary: true,
      physical_runs: 2,
      is_wicket: false,
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('88/2 (10.4)');
    expect(res.state.batters.B2.runs).toBe(54);
    expect(res.state.batters.B2.balls_faced).toBe(36);
    expect(res.state.batters.B2.fours).toBe(5);
    expect(res.state.batters.B2.sixes).toBe(1);
    expect(res.state.bowlers.W4.runs_conceded).toBe(20);
    expect(res.state.striker_id).toBe('B2');
    expect(res.milestones).toContain('half_century:B2');
  });

  it('11. Maiden Over Preserved Despite 7 Runs in Byes & Leg Byes', () => {
    const state = makeBaseState({
      runs: 22,
      wickets: 0,
      legal_balls: 29,
      score_display: '22/0 (4.5)',
      striker_id: 'B1',
      non_striker_id: 'B2',
      current_bowler_id: 'W1',
      current_over_bowlers: ['W1'],
      current_over_bowler_runs: 0,
      current_over_legal_balls: 5,
      extras: { Wd: 0, NB: 0, B: 4, LB: 1, P_bat: 0, P_field: 0 },
      batters: {
        B1: { id: 'B1', runs: 10, balls_faced: 15, fours: 1, sixes: 0, is_out: false },
        B2: { id: 'B2', runs: 7, balls_faced: 14, fours: 0, sixes: 0, is_out: false },
      },
      bowlers: {
        W1: { id: 'W1', legal_balls: 11, maidens: 0, runs_conceded: 8, wickets: 0 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'leg_bye',
      runs: 2,
      physical_runs: 2,
      is_wicket: false,
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('24/0 (5.0)');
    expect(res.state.prompt_new_bowler).toBe(true);
    expect(res.state.extras.LB).toBe(3);
    expect(res.state.batters.B1.runs).toBe(10);
    expect(res.state.batters.B1.balls_faced).toBe(16);
    expect(res.state.bowlers.W1.runs_conceded).toBe(8);
    expect(res.state.bowlers.W1.maidens).toBe(1);
    expect(res.state.striker_id).toBe('B2');
    expect(res.state.non_striker_id).toBe('B1');
  });

  it('12. Mid-Over Bowler Injury Replacement & Split Over Accounting', () => {
    const state = makeBaseState({
      runs: 70,
      wickets: 2,
      legal_balls: 56,
      score_display: '70/2 (9.2)',
      striker_id: 'B3',
      non_striker_id: 'B4',
      current_bowler_id: 'W2',
      previous_over_bowlers: ['W1'],
      current_over_bowlers: ['W2'],
      current_over_bowler_runs: 0,
      current_over_legal_balls: 2,
      bowlers: {
        W1: { id: 'W1', legal_balls: 12, maidens: 0, runs_conceded: 14, wickets: 0 },
        W2: { id: 'W2', legal_balls: 8, maidens: 0, runs_conceded: 16, wickets: 1 },
        W3: { id: 'W3', legal_balls: 6, maidens: 0, runs_conceded: 12, wickets: 0 },
      },
    });

    const badChange = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'change_bowler',
      new_bowler_id: 'W1',
      mid_over_injury: true,
    });
    expect(badChange.accepted).toBe(false);
    expect(badChange.error?.code).toBe('CONSECUTIVE_OVER_VIOLATION');

    let cur = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'change_bowler',
      new_bowler_id: 'W3',
      mid_over_injury: true,
    }).state;

    for (let i = 0; i < 4; i++) {
      cur = applyEvent(DEFAULT_MATCH_CONFIG, cur, {
        type: 'delivery',
        extra_type: 'none',
        runs_off_bat: 0,
        is_wicket: false,
      }).state;
    }

    expect(cur.score_display).toBe('70/2 (10.0)');
    expect(cur.prompt_new_bowler).toBe(true);
    expect(cur.bowlers.W2.maidens).toBe(0);
    expect(cur.bowlers.W3.maidens).toBe(0);
    expect(formatOvers(cur.bowlers.W2.legal_balls)).toBe('1.2');
    expect(formatOvers(cur.bowlers.W3.legal_balls)).toBe('1.4');
    expect(cur.previous_over_bowlers).toEqual(['W2', 'W3']);
  });

  it('13. Non-Striker Run Out Before Delivery (Mankad) During Free Hit', () => {
    const state = makeBaseState({
      runs: 102,
      wickets: 3,
      legal_balls: 100,
      score_display: '102/3 (16.4)',
      striker_id: 'B4',
      non_striker_id: 'B5',
      current_bowler_id: 'W1',
      is_free_hit: true,
      batters: {
        B4: { id: 'B4', runs: 31, balls_faced: 24, fours: 3, sixes: 1, is_out: false },
        B5: { id: 'B5', runs: 14, balls_faced: 12, fours: 1, sixes: 0, is_out: false },
      },
      bowlers: {
        W1: { id: 'W1', legal_balls: 22, maidens: 0, runs_conceded: 22, wickets: 2 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      pre_release: true,
      is_wicket: true,
      dismissal_type: 'run_out',
      dismissed_batter_id: 'B5',
      fielder_id: 'W1',
      incoming_batter_id: 'B6',
      incoming_batter_end: 'non_striker',
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('102/4 (16.4)');
    expect(res.state.is_free_hit).toBe(true);
    expect(res.state.batters.B4.balls_faced).toBe(24);
    expect(res.state.batters.B5.is_out).toBe(true);
    expect(res.state.bowlers.W1.wickets).toBe(2);
    expect(res.state.bowlers.W1.legal_balls).toBe(22);
    expect(res.state.striker_id).toBe('B4');
    expect(res.state.non_striker_id).toBe('B6');
  });

  it('14. Mid-Over Target Chased via Six (2nd Innings)', () => {
    const state = makeBaseState({
      innings_number: 2,
      target: 150,
      runs: 148,
      wickets: 6,
      legal_balls: 112,
      score_display: '148/6 (18.4)',
      striker_id: 'B7',
      non_striker_id: 'B8',
      current_bowler_id: 'W4',
      batters: {
        B7: { id: 'B7', runs: 22, balls_faced: 11, fours: 2, sixes: 1, is_out: false },
        B8: { id: 'B8', runs: 4, balls_faced: 5, fours: 0, sixes: 0, is_out: false },
      },
      bowlers: {
        W4: { id: 'W4', legal_balls: 22, maidens: 0, runs_conceded: 30, wickets: 1 },
      },
    });

    const res = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'none',
      runs_off_bat: 6,
      is_boundary_six: true,
      is_wicket: false,
    });

    expect(res.accepted).toBe(true);
    expect(res.state.score_display).toBe('154/6 (18.5)');
    expect(res.state.status).toBe('COMPLETED');
    expect(res.state.crr).toBe(8.18);
    expect(res.state.rrr).toBeNull();
    expect(res.state.batters.B7.runs).toBe(28);
    expect(res.state.batters.B7.sixes).toBe(2);
    expect(res.state.bowlers.W4.runs_conceded).toBe(36);
    expect(res.state.result_text).toBe('Team 2 won by 4 wickets (with 7 balls remaining)');
  });

  it('15. Last-Ball Tie With Run Out -> Super Over & Career Stats Isolation', () => {
    const state = makeBaseState({
      innings_number: 2,
      target: 161,
      runs: 159,
      wickets: 9,
      legal_balls: 119,
      score_display: '159/9 (19.5)',
      striker_id: 'B11',
      non_striker_id: 'B10',
      current_bowler_id: 'W1',
      batters: {
        B11: { id: 'B11', runs: 3, balls_faced: 2, fours: 0, sixes: 0, is_out: false },
        B10: { id: 'B10', runs: 1, balls_faced: 1, fours: 0, sixes: 0, is_out: false },
      },
      bowlers: {
        W1: { id: 'W1', legal_balls: 23, maidens: 0, runs_conceded: 31, wickets: 2 },
      },
    });

    const tieBall = applyEvent(DEFAULT_MATCH_CONFIG, state, {
      type: 'delivery',
      extra_type: 'none',
      runs_off_bat: 1,
      physical_runs: 1,
      is_wicket: true,
      dismissal_type: 'run_out',
      dismissed_batter_id: 'B10',
      fielder_id: 'F1',
    });

    expect(tieBall.accepted).toBe(true);
    expect(tieBall.state.score_display).toBe('160/10 (20.0)');
    expect(tieBall.state.batters.B11.runs).toBe(4);
    expect(tieBall.state.batters.B11.balls_faced).toBe(3);
    expect(tieBall.state.status).toBe('SUPER_OVER_PENDING');

    const afterSuperOver = applyEvent(DEFAULT_MATCH_CONFIG, tieBall.state, {
      type: 'super_over_result',
      innings1: {
        runs: 16,
        wickets: 0,
        legal_balls: 6,
        batters: {
          B1: { runs: 14, balls_faced: 4 },
          B3: { runs: 2, balls_faced: 2 },
        },
        bowlers: {},
      },
      innings2: {
        runs: 11,
        wickets: 2,
        legal_balls: 4,
        batters: {},
        bowlers: {
          W2: { wickets: 2, runs_conceded: 11, legal_balls: 4 },
        },
      },
    });

    expect(afterSuperOver.accepted).toBe(true);
    expect(afterSuperOver.state.status).toBe('COMPLETED');
    expect(afterSuperOver.state.result_text).toBe('Match Tied (Team 1 won the Super Over)');
    // Isolation check: main match totals & batters/bowlers untouched by Super Over
    expect(afterSuperOver.state.score_display).toBe('160/10 (20.0)');
    expect(afterSuperOver.state.batters.B1).toBeUndefined();
    expect(afterSuperOver.state.super_over?.innings1.runs).toBe(16);
    expect(afterSuperOver.state.super_over?.innings2.wickets).toBe(2);
  });
});
