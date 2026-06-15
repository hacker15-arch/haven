import { useAuth } from "@/hooks/use-auth";
import { Layout } from "@/components/layout";
import {
  useGetDashboardStats,
  useGetDashboardActivity,
  useGetDashboardAmenityUsage,
  getGetDashboardStatsQueryKey,
  getGetDashboardActivityQueryKey,
  getGetDashboardAmenityUsageQueryKey,
} from "@workspace/api-client-react";
import { Wrench, Calendar, Building, CheckCircle, Clock, AlertCircle, Home, LogIn, CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    pending: { label: "Pending", className: "bg-amber-100 text-amber-800 border-amber-200" },
    in_progress: { label: "In Progress", className: "bg-blue-100 text-blue-800 border-blue-200" },
    completed: { label: "Completed", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    confirmed: { label: "Confirmed", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    cancelled: { label: "Cancelled", className: "bg-red-100 text-red-800 border-red-200" },
  };
  const s = map[status] ?? { label: status, className: "" };
  return <Badge variant="outline" className={s.className}>{s.label}</Badge>;
}

export default function DashboardPage() {
  const { user, isOwner } = useAuth();

  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({
    query: { queryKey: getGetDashboardStatsQueryKey() },
  });

  const { data: activity, isLoading: activityLoading } = useGetDashboardActivity({
    query: { queryKey: getGetDashboardActivityQueryKey() },
  });

  const { data: amenityUsage, isLoading: usageLoading } = useGetDashboardAmenityUsage({
    query: { queryKey: getGetDashboardAmenityUsageQueryKey(), enabled: isOwner },
  });

  const statCards = [
    { label: "Total Requests", value: stats?.totalRequests ?? 0, icon: Wrench, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Pending", value: stats?.pendingRequests ?? 0, icon: AlertCircle, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "In Progress", value: stats?.inProgressRequests ?? 0, icon: Clock, color: "text-blue-500", bg: "bg-blue-50" },
    { label: "Completed", value: stats?.completedRequests ?? 0, icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Total Bookings", value: stats?.totalBookings ?? 0, icon: Calendar, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "Upcoming Bookings", value: stats?.upcomingBookings ?? 0, icon: Calendar, color: "text-indigo-600", bg: "bg-indigo-50" },
    ...(isOwner
      ? [
          { label: "Active Amenities", value: stats?.activeAmenities ?? 0, icon: Building, color: "text-teal-600", bg: "bg-teal-50" },
          { label: "Properties", value: stats?.totalProperties ?? 0, icon: Home, color: "text-slate-600", bg: "bg-slate-100" },
        ]
      : []),
  ];

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 data-testid="text-dashboard-title" className="text-2xl font-bold tracking-tight">
            {isOwner ? "Property Overview" : "My Dashboard"}
          </h1>
          <p className="text-muted-foreground mt-1">
            Welcome back, <span className="font-medium text-foreground">{user?.name}</span>
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {statsLoading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
            : statCards.map((card) => (
                <Card key={card.label} data-testid={`card-stat-${card.label.toLowerCase().replace(/\s+/g, "-")}`} className="border shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className={`inline-flex items-center justify-center w-9 h-9 rounded-lg ${card.bg} mb-3`}>
                      <card.icon className={`h-5 w-5 ${card.color}`} />
                    </div>
                    <p className="text-2xl font-bold">{card.value}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{card.label}</p>
                  </CardContent>
                </Card>
              ))}
        </div>

        {/* Amenity Usage Overview (owner only) */}
        {isOwner && (
          <Card className="border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Building className="h-4 w-4" />
                Amenity Usage Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {usageLoading ? (
                <div className="p-4 space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}
                </div>
              ) : !amenityUsage?.length ? (
                <div className="py-8 text-center text-muted-foreground text-sm">No amenities configured yet.</div>
              ) : (
                <div className="divide-y divide-border">
                  {amenityUsage.map((a) => (
                    <div key={a.amenityId} className="flex items-center gap-4 px-6 py-3 hover:bg-muted/20 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{a.amenityName}</span>
                          <Badge variant="outline" className={a.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] px-1.5 py-0" : "bg-slate-100 text-slate-500 border-slate-200 text-[10px] px-1.5 py-0"}>
                            {a.isActive ? <><CheckCircle2 className="h-2.5 w-2.5 mr-0.5 inline" />Active</> : <><XCircle className="h-2.5 w-2.5 mr-0.5 inline" />Inactive</>}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 text-sm text-muted-foreground">
                        <div className="text-center">
                          <p className="font-semibold text-foreground">{a.totalBookings}</p>
                          <p className="text-[10px]">Total</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-emerald-600">{a.confirmedBookings}</p>
                          <p className="text-[10px]">Confirmed</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-red-500">{a.cancelledBookings}</p>
                          <p className="text-[10px]">Cancelled</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-teal-600 flex items-center gap-0.5">
                            <LogIn className="h-3 w-3" />{a.checkedInCount}
                          </p>
                          <p className="text-[10px]">Check-ins</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Activity feed */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {activityLoading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
              </div>
            ) : !activity?.length ? (
              <div className="py-12 text-center text-muted-foreground text-sm">
                No activity yet. Submit a maintenance request or book an amenity to get started.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {activity.map((item) => (
                  <li key={item.id} data-testid={`activity-item-${item.id}`} className="flex items-start gap-3 px-6 py-4 hover:bg-muted/30 transition-colors">
                    <div className={`mt-0.5 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${item.type === "maintenance" ? "bg-blue-50" : "bg-purple-50"}`}>
                      {item.type === "maintenance" ? <Wrench className="h-4 w-4 text-blue-500" /> : <Calendar className="h-4 w-4 text-purple-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <StatusBadge status={item.status} />
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
