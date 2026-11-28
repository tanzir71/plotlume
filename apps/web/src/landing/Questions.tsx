import { GITHUB_URL } from '../components/PublicShell';
import { Container } from '../design/ui';
import './questions.css';

export const QUESTIONS = [
  {
    q: 'Do I need an API key to show a chart?',
    a: 'No. Exported files and the <plotlume-chart> element render without one. Keys are only for AI generation, and they belong on your server or in a GitHub secret.',
  },
  {
    q: 'What happens to my data?',
    a: 'Prompts and raw rows are processed in memory and never stored. Plotlume keeps only the chart’s transformed data, spec and findings, and deleting a chart scrubs them.',
  },
  {
    q: 'Which charts can it make?',
    a: '46 types in eight families: change over time, comparison, part to whole, distribution, relationship, flow, maps, and numbers and tables. Plotlume recommends the one that fits your columns, explains why, and lets you switch for free.',
  },
  {
    q: 'Can I change what the AI made?',
    a: 'Yes. Ask for a change in plain words, adjust it in the inspector, or edit the spec file directly. Inspector edits cost nothing.',
  },
  {
    q: 'What if a finding is wrong?',
    a: 'Every number is recomputed from your rows before it’s shown. Findings that fail the check are flagged in the studio and never published.',
  },
] as const;

/** "Questions, answered.": answers shown in full, no accordions. */
export function Questions() {
  return (
    <section className="lp-questions" aria-labelledby="questions-title">
      <Container className="lp-questions-grid">
        <div>
          <h2 id="questions-title" className="pl-display-m">
            Questions,
            <br />
            answered.
          </h2>
          <p className="pl-body-m pl-muted">
            Still unsure? <a href={`${GITHUB_URL}/issues`}>Open an issue on GitHub.</a> A human
            reads every one.
          </p>
        </div>
        <dl className="lp-questions-list">
          {QUESTIONS.map((item) => (
            <div key={item.q}>
              <dt className="pl-label-m">{item.q}</dt>
              <dd className="pl-body-s pl-muted">{item.a}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
