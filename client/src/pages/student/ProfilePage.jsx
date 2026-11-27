import { Calendar, GraduationCap, Mail, Shield, User } from 'lucide-react';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your authenticated university account details.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardContent className="space-y-4 p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-white">
              <User className="h-8 w-8" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {user?.name || 'Student'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">{user?.email}</p>
              <div className="mt-2 flex justify-center">
                <Badge variant="info" className="capitalize">
                  {user?.role || 'student'} Role
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Account Metadata</CardTitle>
            <CardDescription>Verified from your JWT session (/api/auth/me)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                <Mail className="h-4 w-4 text-blue-700" aria-hidden="true" />
                University Email
              </span>
              <span className="font-medium text-slate-900">{user?.email}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                <GraduationCap className="h-4 w-4 text-blue-700" aria-hidden="true" />
                Department
              </span>
              <span className="font-medium text-slate-900">
                {user?.department || 'Not specified'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                <Shield className="h-4 w-4 text-blue-700" aria-hidden="true" />
                Access Scope
              </span>
              <span className="font-medium capitalize text-slate-900">
                {user?.role}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                <Calendar className="h-4 w-4 text-blue-700" aria-hidden="true" />
                Member Since
              </span>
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
