import { AdminDashboard } from "../components/admin-dashboard";
import { PortalGate } from "../components/portal-auth";
export default function Home() { return <PortalGate role="ADMIN"><AdminDashboard/></PortalGate>; }
