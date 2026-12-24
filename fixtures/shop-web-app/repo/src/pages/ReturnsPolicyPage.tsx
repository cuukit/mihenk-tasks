import { RETURNS_POLICY, RETURNS_POLICY_UPDATED } from '../content/legal/returnsPolicy';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatDate } from '../utils/dates';

export function ReturnsPolicyPage() {
  useDocumentTitle('Returns');
  return (
    <article className="legal-page">
      <h1>Returns policy</h1>
      {RETURNS_POLICY.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <p className="muted">Last updated {formatDate(RETURNS_POLICY_UPDATED)}.</p>
    </article>
  );
}
