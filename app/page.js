import Dashboard from "./Dashboard";
import Campus from "./Campus";
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <Dashboard initial={Date.now()}>
      <Campus />
    </Dashboard>
  );
}
