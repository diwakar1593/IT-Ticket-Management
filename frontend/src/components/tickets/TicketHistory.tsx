
import { useCallback, useEffect, useState } from "react";
import {
  History,
  Loader2,
  RefreshCw,
  ArrowRight,
  Clock,
} from "lucide-react";

import ticketActivityService from "../../services/ticketActivityService";
import type { TicketHistory as TicketHistoryItem } from "../../types/ticket-activity.types";

interface TicketHistoryProps {
  ticketId: string;
}

const TicketHistory = ({ ticketId }: TicketHistoryProps) => {
  const [history, setHistory] = useState<TicketHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const firstPage = await ticketActivityService.getHistory(
        ticketId,
        0,
        100
      );

      const allItems = [...(firstPage.content ?? [])];

      if (firstPage.totalPages > 1) {
        const remainingPages = await Promise.all(
          Array.from(
            { length: firstPage.totalPages - 1 },
            (_, index) => ticketActivityService.getHistory(
              ticketId,
              index + 1,
              100
            )
          )
        );

        remainingPages.forEach((page) => {
          allItems.push(...(page.content ?? []));
        });
      }

      setHistory(allItems);
    } catch (err) {
      console.error("Failed to load ticket history:", err);
      setError("Unable to load ticket activity history.");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatFieldName = (fieldName: string) =>
    fieldName
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

      {/* Heading */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800">
            <History size={20} className="text-blue-600" />
            Activity History
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Track changes made to this ticket.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadHistory()}
          disabled={loading}
          title="Refresh history"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-10 text-slate-500">
          <Loader2 size={20} className="animate-spin" />
          Loading activity history...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}

          <button
            type="button"
            onClick={() => void loadHistory()}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && history.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center">
          <History
            size={30}
            className="mx-auto mb-2 text-slate-500"
          />

          <p className="font-medium text-slate-600">
            No activity recorded yet
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Ticket changes will appear here.
          </p>
        </div>
      )}

      {/* Timeline */}
      {!loading && !error && history.length > 0 && (
        <div className="relative space-y-6">
          {history.map((item) => (
            <div key={item.id} className="relative flex gap-4">

              {/* Timeline icon */}
              <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <Clock size={17} />
              </div>

              {/* History content */}
              <div className="min-w-0 flex-1 border-b border-slate-100 pb-5">

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-800">
                    {formatFieldName(item.fieldName)} updated
                  </p>

                  <span className="text-xs text-slate-500">
                    {formatDate(item.changedAt)}
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-500">
                  Changed by{" "}
                  <span className="font-medium text-slate-700">
                    {item.changedByName}
                  </span>
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">

                  <span className="rounded-md bg-slate-100 px-3 py-1.5 text-slate-600">
                    {item.oldValue ?? "—"}
                  </span>

                  <ArrowRight
                    size={16}
                    className="text-slate-500"
                  />

                  <span className="rounded-md bg-blue-50 px-3 py-1.5 font-medium text-blue-700">
                    {item.newValue ?? "—"}
                  </span>

                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default TicketHistory;
