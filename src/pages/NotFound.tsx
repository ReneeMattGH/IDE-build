import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Home, FileQuestion } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    void location.pathname;
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
      <Card className="w-full max-w-lg border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-bg))/0.92] backdrop-blur-sm">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <FileQuestion className="h-4 w-4" />
            <span className="text-[11px] uppercase tracking-[0.18em] font-semibold">Route Not Found</span>
          </div>
          <CardTitle className="text-xl">404</CardTitle>
          <CardDescription className="text-sm">
            No match for <span className="font-mono text-foreground/90">{location.pathname}</span>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go back
          </Button>
          <Button asChild size="sm">
            <Link to="/">
              <Home className="h-4 w-4 mr-2" />
              Home
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotFound;
