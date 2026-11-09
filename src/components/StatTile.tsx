/*
  Static summary tile in the KPI visual language: small uppercase label, a large
  tabular value, and a one-line context note. Reused by the section summaries that
  do not need the count-up animation of the main KPI strip.
*/
export function StatTile({
  label,
  value,
  context,
}: {
  label: string;
  value: string;
  context: string;
}) {
  return (
    <div className="card card-static p-6">
      <span className="u-eyebrow">{label}</span>
      <div className="u-kpi mt-3">{value}</div>
      <span className="u-body mt-2 block">{context}</span>
    </div>
  );
}
