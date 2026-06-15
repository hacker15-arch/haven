import { useState } from "react";
import { useParams, Link } from "wouter";
import { Layout } from "@/components/layout";
import {
  useGetAmenity,
  useGetAmenityAvailability,
  useCreateBooking,
  getGetAmenityQueryKey,
  getGetAmenityAvailabilityQueryKey,
  getListBookingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format, addHours, parseISO, isWithinInterval, startOfDay } from "date-fns";
import { ArrowLeft, Building, Clock, CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

function generateHourlySlots(openTime: string, closeTime: string, date: string) {
  const slots = [];
  const [openH] = openTime.split(":").map(Number);
  const [closeH] = closeTime.split(":").map(Number);
  const base = startOfDay(new Date(date));
  for (let h = openH; h < closeH; h++) {
    const start = addHours(base, h);
    const end = addHours(base, h + 1);
    slots.push({ start, end, label: `${String(h).padStart(2, "0")}:00 – ${String(h + 1).padStart(2, "0")}:00` });
  }
  return slots;
}

export default function AmenityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const amenityId = parseInt(id, 10);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const today = format(new Date(), "yyyy-MM-dd");
  const [selectedDate, setSelectedDate] = useState(today);

  const { data: amenity, isLoading: amenityLoading } = useGetAmenity(amenityId, {
    query: { enabled: !!amenityId, queryKey: getGetAmenityQueryKey(amenityId) },
  });

  const { data: bookedSlots } = useGetAmenityAvailability(
    { amenityId, date: selectedDate },
    { query: { queryKey: getGetAmenityAvailabilityQueryKey({ amenityId, date: selectedDate }) } }
  );

  const createBooking = useCreateBooking({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAmenityAvailabilityQueryKey({ amenityId, date: selectedDate }) });
        queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey({}) });
        toast({ title: "Booking confirmed", description: "Your slot has been reserved." });
      },
      onError: (err: unknown) => {
        const msg = (err as { data?: { error?: string } })?.data?.error;
        toast({ title: "Booking failed", description: msg ?? "This slot may already be taken.", variant: "destructive" });
      },
    },
  });

  const isSlotBooked = (start: Date, end: Date) => {
    if (!bookedSlots?.length) return false;
    return bookedSlots.some((b) => {
      const bStart = parseISO(b.startTime as unknown as string);
      const bEnd = parseISO(b.endTime as unknown as string);
      return (
        isWithinInterval(start, { start: bStart, end: bEnd }) ||
        isWithinInterval(end, { start: bStart, end: bEnd }) ||
        (start <= bStart && end >= bEnd)
      );
    });
  };

  const handleBook = (start: Date, end: Date) => {
    createBooking.mutate({
      data: {
        amenityId,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      },
    });
  };

  const slots = amenity ? generateHourlySlots(amenity.openTime, amenity.closeTime, selectedDate) : [];

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/amenities">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          {amenityLoading ? (
            <Skeleton className="h-8 w-48" />
          ) : (
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{amenity?.name}</h1>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                <span>{amenity?.openTime} – {amenity?.closeTime}</span>
              </div>
            </div>
          )}
        </div>

        {amenity?.description && (
          <p className="text-muted-foreground text-sm">{amenity.description}</p>
        )}

        <Card className="border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <CalendarCheck className="h-4 w-4" />
                Book a slot
              </CardTitle>
              <input
                data-testid="input-date"
                type="date"
                value={selectedDate}
                min={today}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-sm border border-input rounded-md px-3 py-1.5 bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </CardHeader>
          <CardContent>
            {!slots.length ? (
              <div className="py-8 text-center text-muted-foreground text-sm">
                <Building className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                No slots available for this date.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {slots.map(({ start, end, label }) => {
                  const booked = isSlotBooked(start, end);
                  return (
                    <Button
                      key={label}
                      data-testid={`slot-${label}`}
                      variant={booked ? "outline" : "outline"}
                      size="sm"
                      disabled={booked || createBooking.isPending}
                      onClick={() => !booked && handleBook(start, end)}
                      className={
                        booked
                          ? "opacity-50 cursor-not-allowed line-through text-muted-foreground"
                          : "hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
                      }
                    >
                      {label}
                      {booked && <Badge variant="secondary" className="ml-1 text-[10px] px-1 py-0">Taken</Badge>}
                    </Button>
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
