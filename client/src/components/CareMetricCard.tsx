import { Card } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface CareMetricCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

export default function CareMetricCard({ icon: Icon, label, value }: CareMetricCardProps) {
  return (
    <Card className="p-4 h-full" data-testid={`card-care-${label.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="flex flex-col gap-3 h-full">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-primary/10">
            <Icon className="h-4 w-4 text-primary" />
          </div>
          <span className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </span>
        </div>
        <p className="text-sm text-foreground leading-relaxed flex-1">{value}</p>
      </div>
    </Card>
  );
}
