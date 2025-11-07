import { Card } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface CareMetricCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

export default function CareMetricCard({ icon: Icon, label, value }: CareMetricCardProps) {
  return (
    <Card className="p-4" data-testid={`card-care-${label.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </span>
        </div>
        <p className="text-base font-medium">{value}</p>
      </div>
    </Card>
  );
}
