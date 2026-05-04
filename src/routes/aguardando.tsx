import { createFileRoute } from "@tanstack/react-router";
import { WaitingApproval } from "@/components/auth/WaitingApproval";

export const Route = createFileRoute("/aguardando")({
  component: () => <WaitingApproval />,
});
