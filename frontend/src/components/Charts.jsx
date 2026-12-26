import { useMemo } from 'react';
import { buildSpendingTrendData, buildLocationCountData } from '../utils/chartData';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

function formatIsoDateForDisplay(isoDate, includeYear = false) {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;

  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: includeYear ? 'numeric' : undefined,
    month: '2-digit',
    day: '2-digit',
  }).format(utcDate);
}

export default function Charts({ swipes = [] }) {
  const spendingData = useMemo(() => buildSpendingTrendData(swipes), [swipes]);
  const locationData = useMemo(() => buildLocationCountData(swipes), [swipes]);

  if (!swipes.length) {
    return <p>No data available.</p>;
  }

  return (
    <section aria-label="Dining analytics">
      <h2>Cumulative Usage Across the Semester</h2>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={spendingData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="date"
            tickFormatter={(value) => formatIsoDateForDisplay(value)}
          />
          <YAxis allowDecimals={false} />
          <Tooltip
            labelFormatter={(label) => formatIsoDateForDisplay(label, true)}
            formatter={(value, name) => [
              value,
              name === 'cumulativeTotal' ? 'Cumulative Uses' : 'Daily Uses',
            ]}
          />
          <Line
            type="monotone"
            dataKey="cumulativeTotal"
            name="cumulativeTotal"
            stroke="#4f46e5"
            strokeWidth={2}
          />
        </LineChart>
      </ResponsiveContainer>

      <h2>Most Visited Locations</h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={locationData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="location" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="visits" fill="#0d9488" />
        </BarChart>
      </ResponsiveContainer>
    </section>
  );
}