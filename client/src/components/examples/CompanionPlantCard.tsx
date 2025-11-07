import CompanionPlantCard from "../CompanionPlantCard";
import monsteraImg from "@assets/generated_images/Monstera_plant_example_photo_52b890ed.png";
import snakeImg from "@assets/generated_images/Snake_plant_example_photo_e8550a5e.png";
import pothosImg from "@assets/generated_images/Pothos_plant_example_photo_ab6c7758.png";

export default function CompanionPlantCardExample() {
  return (
    <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-4">
      <CompanionPlantCard name="Monstera" imageUrl={monsteraImg} relationship="companion" />
      <CompanionPlantCard name="Snake Plant" imageUrl={snakeImg} relationship="companion" />
      <CompanionPlantCard name="Pothos" imageUrl={pothosImg} relationship="avoid" />
    </div>
  );
}
