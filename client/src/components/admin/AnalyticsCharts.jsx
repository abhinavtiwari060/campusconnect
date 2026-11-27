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
  Assigned: '#0284c7',
  'In Progress': '#1d4ed8',
  Resolved: '#059669',
};

const PRIORITY_COLORS = {
  Low: '#64748b',
  Medium: '#1d4ed8',
  High: '#d97706',
  Critical: '#dc2626',
};

export function PerformanceMetricsRow({ performance }) {
  if (!performance) return null;

  const cards = [
    {
      label: 'Avg Resolution Time',
      value: `${performance.averageResolutionHours ?? 0} hrs`,
      hint: 'Calculated from resolved timestamps',
    },
    {
      label: 'Unresolved Complaints',
      value: performance.unresolvedCount ?? 0,
      hint: 'Pending + Assigned + In Progress',
    },
    {
      label: 'Top Reported Category',
      value: performance.mostFrequentCategory || 'N/A',
      hint: 'Highest intake volume',
    },
    {
      label: 'Resolution Rate',
      value: `${performance.resolutionPercentage ?? 0}%`,
      hint: 'Resolved out of total complaints',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((metric) => (
        <Card key={metric.label}>
          <CardContent className="space-y-1 p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {metric.label}
            </p>
            <p className="truncate text-xl font-bold tracking-tight text-slate-900">
              {metric.value}
            </p>
            <p className="text-xs text-slate-500">{metric.hint}</p>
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
        <CardTitle>Complaints by Category</CardTitle>
        <CardDescription>Open vs resolved tickets per category</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="open" name="Open" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
              <Bar
                dataKey="resolved"
                name="Resolved"
                fill="#0f172a"
                radius={[6, 6, 0, 0]}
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
        <CardTitle>Complaints by Priority</CardTitle>
        <CardDescription>Severity breakdown across Low, Medium, High, Critical</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="priority" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
              <Tooltip />
              <Bar dataKey="count" name="Complaints" radius={[6, 6, 0, 0]}>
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
        <CardTitle>Monthly Complaint Trends</CardTitle>
        <CardDescription>Monthly reported vs resolved complaints</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
              <Tooltip />
              <Legend />
              <Area
                type="monotone"
                dataKey="reported"
                name="Reported"
                stroke="#1d4ed8"
                fill="#dbeafe"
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
        <CardTitle>Department-Wise Complaints</CardTitle>
        <CardDescription>Active vs resolved workload per department</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="active" name="Active" fill="#d97706" radius={[6, 6, 0, 0]} />
              <Bar
                dataKey="resolved"
                name="Resolved"
                fill="#0f172a"
                radius={[6, 6, 0, 0]}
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
        <CardTitle>Complaint Status Distribution</CardTitle>
        <CardDescription>Pending, Assigned, In Progress, and Resolved share</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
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
