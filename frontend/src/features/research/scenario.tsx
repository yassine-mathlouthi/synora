'use client';

import { tooltipStyle } from './coverage';
import { useReducedMotion } from 'motion/react';
import { Calculator } from 'lucide-react';
import { useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const fields = [
  { id: 'investment', label: 'Initial investment', step: '0.01' },
  { id: 'price', label: 'Monthly price per customer', step: '0.01' },
  { id: 'customers', label: 'Monthly customers', step: '1' },
  { id: 'cost', label: 'Monthly operating costs', step: '0.01' },
] as const;
const currencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'] as const;
const amountLimit = 1_000_000;
type Field = (typeof fields)[number]['id'];

function numberFrom(input: string, integer: boolean) {
  const value = Number(input);
  if (!input || !Number.isFinite(value) || value < 0 || value > amountLimit)
    return null;
  if (integer) return Number.isInteger(value) ? value : null;
  const cents = Math.round(value * 100);
  return Math.abs(value * 100 - cents) < 0.00001 ? cents : null;
}

export function FinancialScenario() {
  const reduced = useReducedMotion();
  const [inputs, setInputs] = useState<Record<Field, string>>({
    investment: '',
    price: '',
    customers: '',
    cost: '',
  });
  const [currency, setCurrency] = useState<string>(currencies[0]);
  const investment = numberFrom(inputs.investment, false);
  const price = numberFrom(inputs.price, false);
  const customers = numberFrom(inputs.customers, true);
  const cost = numberFrom(inputs.cost, false);
  const money = new Intl.NumberFormat('en', { style: 'currency', currency });
  const compact = new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const monthly =
    price !== null && customers !== null && cost !== null
      ? price * customers - cost
      : null;
  const data =
    monthly !== null && investment !== null
      ? Array.from({ length: 13 }, (_, month) => ({
          month,
          cash: (monthly * month - investment) / 100,
        }))
      : null;
  const breakEven =
    investment === null || monthly === null
      ? null
      : investment === 0
        ? 0
        : monthly > 0
          ? Math.ceil(investment / monthly)
          : null;
  return (
    <section className="card space-y-4 p-5" aria-labelledby="scenario-title">
      <div>
        <p className="eyebrow mb-1">Hypothetical · not market data</p>
        <h2
          id="scenario-title"
          className="section-title flex items-center gap-2"
        >
          <Calculator size={18} className="text-accent" /> Financial scenario
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Enter your own assumptions for a 12-month cash projection. The model
          assumes a fixed number of paying customers and fixed monthly costs,
          with no taxes, churn or financing.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div>
          <label htmlFor="scenario-currency" className="field-label">
            Currency
          </label>
          <select
            id="scenario-currency"
            className="field"
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
          >
            {currencies.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        {fields.map(({ id, label, step }) => (
          <div key={id}>
            <label htmlFor={`scenario-${id}`} className="field-label">
              {label}
            </label>
            <input
              id={`scenario-${id}`}
              type="number"
              min={0}
              max={amountLimit}
              step={step}
              className="field"
              value={inputs[id]}
              aria-invalid={
                inputs[id] !== '' &&
                numberFrom(inputs[id], id === 'customers') === null
              }
              onChange={(event) =>
                setInputs({ ...inputs, [id]: event.target.value })
              }
              placeholder="Enter value"
            />
          </div>
        ))}
      </div>
      {data && monthly !== null ? (
        <>
          <dl className="grid gap-3 rounded-lg bg-surface p-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted">Monthly net cash</dt>
              <dd className="mt-1 font-bold tabular-nums">
                {money.format(monthly / 100)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Cumulative cash after 12 months</dt>
              <dd className="mt-1 font-bold tabular-nums">
                {money.format(data[12].cash)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Break-even in this horizon</dt>
              <dd className="mt-1 font-bold">
                {breakEven !== null && breakEven <= 12
                  ? `Month ${breakEven}`
                  : 'Not reached in 12 months'}
              </dd>
            </div>
          </dl>
          <div
            className="h-64 min-w-0"
            aria-label={`Projected cumulative cash by month, in ${currency}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 8, right: 20, bottom: 4, left: 4 }}
              >
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tickFormatter={(month) => `M${month}`}
                  tick={{ fill: 'var(--muted)', fontSize: 11 }}
                />
                <YAxis
                  width={58}
                  tickFormatter={(value) => compact.format(value)}
                  tick={{ fill: 'var(--muted)', fontSize: 11 }}
                />
                <Tooltip
                  labelFormatter={(month) => `Month ${month}`}
                  formatter={(value) =>
                    typeof value === 'number'
                      ? money.format(value)
                      : String(value ?? '')
                  }
                  contentStyle={tooltipStyle}
                />
                <Legend />
                <Line
                  type="linear"
                  dataKey="cash"
                  name={`Cumulative cash (${currency})`}
                  stroke="var(--accent)"
                  strokeWidth={3}
                  dot={false}
                  isAnimationActive={!reduced}
                  animationDuration={480}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold">
              View projection data
            </summary>
            <table className="mt-2 w-full text-left">
              <thead>
                <tr>
                  <th scope="col" className="border-b border-line py-2">
                    Month
                  </th>
                  <th scope="col" className="border-b border-line py-2">
                    Cumulative cash ({currency})
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map(({ month, cash }) => (
                  <tr key={month}>
                    <td className="border-b border-line py-1.5">{month}</td>
                    <td className="border-b border-line py-1.5 tabular-nums">
                      {money.format(cash)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      ) : (
        <p className="rounded-lg border border-dashed border-line p-4 text-sm text-muted">
          Enter all four inputs to show a projection. Use values from 0 to{' '}
          {amountLimit.toLocaleString()} and whole numbers for customers.
        </p>
      )}
    </section>
  );
}
