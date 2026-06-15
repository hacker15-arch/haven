import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import {
  useListPaymentPlans,
  useCreateCheckoutSession,
  useCreatePortalSession,
  useGetPaymentStatus,
  useGetPaymentHistory,
  getGetPaymentStatusQueryKey,
  getGetPaymentHistoryQueryKey,
  getListPaymentPlansQueryKey,
} from "@workspace/api-client-react";
import { CreditCard, CheckCircle2, AlertCircle, ExternalLink, Clock, Receipt } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useSearch } from "wouter";

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  past_due: { label: "Past Due", className: "bg-red-100 text-red-800 border-red-200" },
  cancelled: { label: "Cancelled", className: "bg-slate-100 text-slate-600 border-slate-200" },
  trialing: { label: "Trial", className: "bg-blue-100 text-blue-800 border-blue-200" },
  succeeded: { label: "Paid", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  failed: { label: "Failed", className: "bg-red-100 text-red-800 border-red-200" },
  requires_payment_method: { label: "Needs Action", className: "bg-amber-100 text-amber-800 border-amber-200" },
};

function fmt(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);
}

export default function PaymentsPage() {
  const { isOwner } = useAuth();
  const { toast } = useToast();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const isSuccess = params.get("success") === "true";
  const isCancelled = params.get("cancelled") === "true";

  const { data: plans, isLoading: plansLoading } = useListPaymentPlans({
    query: { queryKey: getListPaymentPlansQueryKey() },
  });

  const { data: status, isLoading: statusLoading } = useGetPaymentStatus({
    query: { queryKey: getGetPaymentStatusQueryKey(), enabled: !isOwner },
  });

  const { data: history, isLoading: historyLoading } = useGetPaymentHistory({
    query: { queryKey: getGetPaymentHistoryQueryKey() },
  });

  const checkoutMutation = useCreateCheckoutSession({
    mutation: {
      onSuccess: (data) => {
        if (data.url) window.location.href = data.url;
      },
      onError: () => toast({ title: "Could not start checkout", variant: "destructive" }),
    },
  });

  const portalMutation = useCreatePortalSession({
    mutation: {
      onSuccess: (data) => {
        if (data.url) window.location.href = data.url;
      },
      onError: () => toast({ title: "Could not open billing portal", variant: "destructive" }),
    },
  });

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-primary" />
            {isOwner ? "Rent Payments" : "Pay Rent"}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isOwner ? "Overview of tenant rental payments" : "Manage your rent subscription and payment history"}
          </p>
        </div>

        {/* Success / cancelled banners */}
        {isSuccess && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800">
            <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm font-medium">Payment successful! Your rent subscription is now active.</p>
          </div>
        )}
        {isCancelled && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm font-medium">Payment was cancelled. You can try again anytime.</p>
          </div>
        )}

        {/* Tenant: subscription status */}
        {!isOwner && (
          <Card className="border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Subscription Status</CardTitle>
            </CardHeader>
            <CardContent>
              {statusLoading ? (
                <Skeleton className="h-20 rounded-lg" />
              ) : status?.hasActiveSubscription ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{status.planName ?? "Rent Plan"}</p>
                      <p className="text-xs text-muted-foreground">
                        {status.amount && status.currency ? `${fmt(status.amount, status.currency)} / ${(status as any).interval ?? "month"}` : ""}
                        {status.currentPeriodEnd ? ` · renews ${format(new Date(status.currentPeriodEnd), "MMM d, yyyy")}` : ""}
                      </p>
                    </div>
                    <Badge variant="outline" className={`ml-auto ${STATUS_MAP[status.status ?? ""]?.className ?? ""}`}>
                      {STATUS_MAP[status.status ?? ""]?.label ?? status.status}
                    </Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => portalMutation.mutate({})}
                    disabled={portalMutation.isPending}
                  >
                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                    Manage Subscription
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 border border-amber-100">
                  <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">No active rent subscription</p>
                    <p className="text-xs text-amber-600 mt-0.5">Choose a plan below to pay your rent.</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Tenant: rent plans */}
        {!isOwner && !status?.hasActiveSubscription && (
          <Card className="border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Available Rent Plans</CardTitle>
            </CardHeader>
            <CardContent>
              {plansLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
                </div>
              ) : !plans?.length ? (
                <div className="py-8 text-center">
                  <CreditCard className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                  <p className="text-sm text-muted-foreground">No payment plans available yet.</p>
                  <p className="text-xs text-muted-foreground mt-1">Contact your property manager to set up rent plans.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {plans.map((plan) => (
                    <div key={plan.id} className="flex items-center justify-between p-4 rounded-lg border hover:border-primary/40 hover:bg-primary/5 transition-all">
                      <div>
                        <p className="font-medium text-sm">{plan.name}</p>
                        {plan.description && <p className="text-xs text-muted-foreground mt-0.5">{plan.description}</p>}
                        <p className="text-xs text-muted-foreground mt-1">
                          {fmt(plan.amount, plan.currency)} / {plan.interval}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => checkoutMutation.mutate({ data: { priceId: plan.priceId } })}
                        disabled={checkoutMutation.isPending}
                      >
                        Pay Rent
                        <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Payment history */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Receipt className="h-4 w-4" />
              Payment History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {historyLoading ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}
              </div>
            ) : !history?.payments.length ? (
              <div className="py-10 text-center">
                <Clock className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">No payment records yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {history.payments.map((payment) => {
                  const s = STATUS_MAP[payment.status] ?? { label: payment.status, className: "" };
                  return (
                    <div key={payment.id} className="flex items-center justify-between px-6 py-3 hover:bg-muted/20 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <CreditCard className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{fmt(payment.amount, payment.currency)}</p>
                          {isOwner && payment.tenantName && (
                            <p className="text-xs text-muted-foreground">{payment.tenantName}</p>
                          )}
                          <p className="text-xs text-muted-foreground">{format(new Date(payment.createdAt), "MMM d, yyyy")}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className={s.className}>{s.label}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
