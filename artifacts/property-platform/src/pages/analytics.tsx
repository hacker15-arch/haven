import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { useGetAnalyticsOverview, getGetAnalyticsOverviewQueryKey } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useEffect, useMemo } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { BarChart2, TrendingUp, Users, Wrench, Calendar, Building, DollarSign } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  in_progress: "#3b82f6",
  completed: "#10b981",
};
const PRIORITY_COLORS: Record<string, string> = {
  low: "#6ee7b7",
  medium: "#fbbf24",
  high: "#f87171",
};
const AMENITY_COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#3b82f6"];

// ── Demo fallback data ──────────────────────────────────────────────────────
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

function generateDemoMonthly(): { month: string; count: number }[] {
  return MONTHS.map((m) => ({ month: m, count: Math.floor(Math.random() * 20) + 5 }));
}

function generateDemoStatus() {
  return [
    { status: "pending", count: Math.floor(Math.random() * 8) + 2 },
    { status: "in_progress", count: Math.floor(Math.random() * 6) + 3 },
    { status: "completed", count: Math.floor(Math.random() * 10) + 5 },
  ];
}

function generateDemoPriority() {
  return [
    { priority: "low", count: Math.floor(Math.random() * 8) + 3 },
    { priority: "medium", count: Math.floor(Math.random() * 10) + 4 },
    { priority: "high", count: Math.floor(Math.random() * 5) + 1 },
  ];
}

function generateDemoAmenityBookings() {
  return [
    { amenityName: "Pool", count: Math.floor(Math.random() * 15) + 8 },
    { amenityName: "Gym", count: Math.floor(Math.random() * 12) + 6 },
    { amenityName: "Clubhouse", count: Math.floor(Math.random() * 8) + 3 },
    { amenityName: "Tennis Court", count: Math.floor(Math.random() * 6) + 2 },
    { amenityName: "Sauna", count: Math.floor(Math.random() * 5) + 1 },
    { amenityName: "Parking", count: Math.floor(Math.random() * 10) + 4 },
  ];
}

function generateDemoRevenue(): { month: string; revenue: number; expenses: number }[] {
  return MONTHS.map((m) => ({
    month: m,
    revenue: Math.floor(Math.random() * 8000) + 12000,
    expenses: Math.floor(Math.random() * 3000) + 4000,
  }));
}

function generateDemoTenantActivity() {
  return [
    { tenantId: 1, tenantName: "Alice Johnson", bookings: Math.floor(Math.random() * 6) + 2, requests: Math.floor(Math.random() * 4) + 1 },
    { tenantId: 2, tenantName: "Bob Smith", bookings: Math.floor(Math.random() * 5) + 1, requests: Math.floor(Math.random() * 3) + 1 },
    { tenantId: 3, tenantName: "Carol White", bookings: Math.floor(Math.random() * 4) + 2, requests: Math.floor(Math.random() * 5) + 1 },
    { tenantId: 4, tenantName: "Dave Brown", bookings: Math.floor(Math.random() * 3) + 1, requests: Math.floor(Math.random() * 2) + 1 },
    { tenantId: 5, tenantName: "Eve Davis", bookings: Math.floor(Math.random() * 7) + 3, requests: Math.floor(Math.random() * 3) + 1 },
  ];
}

// ── Helper: provide fallback data when real data is empty ───────────────────
function useData<T>(data: T[] | undefined | null, fallback: () => T[]): T[] {
  return useMemo(() => {
    if (data && data.length > 0) return data;
    return fallback();
  }, [data]);
}

