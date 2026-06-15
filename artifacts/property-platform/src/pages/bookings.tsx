import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import {
  useListBookings,
  useUpdateBooking,
  getListBookingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar, XCircle, LogIn, LogOut } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-amber-100 text-amber-800 border-amber-200" },
  confirmed: { label: "Confirmed", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  cancelled: { label: "Cancelled", className: "bg-red-100 text-red-800 border-red-200" },
};

export default function BookingsPage() {
  const { isOwner } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bookings, isLoading } = useListBookings({}, {
    query: { queryKey: getListBookingsQueryKey({}) },
  });

  const updateMutation = useUpdateBooking({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey({}) });
      },
      onError: () => toast({ title: "Action failed", variant: "destructive" }),
    },
  });

  const handleCancel = (id: number) => {
    updateMutation.mutate({ id, data: { status: "cancelled" } });
    toast({ title: "Booking cancelled" });
  };

  const handleCheckIn = (id: number) => {
    updateMutation.mutate({ id, data: { checkedInAt: new Date().toISOString() } });
    toast({ title: "Checked in successfully" });
  };

  const handleCheckOut = (id: number) => {
    updateMutation.mutate({ id, data: { checkedOutAt: new Date().toISOString() } });
    toast({ title: "Checked out successfully" });
  };

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isOwner ? "All Bookings" : "My Bookings"}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isOwner ? "Overview of all amenity reservations" : "Your amenity reservations"}
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        ) : !bookings?.length ? (
          <Card className="border shadow-sm">
            <CardContent className="py-16 text-center">
              <Calendar className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">No bookings yet.</p>
              {!isOwner && <p className="text-sm text-muted-foreground mt-1">Browse amenities to make a reservation.</p>}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {bookings.map((booking) => {
              const status = STATUS_MAP[booking.status] ?? { label: booking.status, className: "" };
              const start = new Date(booking.startTime as unknown as string);
              const end = new Date(booking.endTime as unknown as string);
              const now = new Date();
              const canCancel = booking.status !== "cancelled" && start > now && !booking.checkedInAt;
              const canCheckIn = booking.status === "confirmed" && !booking.checkedInAt && !booking.checkedOutAt;
              const canCheckOut = booking.status === "confirmed" && !!booking.checkedInAt && !booking.checkedOutAt;

              return (
                <Card key={booking.id} data-testid={`card-booking-${booking.id}`} className="border shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-semibold text-sm">{booking.amenityName}</h3>
                          <Badge variant="outline" className={status.className}>{status.label}</Badge>
                          {booking.checkedInAt && !booking.checkedOutAt && (
                            <Badge variant="outline" className="bg-teal-100 text-teal-800 border-teal-200">Checked In</Badge>
                          )}
                          {booking.checkedOutAt && (
                            <Badge variant="outline" className="bg-slate-100 text-slate-700 border-slate-200">Completed</Badge>
                          )}
                        </div>

                        <p className="text-sm text-muted-foreground">{format(start, "EEEE, MMM d, yyyy")}</p>
                        <div className="flex items-center gap-4 mt-0.5">
                          <div className="text-sm">
                            <span className="text-muted-foreground text-xs">Check-in </span>
                            <span className="font-medium">{format(start, "h:mm a")}</span>
                          </div>
                          <span className="text-muted-foreground">→</span>
                          <div className="text-sm">
                            <span className="text-muted-foreground text-xs">Check-out </span>
                            <span className="font-medium">{format(end, "h:mm a")}</span>
                          </div>
                        </div>

                        {(booking.checkedInAt || booking.checkedOutAt) && (
                          <div className="flex gap-4 mt-1.5 text-xs text-muted-foreground">
                            {booking.checkedInAt && (
                              <span>
                                <LogIn className="inline h-3 w-3 mr-0.5" />
                                Arrived {format(new Date(booking.checkedInAt as unknown as string), "h:mm a")}
                              </span>
                            )}
                            {booking.checkedOutAt && (
                              <span>
                                <LogOut className="inline h-3 w-3 mr-0.5" />
                                Left {format(new Date(booking.checkedOutAt as unknown as string), "h:mm a")}
                              </span>
                            )}
                          </div>
                        )}

                        {isOwner && booking.userName && (
                          <p className="text-xs text-muted-foreground mt-1">Booked by {booking.userName}</p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2 flex-shrink-0">
                        {canCheckIn && (
                          <Button
                            data-testid={`button-checkin-${booking.id}`}
                            size="sm"
                            variant="outline"
                            onClick={() => handleCheckIn(booking.id)}
                            disabled={updateMutation.isPending}
                            className="text-teal-700 border-teal-300 hover:bg-teal-50"
                          >
                            <LogIn className="h-3.5 w-3.5 mr-1" />
                            Check In
                          </Button>
                        )}
                        {canCheckOut && (
                          <Button
                            data-testid={`button-checkout-${booking.id}`}
                            size="sm"
                            variant="outline"
                            onClick={() => handleCheckOut(booking.id)}
                            disabled={updateMutation.isPending}
                            className="text-indigo-700 border-indigo-300 hover:bg-indigo-50"
                          >
                            <LogOut className="h-3.5 w-3.5 mr-1" />
                            Check Out
                          </Button>
                        )}
                        {canCancel && (
                          <Button
                            data-testid={`button-cancel-${booking.id}`}
                            variant="outline"
                            size="sm"
                            onClick={() => handleCancel(booking.id)}
                            disabled={updateMutation.isPending}
                            className="text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5"
                          >
                            <XCircle className="h-3.5 w-3.5 mr-1" />
                            Cancel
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
