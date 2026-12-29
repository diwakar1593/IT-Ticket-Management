
import { useCallback, useEffect, useState } from "react";
import {
  MessageSquare,
  Send,
  Loader2,
  Lock,
  RefreshCw,
} from "lucide-react";

import ticketActivityService from "../../services/ticketActivityService";
import type { TicketComment } from "../../types/ticket-activity.types";

interface TicketCommentsProps {
  ticketId: string;
}

const TicketComments = ({ ticketId }: TicketCommentsProps) => {
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [internal, setInternal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const loadComments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const firstPage = await ticketActivityService.getComments(
        ticketId,
        0,
        100
      );

      const allItems = [...(firstPage.content ?? [])];

      if (firstPage.totalPages > 1) {
        const remainingPages = await Promise.all(
          Array.from(
            { length: firstPage.totalPages - 1 },
            (_, index) => ticketActivityService.getComments(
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

      setComments(allItems);
    } catch (err) {
      console.error("Failed to load comments:", err);
      setError("Unable to load ticket comments.");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedComment = commentText.trim();

    if (trimmedComment.length < 1) {
      setSubmitError("Please enter a comment.");
      return;
    }

    if (trimmedComment.length > 5000) {
      setSubmitError("Comment cannot exceed 5000 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError("");

      await ticketActivityService.addComment(ticketId, {
        commentText: trimmedComment,
        internal,
      });

      setCommentText("");
      setInternal(false);

      await loadComments();
    } catch (err) {
      console.error("Failed to add comment:", err);
      setSubmitError("Unable to add comment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

      {/* Heading */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800">
            <MessageSquare size={20} className="text-blue-600" />
            Comments
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Discussion and updates related to this ticket.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadComments()}
          disabled={loading}
          title="Refresh comments"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {/* Comment list */}
      <div className="space-y-4">

        {loading && (
          <div className="flex items-center justify-center gap-2 py-8 text-slate-500">
            <Loader2 size={20} className="animate-spin" />
            Loading comments...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {error}

            <button
              type="button"
              onClick={() => void loadComments()}
              className="ml-2 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && comments.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-300 py-8 text-center">
            <MessageSquare
              size={28}
              className="mx-auto mb-2 text-slate-400"
            />

            <p className="text-sm font-medium text-slate-600">
              No comments yet
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Be the first to add a comment.
            </p>
          </div>
        )}

        {!loading && !error && comments.map((comment) => (
          <div
            key={comment.id}
            className="rounded-lg border border-slate-200 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">

              <div>
                <p className="font-semibold text-slate-800">
                  {comment.authorName}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {formatDate(comment.createdAt)}
                </p>
              </div>

              {comment.internal && (
                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                  <Lock size={12} />
                  Internal
                </span>
              )}
            </div>

            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
              {comment.commentText}
            </p>
          </div>
        ))}
      </div>

      {/* Add comment form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 border-t border-slate-200 pt-6"
      >
        <label className="text-sm font-semibold text-slate-700">
          Add a Comment
        </label>

        <textarea
          value={commentText}
          onChange={(event) => {
            setCommentText(event.target.value);
            setSubmitError("");
          }}
          rows={4}
          maxLength={5000}
          placeholder="Write your comment here..."
          className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <div className="mt-1 flex justify-between text-xs text-slate-400">
          <span>Maximum 5000 characters</span>
          <span>{commentText.length}/5000</span>
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={internal}
            onChange={(event) => setInternal(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Mark as internal comment
        </label>

        <p className="mt-1 text-xs text-slate-400">
          Internal comments should only be visible to authorized support staff.
        </p>

        {submitError && (
          <p className="mt-3 text-sm text-red-600">
            {submitError}
          </p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={submitting || !commentText.trim()}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Posting...
              </>
            ) : (
              <>
                <Send size={16} />
                Post Comment
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
};

export default TicketComments;
