import { Badge } from "@/components/ui/badge";
import { Leaf } from "lucide-react";

interface DifficultyBadgeProps {
  level: "easy" | "moderate" | "challenging";
}

export default function DifficultyBadge({ level }: DifficultyBadgeProps) {
  const config = {
    easy: {
      label: "Easy",
      variant: "default" as const,
      leafCount: 1,
    },
    moderate: {
      label: "Moderate",
      variant: "secondary" as const,
      leafCount: 2,
    },
    challenging: {
      label: "Challenging",
      variant: "outline" as const,
      leafCount: 3,
    },
  };

  const { label, variant, leafCount } = config[level];

  return (
    <Badge variant={variant} className="gap-1.5" data-testid={`badge-difficulty-${level}`}>
      <div className="flex gap-0.5">
        {Array.from({ length: leafCount }).map((_, i) => (
          <Leaf key={i} className="h-3 w-3" />
        ))}
      </div>
      <span>{label}</span>
    </Badge>
  );
}
