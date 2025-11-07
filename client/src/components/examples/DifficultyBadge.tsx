import DifficultyBadge from "../DifficultyBadge";

export default function DifficultyBadgeExample() {
  return (
    <div className="flex gap-3 flex-wrap">
      <DifficultyBadge level="easy" />
      <DifficultyBadge level="moderate" />
      <DifficultyBadge level="challenging" />
    </div>
  );
}