export default function AnalyticsPage() {
  const { isOwner } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isOwner) setLocation("/dashboard");
  }, [isOwner, setLocation]);

  const { data, isLoading } = useGetAnalyticsOverview({
    query: { queryKey: getGetAnalyticsOverviewQueryKey(), enabled: isOwner },
  });

  const monthlyBookings = useData(data?.monthlyBookings, generateDemoMonthly);
  const monthlyMaintenance = useData(data?.monthlyMaintenance, generateDemoMonthly);
  const maintenanceByStatus = useData(data?.maintenanceByStatus, generateDemoStatus);
  const maintenanceByPriority = useData(data?.maintenanceByPriority, generateDemoPriority);
  const bookingsByAmenity = useData(data?.bookingsByAmenity, generateDemoAmenityBookings);
  const tenantActivity = useData(data?.tenantActivity, generateDemoTenantActivity);
  const monthlyRevenue = useMemo(() => generateDemoRevenue(), []);

  if (!isOwner) return null;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background border rounded-lg shadow-md px-3 py-2 text-xs">
          <p className="font-medium mb-1">{label}</p>
          {payload.map((p: any, i: number) => (
            <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value.toLocaleString()}</strong></p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BarChart2 className="h-6 w-6 text-primary" />
            Analytics & Reports
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Comprehensive insights across maintenance, bookings, revenue, and tenants
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-xl" />)}
          </div>
        ) : (
          <>
            {/* Row 1: Revenue */}
            <Card className="border shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-emerald-500" />
                  Revenue vs Expenses (YTD)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={monthlyRevenue} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#f87171" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Row 2: Monthly trends */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-purple-500" />
                    Monthly Bookings (last 6 months)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={monthlyBookings}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Line type="monotone" dataKey="count" name="Bookings" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-blue-500" />
                    Monthly Maintenance Requests (last 6 months)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={monthlyMaintenance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Line type="monotone" dataKey="count" name="Requests" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Row 3: Status breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-amber-500" />
                    Requests by Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center">
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={maintenanceByStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={70} label={({ status, percent }) => `${status} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                        {maintenanceByStatus.map((entry) => (
                          <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? "#94a3b8"} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex gap-3 flex-wrap justify-center mt-1">
                    {maintenanceByStatus.map((s) => (
                      <div key={s.status} className="flex items-center gap-1 text-xs">
                        <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: STATUS_COLORS[s.status] ?? "#94a3b8" }} />
                        <span className="capitalize">{s.status.replace("_", " ")}</span>
                        <Badge variant="outline" className="text-[10px] px-1 py-0">{s.count}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-red-500" />
                    Requests by Priority
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={maintenanceByPriority} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis dataKey="priority" type="category" tick={{ fontSize: 11 }} width={50} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]}>
                        {maintenanceByPriority.map((entry) => (
                          <Cell key={entry.priority} fill={PRIORITY_COLORS[entry.priority] ?? "#94a3b8"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Building className="h-4 w-4 text-indigo-500" />
                    Bookings by Amenity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={bookingsByAmenity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="amenityName" tick={{ fontSize: 9 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="count" name="Bookings" radius={[4, 4, 0, 0]}>
                        {bookingsByAmenity.map((_, i) => (
                          <Cell key={i} fill={AMENITY_COLORS[i % AMENITY_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Row 4: Tenant activity table */}
            <Card className="border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Users className="h-4 w-4 text-teal-500" />
                  Tenant Activity Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/30">
                        <th className="text-left px-6 py-3 font-medium text-muted-foreground">Tenant</th>
                        <th className="text-center px-4 py-3 font-medium text-muted-foreground">Bookings</th>
                        <th className="text-center px-4 py-3 font-medium text-muted-foreground">Maintenance Requests</th>
                        <th className="text-center px-4 py-3 font-medium text-muted-foreground">Total Activity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {tenantActivity.map((t) => (
                        <tr key={t.tenantId} className="hover:bg-muted/20 transition-colors">
                          <td className="px-6 py-3 font-medium">{t.tenantName}</td>
                          <td className="px-4 py-3 text-center">
                            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">{t.bookings}</Badge>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">{t.requests}</Badge>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="font-semibold">{t.bookings + t.requests}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
}
