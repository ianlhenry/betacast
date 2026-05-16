import { Navigate, Route, Routes } from "react-router-dom";
import { LocationPage } from "./pages/LocationPage";
import { PlanPage } from "./pages/PlanPage";
import "./App.css";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LocationPage />} />
      <Route path="/plan/:lat/:lon" element={<PlanPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
