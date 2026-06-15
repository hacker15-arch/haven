import { useState } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import {
  useListMaintenanceRequests,
  useUpdateMaintenanceRequest,
  getListMaintenanceRequestsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Wrench, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

type StatusFilter = "all" | "pending" | "in_progress" | "completed";

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-amber-100 text-amber-800 border-amber-200" },
  in_progress: { label: "In Progress", className: "bg-blue-100 text-blue-800 border-blue-200" },
  completed: { label: "Completed", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
};

const PRIORITY_MAP: Record<string, { label: string; className: string }> = {
  low: { label: "Low", className: "bg-slate-100 text-slate-600 border-slate-200" },
  medium: { label: "Medium", className: "bg-orange-100 text-orange-700 border-orange-200" },
  high: { label: "High", className: "bg-red-100 text-red-700 border-red-200" },
};

export default function MaintenancePage() {
  const { isOwner } = useAuth();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const params = statusFilter !== "all" ? { status: statusFilter } : {};
  const { data: requests, isLoading } = useListMaintenanceRequests(params, {
    query: { queryKey: getListMaintenanceRequestsQueryKey(params) },
  });

  const updateMutation = useUpdateMaintenanceRequest({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMaintenanceRequestsQueryKey({}) });
        queryClient.invalidateQueries({ queryKey: getListMaintenanceRequestsQueryKey({ status: "pending" }) });
        queryClient.invalidateQueries({ queryKey: getListMaintenanceRequestsQueryKey({ status: "in_progress" }) });
        queryClient.invalidateQueries({ queryKey: getListMaintenanceRequestsQueryKey({ status: "completed" }) });
        toast({ title: "Status updated" });
      },
      onError: () => toast({ title: "Update failed", variant: "destructive" }),
    },
  });

  const nextStatus = (current: string) => {
    if (current === "pending") return "in_progress";
    if (current === "in_progress") return "completed";
    return null;
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Maintenance Requests</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {isOwner ? "All property maintenance requests" : "Your submitted requests"}
            </p>
          </div>
          {!isOwner && (
            <Link href="/maintenance/new">
              <Button data-testid="button-new-request">
                <Plus className="h-4 w-4 mr-2" />
                New Request
              </Button>
            </Link>
          )}
        </div>

        {/* Filter */}
        <div className="flex items-center gap-3">
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger data-testid="select-status-filter" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-muted-foreground">
            {requests?.length ?? 0} request{requests?.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        ) : !requests?.length ? (
          <Card className="border shadow-sm">
            <CardContent className="py-16 text-center">
              <Wrench className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
              <p className="font-medium text-muted-foreground">No maintenance requests</p>
              {!isOwner && (
                <Link href="/maintenance/new">
                  <Button variant="outline" className="mt-4">Submit your first request</Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {requests.map((req) => {
              const status = STATUS_MAP[req.status] ?? { label: req.status, className: "" };
              const priority = PRIORITY_MAP[req.priority] ?? { label: req.priority, className: "" };
              const next = nextStatus(req.status);
              return (
                <Card
                  key={req.id}
                  data-testid={`card-request-${req.id}`}
                  className="border shadow-sm hover:shadow-md transition-shadow"
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-semibold text-sm">{req.issue}</h3>
                          <Badge variant="outline" className={priority.className}>{priority.label}</Badge>
                        </div>
                        {req.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{req.description}</p>
                        )}
                        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                          {isOwner && req.userName && <span className="font-medium text-foreground/80">{req.userName}</span>}
                          <span>{formatDistanceToNow(new Date(req.createdAt), { addSuffix: true })}</span>
                          {req.resolvedAt && (
                            <span>Resolved {formatDistanceToNow(new Date(req.resolvedAt), { addSuffix: true })}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge variant="outline" className={status.className}>{status.label}</Badge>
                        {isOwner && next && (
                          <Button
                            data-testid={`button-advance-${req.id}`}
                            size="sm"
                            variant="outline"
                            onClick={() => updateMutation.mutate({ id: req.id, data: { status: next as "in_progress" | "completed" } })}
                            disabled={updateMutation.isPending}
                          >
                            <ChevronDown className="h-3 w-3 mr-1" />
                            {next === "in_progress" ? "Start" : "Complete"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
