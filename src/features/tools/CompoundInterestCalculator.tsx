import { useState } from "react";
import { TrendingUp } from "lucide-react";
import { Card, Field, Input, PageContainer, PageHeader } from "@/components/ui";

export function CompoundInterestCalculator() {
  const [principal, setPrincipal] = useState("10000");
  const [monthlyContribution, setMonthlyContribution] = useState("500");
  const [annualRate, setAnnualRate] = useState("7");
  const [years, setYears] = useState("30");

  const P = parseFloat(principal) || 0;
  const PMT = parseFloat(monthlyContribution) || 0;
  const r = (parseFloat(annualRate) || 0) / 100;
  const t = parseFloat(years) || 0;
  const n = 12;

  const futureValue =
    P * Math.pow(1 + r / n, n * t) + PMT * ((Math.pow(1 + r / n, n * t) - 1) / (r / n));
  const totalContributed = P + PMT * 12 * t;
  const interestEarned = futureValue - totalContributed;

  const dataPoints = [];
  for (let y = 0; y <= t; y += Math.max(1, Math.floor(t / 10))) {
    const fv =
      P * Math.pow(1 + r / n, n * y) + PMT * ((Math.pow(1 + r / n, n * y) - 1) / (r / n));
    dataPoints.push({ year: y, value: fv });
  }

  const maxVal = Math.max(...dataPoints.map((d) => d.value), 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <TrendingUp size={18} className="text-[var(--success)]" />
        <span className="font-semibold text-[var(--success)]">Compound Interest Calculator</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Initial Investment ($)">
          {(id) => (
            <Input
              id={id}
              type="number"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
            />
          )}
        </Field>
        <Field label="Monthly Contribution ($)">
          {(id) => (
            <Input
              id={id}
              type="number"
              value={monthlyContribution}
              onChange={(e) => setMonthlyContribution(e.target.value)}
            />
          )}
        </Field>
        <Field label="Annual Return (%)">
          {(id) => (
            <Input
              id={id}
              type="number"
              value={annualRate}
              onChange={(e) => setAnnualRate(e.target.value)}
            />
          )}
        </Field>
        <Field label="Years">
          {(id) => (
            <Input
              id={id}
              type="number"
              value={years}
              onChange={(e) => setYears(e.target.value)}
            />
          )}
        </Field>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[var(--radius-sm)] border border-[var(--success)]/40 bg-[var(--success-bg)] px-3 py-2.5">
          <div className="text-xs text-[var(--text-muted)]">Future Value</div>
          <div className="text-base font-bold text-[var(--success)]">
            ${futureValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
        </div>
        <div className="rounded-[var(--radius-sm)] border border-[var(--info)]/40 bg-[var(--info-bg)] px-3 py-2.5">
          <div className="text-xs text-[var(--text-muted)]">Total Contributed</div>
          <div className="text-base font-bold text-[var(--info)]">
            ${totalContributed.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
        </div>
        <div className="rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-bg)] px-3 py-2.5">
          <div className="text-xs text-[var(--text-muted)]">Interest Earned</div>
          <div className="text-base font-bold text-[var(--accent)]">
            ${interestEarned.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
        </div>
      </div>

      <div className="mb-2 flex h-20 items-end gap-1">
        {dataPoints.map((d, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <div
              className="w-full min-h-1 rounded-t-sm"
              style={{
                height: `${(d.value / maxVal) * 80}px`,
                background:
                  i === dataPoints.length - 1 ? "var(--success)" : "color-mix(in srgb, var(--success) 60%, transparent)",
              }}
            />
            <span className="text-xs text-[var(--text-muted)]">{d.year}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CompoundInterestToolPage() {
  return (
    <PageContainer size="sm" className="space-y-6">
      <PageHeader
        backTo={{ to: "/tools", label: "Calculators" }}
        eyebrow="Finance"
        title="Compound interest"
        subtitle="Project growth from an initial investment, monthly contributions, and annual return."
      />
      <Card className="stagger-item border-[var(--success)]/40 bg-[var(--success-bg)]">
        <CompoundInterestCalculator />
      </Card>
    </PageContainer>
  );
}
