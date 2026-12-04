import { FaBell } from "react-icons/fa";

// Prix en clochettes : le nombre suivi d'une petite clochette
export default function Price({ value }: { value: number | string }) {
  return (
    <span className="inline-flex items-center gap-1">
      {Number(value)}
      <FaBell aria-label="clochettes" className="text-[#F28C28] text-[0.8em]" />
    </span>
  );
}
