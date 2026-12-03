import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import PublicLayout from "./layouts/PublicLayout";
import Assistant from "./pages/Assistant";
import Auth from "./pages/Auth";
import Costs from "./pages/Costs";
import Dashboard from "./pages/Dashboard";
import DeviceDetail from "./pages/DeviceDetail";
import Devices from "./pages/Devices";
import Diagnose from "./pages/Diagnose";
import DiagnosisReport from "./pages/DiagnosisReport";
import Landing from "./pages/Landing";
import Profile from "./pages/Profile";
import Quotations from "./pages/Quotations";
import Records from "./pages/Records";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/signup" element={<Auth mode="signup" />} />
        <Route path="/forgot-password" element={<Auth mode="forgot" />} />
        <Route path="/reset-password" element={<Auth mode="reset" />} />
      </Route>

      <Route path="/app" element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="diagnose" element={<Diagnose />} />
        <Route path="diagnoses/:id" element={<DiagnosisReport />} />
        <Route path="devices" element={<Devices />} />
        <Route path="devices/:id" element={<DeviceDetail />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="costs" element={<Costs />} />
        <Route path="quotations" element={<Quotations />} />
        <Route path="records" element={<Records />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
