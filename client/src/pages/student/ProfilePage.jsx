import { Badge } from '../../components/ui/Badge.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDateTime } from '../../utils/formatters.js';

export function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Profile</h1>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Your university account details.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardContent className="space-y-2 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-orange-50 text-sm font-semibold text-orange-600">
              {(user?.name || 'S').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {user?.name || 'Student'}
              </h2>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <Badge variant="info" className="capitalize">
              {user?.role || 'student'}
            </Badge>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
            <CardDescription>Verified session metadata</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 text-[13px]">
            <div className="flex items-center justify-between px-5 py-3">
              <span className="text-slate-500">Email</span>
              <span className="font-medium text-slate-900">{user?.email}</span>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <span className="text-slate-500">Department</span>
              <span className="font-medium text-slate-900">
                {user?.department || 'Not specified'}
              </span>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <span className="text-slate-500">Role</span>
              <span className="font-medium capitalize text-slate-900">
                {user?.role}
              </span>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <span className="text-slate-500">Member Since</span>
              <span className="font-medium text-slate-900">
                {formatDateTime(user?.createdAt)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
