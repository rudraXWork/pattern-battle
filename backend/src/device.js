/**
 * Whether a request says it comes from a phone. Browsers report this themselves, so it can be
 * faked (for example with "desktop site"): it keeps ranked rooms fair for ordinary players and is
 * not proof against someone determined. Mirrors frontend/src/lib/device.ts.
 */
export function isPhone(req) {
  const agent = req.get('User-Agent') ?? '';
  return (/Mobi/i.test(agent) && !/iPad/.test(agent)) || req.get('Sec-CH-UA-Mobile') === '?1';
}

export function requireComputer(req, ranked) {
  if (ranked && isPhone(req)) throw Object.assign(new Error('Ranked battles need a computer. On a phone you can practise and play casual rooms.'), { status: 403 });
}
