import { Layers } from "lucide-react";
import { Link } from "react-router-dom";
export function Logo() {
  return (
    <Link to="/" className="logo">
      <Layers strokeWidth={2.6} size={30} />
      PrepAI
    </Link>
  );
}
