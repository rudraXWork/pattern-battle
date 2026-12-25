import { useEffect, useRef, useState } from 'react';
import { api } from '@/data/api';
import type { Battle } from '@/data/types';

export function useBattleFocus(id: string, phase: Battle['state'] | undefined) {
  const [full, setFull] = useState(!!document.fullscreenElement);
  const [message, setMessage] = useState('');
  const entered = useRef(false);
  const supported = document.fullscreenEnabled && !!document.documentElement.requestFullscreen;

  async function enter() {
    if (!supported || document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen();
      entered.current = true;
      setMessage('');
    } catch {
      setMessage('Fullscreen was blocked. Allow fullscreen in your browser and try again.');
    }
  }

  function exit() {
    if (entered.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    entered.current = false;
  }

  useEffect(() => () => exit(), [id]);
  useEffect(() => {
    if (phase === 'FINISHED') exit();
    let away = false;
    let pending: ReturnType<typeof setTimeout> | undefined;
    function report(reason: 'away' | 'fullscreen') {
      if (phase !== 'LIVE' || away) return;
      away = true;
      void api.reportBattleFocus(id, reason).catch(() => setMessage('Could not send the screen alert.'));
    }
    function fullscreen() {
      setFull(!!document.fullscreenElement);
      // Brave exits fullscreen just before hiding the tab on a switch.
      if (!document.fullscreenElement) pending = setTimeout(() => {
        pending = undefined;
        report('fullscreen');
      }, 200);
      else {
        if (pending) report('fullscreen');
        clearTimeout(pending);
        pending = undefined;
        away = false;
      }
    }
    function blur() {
      clearTimeout(pending);
      pending = undefined;
      report('away');
    }
    function focus() {
      if (!document.hidden && document.hasFocus() && (!supported || document.fullscreenElement)) away = false;
    }
    function visibility() { if (document.hidden) blur(); else focus(); }

    document.addEventListener('fullscreenchange', fullscreen);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    window.addEventListener('pagehide', blur);
    if (phase === 'LIVE') {
      if (document.hidden || !document.hasFocus()) blur();
      else if (supported && !document.fullscreenElement) report('fullscreen');
    }
    return () => {
      clearTimeout(pending);
      document.removeEventListener('fullscreenchange', fullscreen);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
      window.removeEventListener('pagehide', blur);
    };
  }, [id, phase, supported]);

  return { enter, exit, full, message, supported };
}
