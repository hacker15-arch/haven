import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import DashboardPage from "@/pages/dashboard";
import MaintenancePage from "@/pages/maintenance";
import MaintenanceNewPage from "@/pages/maintenance-new";
import AmenitiesPage from "@/pages/amenities";
import AmenityDetailPage from "@/pages/amenity-detail";
import BookingsPage from "@/pages/bookings";
import UsersPage from "@/pages/users";
import AnalyticsPage from "@/pages/analytics";
import PaymentsPage from "@/pages/payments";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/maintenance/new" component={MaintenanceNewPage} />
      <Route path="/maintenance" component={MaintenancePage} />
      <Route path="/amenities/:id" component={AmenityDetailPage} />
      <Route path="/amenities" component={AmenitiesPage} />
      <Route path="/bookings" component={BookingsPage} />
      <Route path="/users" component={UsersPage} />
      <Route path="/analytics" component={AnalyticsPage} />
      <Route path="/payments" component={PaymentsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
