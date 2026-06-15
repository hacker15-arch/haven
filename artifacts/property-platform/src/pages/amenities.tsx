import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import {
  useListAmenities,
  useUpdateAmenity,
  getListAmenitiesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Building, Clock, ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function AmenitiesPage() {
  const { isOwner } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: amenities, isLoading } = useListAmenities({}, {
    query: { queryKey: getListAmenitiesQueryKey({}) },
  });

  const updateMutation = useUpdateAmenity({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAmenitiesQueryKey({}) });
        toast({ title: "Amenity updated" });
      },
      onError: () => toast({ title: "Update failed", variant: "destructive" }),
    },
  });

  const visibleAmenities = isOwner ? amenities : amenities?.filter((a) => a.isActive);

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Amenities</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isOwner ? "Manage shared amenities and availability" : "Browse and book shared amenities"}
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
          </div>
        ) : !visibleAmenities?.length ? (
          <div className="py-16 text-center">
            <Building className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground">No amenities available yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleAmenities.map((amenity) => (
              <Card
                key={amenity.id}
                data-testid={`card-amenity-${amenity.id}`}
                className={`border shadow-sm transition-all group ${amenity.isActive ? "hover:shadow-md hover:border-primary/30" : "opacity-60"}`}
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Building className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={amenity.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-500 border-slate-200"}
                      >
                        {amenity.isActive ? (
                          <><CheckCircle2 className="h-3 w-3 mr-1" />Available</>
                        ) : (
                          <><XCircle className="h-3 w-3 mr-1" />Unavailable</>
                        )}
                      </Badge>
                    </div>
                  </div>

                  <h3 className="font-semibold text-sm mb-1">{amenity.name}</h3>
                  {amenity.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{amenity.description}</p>
                  )}
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{amenity.openTime} – {amenity.closeTime}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {amenity.isActive && (
                      <Link href={`/amenities/${amenity.id}`} className="flex-1">
                        <Button size="sm" variant="outline" className="w-full group-hover:border-primary/40">
                          Book a slot
                          <ArrowRight className="h-3.5 w-3.5 ml-1" />
                        </Button>
                      </Link>
                    )}
                    {isOwner && (
                      <Button
                        data-testid={`button-toggle-${amenity.id}`}
                        size="sm"
                        variant="ghost"
                        onClick={() => updateMutation.mutate({ id: amenity.id, data: { isActive: !amenity.isActive } })}
                        disabled={updateMutation.isPending}
                        className={amenity.isActive ? "text-slate-500 hover:text-red-600" : "text-emerald-600 hover:text-emerald-700"}
                      >
                        {amenity.isActive ? "Disable" : "Enable"}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
