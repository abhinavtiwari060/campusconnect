import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/Card.jsx';

const STATUS_COLORS = {
  Pending: '#d97706',
  Assigned: '#fb923c',
  'In Progress': '#f97316',
  Resolved: '#059669',
};

const PRIORITY_COLORS = {
  Low: '#94a3b8',
  Medium: '#f97316',
  High: '#ea580c',
  Critical: '#dc2626',
};

export function PerformanceMetricsRow({ performance }) {
  if (!performance) return null;

  const cards = [
    {
      label: 'Avg Resolution Time',
      value: `${performance.averageResolutionHours ?? 0} hrs`,
    },
    {
      label: 'Unresolved',
      value: performance.unresolvedCount ?? 0,
    },
    {
      label: 'Top Category',
      value: performance.mostFrequentCategory || 'N/A',
    },
    {
      label: 'Resolution Rate',
      value: `${performance.resolutionPercentage ?? 0}%`,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((metric) => (
        <Card key={metric.label}>
          <CardContent className="space-y-0.5 px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">{metric.label}</p>
            <p className="truncate text-lg font-semibold tracking-tight text-slate-900">
              {metric.value}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function CategoryBarChart({ data = [] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>By Category</CardTitle>
        <CardDescription>Open vs resolved per category</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="open" name="Open" fill="#f97316" radius={[4, 4, 0, 0]} />
              <Bar
                dataKey="resolved"
                name="Resolved"
                fill="#475569"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function PriorityBarChart({ data = [] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>By Priority</CardTitle>
        <CardDescription>Severity breakdown</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="priority" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip />
              <Bar dataKey="count" name="Complaints" radius={[4, 4, 0, 0]}>
                {data.map((entry) => (
                  <Cell
                    key={entry.priority}
                    fill={PRIORITY_COLORS[entry.priority] || '#64748b'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function MonthlyTrendChart({ data = [] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Trends</CardTitle>
        <CardDescription>Reported vs resolved over time</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip />
              <Legend />
              <Area
                type="monotone"
                dataKey="reported"
                name="Reported"
                stroke="#f97316"
                fill="#ffedd5"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#059669"
                fill="#d1fae5"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function DepartmentVolumeChart({ data = [] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>By Department</CardTitle>
        <CardDescription>Active vs resolved workload</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="active" name="Active" fill="#f97316" radius={[4, 4, 0, 0]} />
              <Bar
                dataKey="resolved"
                name="Resolved"
                fill="#475569"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function StatusDistributionChart({ data = [] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status Distribution</CardTitle>
        <CardDescription>Current ticket states</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={82}
                paddingAngle={3}
              >
                {data.map((entry) => (
                  <Cell
                    key={entry.status}
                    fill={STATUS_COLORS[entry.status] || '#64748b'}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
