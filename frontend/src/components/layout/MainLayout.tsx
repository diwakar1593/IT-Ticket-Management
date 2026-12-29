
import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";

const MainLayout = () => {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

    const toggleSidebarCollapse = () => {
        setSidebarCollapsed((previous) => !previous);
    };

    const toggleMobileSidebar = () => {
        setMobileSidebarOpen((previous) => !previous);
    };

    const closeMobileSidebar = () => {
        setMobileSidebarOpen(false);
    };

    // Close the mobile sidebar with Escape and prevent background scrolling.
    useEffect(() => {
        if (!mobileSidebarOpen) {
            return;
        }

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setMobileSidebarOpen(false);
            }
        };

        window.addEventListener("keydown", handleEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleEscape);
        };
    }, [mobileSidebarOpen]);

    return (
        <div className="flex min-h-screen bg-slate-50">

            <Sidebar
                collapsed={sidebarCollapsed}
                mobileOpen={mobileSidebarOpen}
                onClose={closeMobileSidebar}
                onToggleCollapse={toggleSidebarCollapse}
            />

            <div className="flex min-h-screen min-w-0 flex-1 flex-col">

                <Header onToggleSidebar={toggleMobileSidebar} />

                <main
                    id="main-content"
                    className="min-w-0 flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8"
                >
                    <Outlet />
                </main>

                <footer className="border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
                    <p className="text-center text-xs text-slate-500">
                        ITSM Portal © {new Date().getFullYear()}.
                        All rights reserved.
                    </p>
                </footer>
            </div>
        </div>
    );
};

export default MainLayout;
