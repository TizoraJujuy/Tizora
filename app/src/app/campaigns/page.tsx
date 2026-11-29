import { RoleGate } from "@/features/auth/components/RoleGate";
import { CampaignManagement } from "@/features/campaigns/CampaignManagement";

export default function CampaignManagementPage() {
  return (
    <RoleGate roles={["ADMIN", "SCHOOL"]}>
      <CampaignManagement />
    </RoleGate>
  );
}
