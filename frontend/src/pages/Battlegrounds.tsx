import { SwordIcon } from '@phosphor-icons/react';
import { Page, PageHeader } from '@/components/layout/AppShell';
import { ButtonLink, EmptyState, Panel } from '@/components/ui';

export function Battlegrounds() {
  return <Page><PageHeader title="Battlegrounds" subtitle="Private coding rooms are the next phase after local practice." /><Panel><EmptyState icon={<SwordIcon size={26} />} title="Friend battles are coming next" body="You can practice and submit Java, Python, or C++ code to the local judge now. Shared rooms, timers, and live scores will follow." action={<ButtonLink to="/questions">Open practice</ButtonLink>} /></Panel></Page>;
}
export function BattleRoom() { return <Battlegrounds />; }
