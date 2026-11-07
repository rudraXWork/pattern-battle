// Glicko-2 ratings for ranked battles.
//
// Implements Mark Glickman's "Example of the Glicko-2 system" (glicko.net/glicko/glicko2.pdf),
// steps 1-8, with the Illinois root finder for the volatility update. The worked
// example from that paper is the first test in backend/test/rating.test.js.
//
// A ranked room is one rating period. Each player is scored against every other
// player in the room: finishing above someone is a win, level is a draw, below is a loss.

export const DEFAULT_RATING = 1500;
export const DEFAULT_RD = 350;
export const DEFAULT_VOLATILITY = 0.06;
// System constant: how much volatility may change in one period. Glickman suggests 0.3-1.2.
export const TAU = 0.5;
// Ratings with a deviation above this are shown as provisional ("1500?").
export const PROVISIONAL_RD = 110;
// Inactivity widens the deviation by one rating period per this many days.
export const PERIOD_DAYS = 7;

const SCALE = 173.7178;
const EPSILON = 0.000001;

const g = (phi) => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
const expected = (mu, muJ, phiJ) => 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));

/**
 * Widen a deviation for time away (Glicko-2 step 6 applied once per idle period),
 * capped at the starting deviation.
 */
export function inflate({ rating, rd, volatility }, idlePeriods = 0) {
  if (!(idlePeriods > 0)) return { rating, rd, volatility };
  const phi = rd / SCALE;
  const widened = Math.sqrt(phi * phi + idlePeriods * volatility * volatility) * SCALE;
  return { rating, rd: Math.min(DEFAULT_RD, widened), volatility };
}

function newVolatility(phi, sigma, v, delta, tau) {
  const a = Math.log(sigma * sigma);
  const f = (x) => {
    const ex = Math.exp(x);
    return (ex * (delta * delta - phi * phi - v - ex)) / (2 * (phi * phi + v + ex) ** 2) - (x - a) / (tau * tau);
  };
  let A = a;
  let B;
  if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
  else {
    let k = 1;
    while (f(a - k * tau) < 0) k++;
    B = a - k * tau;
  }
  let fA = f(A), fB = f(B);
  while (Math.abs(B - A) > EPSILON) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2;
    B = C; fB = fC;
  }
  return Math.exp(A / 2);
}

/**
 * One Glicko-2 rating period for one player.
 * @param player {rating, rd, volatility}
 * @param games  [{rating, rd, score}] where score is 1, 0.5 or 0
 */
export function update(player, games, tau = TAU) {
  const mu = (player.rating - DEFAULT_RATING) / SCALE;
  const phi = player.rd / SCALE;
  const sigma = player.volatility;
  if (!games.length) {
    return { rating: player.rating, rd: Math.min(DEFAULT_RD, Math.sqrt(phi * phi + sigma * sigma) * SCALE), volatility: sigma };
  }
  let vInv = 0, sum = 0;
  for (const game of games) {
    const muJ = (game.rating - DEFAULT_RATING) / SCALE;
    const phiJ = game.rd / SCALE;
    const E = expected(mu, muJ, phiJ);
    vInv += g(phiJ) ** 2 * E * (1 - E);
    sum += g(phiJ) * (game.score - E);
  }
  const v = 1 / vInv;
  const delta = v * sum;
  const sigmaPrime = newVolatility(phi, sigma, v, delta, tau);
  const phiStar = Math.sqrt(phi * phi + sigmaPrime * sigmaPrime);
  const phiPrime = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muPrime = mu + phiPrime * phiPrime * sum;
  return { rating: muPrime * SCALE + DEFAULT_RATING, rd: phiPrime * SCALE, volatility: sigmaPrime };
}

/**
 * Rate a finished room.
 * @param players [{id, rating, rd, volatility, place}] where a lower place is better and equal places tie
 * @returns Map of id -> {rating, rd, volatility}
 */
export function rateRoom(players, tau = TAU) {
  const result = new Map();
  for (const me of players) {
    const games = players.filter((p) => p.id !== me.id).map((p) => ({
      rating: p.rating, rd: p.rd,
      score: me.place < p.place ? 1 : me.place === p.place ? 0.5 : 0,
    }));
    result.set(me.id, update(me, games, tau));
  }
  return result;
}

export const provisional = (rd) => rd > PROVISIONAL_RD;
