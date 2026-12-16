import { StudentDashboard } from "../components/student-dashboard";
import { PortalGate } from "../components/portal-auth";
export default function Home() { return <PortalGate role="STUDENT"><StudentDashboard/></PortalGate>; }
