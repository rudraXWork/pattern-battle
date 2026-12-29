/**
 * Phones can practise and play casual rooms, but not ranked ones. The API applies the same
 * test to the request (backend/src/device.js), so keep the two in step.
 */
export const isPhone = /Mobi/i.test(navigator.userAgent) && !/iPad/.test(navigator.userAgent);

/** Touch is the main input: phones, and tablets without a mouse. Monaco does not support them. */
export const isTouch = window.matchMedia("(pointer: coarse)").matches;
