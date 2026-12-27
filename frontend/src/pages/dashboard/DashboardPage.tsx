
import {
  Ticket,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

const DashboardPage = () => {
  const statistics = [
    {
      title: "Total Tickets",
      value: "—",
      description: "Ticket count will come from API",
      icon: Ticket,
    },
    {
      title: "Open Tickets",
      value: "—",
      description: "Awaiting resolution",
      icon: AlertCircle,
    },
    {
      title: "In Progress",
      value: "—",
      description: "Currently being handled",
      icon: Clock,
    },
    {
      title: "Resolved Tickets",
      value: "—",
      description: "Successfully resolved",
      icon: CheckCircle,
    },
  ];

  return (
    <div className="space-y-8">

      {/* Welcome section */}
      <section>
        <h1 className="text-2xl font-bold text-slate-800">
          Welcome to your dashboard
        </h1>

        <p className="mt-2 text-slate-500">
          Monitor and manage your IT support activities.
        </p>
      </section>

      {/* Statistics cards */}
      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {item.title}
                </p>

                <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                  <Icon size={22} />
                </div>
              </div>

              <h2 className="mt-5 text-3xl font-bold text-slate-800">
                {item.value}
              </h2>

              <p className="mt-2 text-xs text-slate-500">
                {item.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Recent activity placeholder */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-800">
          Recent Ticket Activity
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Recent ticket records will appear here once we integrate
          the ticket APIs.
        </p>
      </section>

    </div>
  );
};

export default DashboardPage;
