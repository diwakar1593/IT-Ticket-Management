
import { useLocation } from "react-router-dom";

const titles: Record<string, string> = {
  "/tickets": "My Tickets",
  "/tickets/create": "Create Ticket",
  "/support": "Support Queue",
  "/users": "User Management",
  "/departments": "Department Management",
  "/reports": "Reports & Analytics",
};

const PlaceholderPage = () => {
  const location = useLocation();
  const title = titles[location.pathname] ?? "Module";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-800">
        {title}
      </h1>

      <p className="mt-3 text-slate-500">
        This module will be implemented in the upcoming development steps.
      </p>
    </div>
  );
};

export default PlaceholderPage;
