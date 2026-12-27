
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, LogOut } from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/tickets": "My Tickets",
  "/tickets/create": "Create Ticket",
  "/support": "Support Queue",
  "/users": "User Management",
  "/departments": "Department Management",
  "/reports": "Reports & Analytics",
};

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const pageTitle = pageTitles[location.pathname] ?? "ITSM Portal";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8">
      <div>
        <h2 className="text-xl font-bold text-slate-800">
          {pageTitle}
        </h2>
        <p className="text-sm text-slate-500">
          IT Service Management Portal
        </p>
      </div>

      <div className="flex items-center gap-5">
        <button
          type="button"
          className="text-slate-500 hover:text-blue-600"
          aria-label="Notifications"
          title="Notifications (coming soon)"
        >
          <Bell size={21} />
        </button>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-800">
              {user?.fullName}
            </p>
            <p className="text-xs text-slate-500">
              {user?.role}
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
            {user?.fullName?.charAt(0).toUpperCase() ?? "U"}
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
        >
          <LogOut size={17} />
          Logout
        </button>
      </div>
    </header>
  );
};

export default Header;
