interface CompanionPlantCardProps {
  name: string;
  imageUrl: string;
  relationship: "companion" | "avoid";
}

export default function CompanionPlantCard({ name, imageUrl, relationship }: CompanionPlantCardProps) {
  return (
    <div
      className="flex-shrink-0 w-32 snap-start"
      data-testid={`card-companion-${relationship}-${name.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="rounded-xl overflow-hidden bg-card border border-card-border">
        <div className="aspect-square relative">
          <img
            src={imageUrl}
            alt={name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-3">
          <p className="text-sm font-medium text-center line-clamp-2">{name}</p>
        </div>
      </div>
    </div>
  );
}
