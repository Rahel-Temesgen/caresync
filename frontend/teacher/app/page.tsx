import { TeacherDashboard } from "../components/teacher-dashboard";
import { PortalGate } from "../components/portal-auth";
export default function Home() { return <PortalGate role="TEACHER"><TeacherDashboard/></PortalGate>; }
