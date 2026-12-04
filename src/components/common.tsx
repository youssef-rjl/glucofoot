import { useState } from 'react';
import type { Finding, FindingKind } from '../types';
import { RULES } from '../logic/rules';
import { SOURCES } from '../logic/sources';

export const KIND_LABEL: Record<FindingKind, string> = {
  observation: 'Observation',
  discuss_with_doctor: 'Discuss with doctor',
  show_doctor: 'Show your doctor',
  uncertain: 'Uncertain',
  excluded: 'Not interpreted',
};

export function RuleBadge({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const rule = RULES[id];
  const src = rule && SOURCES[rule.sourceId];
  return (
    <span className="rule">
      <button className="rule-id" onClick={() => setOpen(!open)} aria-expanded={open} title="Show the rule and its source">
        {id}
      </button>
      {open && rule && (
        <span className="rule-pop" role="note">
          <b>{rule.title}</b>
          <br />
          Source: {src?.label}
          <br />
          <small>{src?.detail}</small>
        </span>
      )}
    </span>
  );
}

export function FindingItem({ f }: { f: Finding }) {
  return (
    <li className={`finding k-${f.kind}`}>
      <div className="finding-head">
        <span className="kind">{KIND_LABEL[f.kind]}</span>
        <RuleBadge id={f.ruleId} />
      </div>
      <p>{f.message}</p>
    </li>
  );
}

export function FindingList({ findings, empty }: { findings: Finding[]; empty?: string }) {
  if (!findings.length) return empty ? <p className="muted">{empty}</p> : null;
  return <ul className="findings">{findings.map((f, i) => <FindingItem key={f.ruleId + i} f={f} />)}</ul>;
}

export function SafetyBanner() {
  return (
    <div className="safety" role="note">
      This tool organises your data for your doctor. It does not diagnose, does not judge urgency and never changes your treatment.
    </div>
  );
}
