import { Box, Grid2X2, Layers, LayoutDashboard } from "lucide-react";

export const navigation = [
  { page: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { page: "feature-1", label: "Feature 1", icon: Layers },
  { page: "feature-2", label: "Feature 2", icon: Grid2X2 },
  { page: "feature-3", label: "Feature 3", icon: Box },
] as const;
