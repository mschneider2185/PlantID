import CareMetricCard from "../CareMetricCard";
import { Droplets, Sun, Thermometer } from "lucide-react";

export default function CareMetricCardExample() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-2xl">
      <CareMetricCard icon={Droplets} label="Watering" value="Once a week" />
      <CareMetricCard icon={Sun} label="Sunlight" value="Bright indirect" />
      <CareMetricCard icon={Thermometer} label="Temperature" value="65-80°F" />
    </div>
  );
}
