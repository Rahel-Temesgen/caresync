import { ParentDashboard } from "../components/parent-dashboard";
import { PortalGate } from "../components/portal-auth";
export default function Home() { return <PortalGate role="PARENT"><ParentDashboard/></PortalGate>; }
