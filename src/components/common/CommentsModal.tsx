import React, { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import apiClient from "@/services/api/apiClient";
import { ModalWrapper } from "@/components/common/ModalWrapper";
import { connectSocket, listenSocketMessage } from "@/services/realtime";

export interface CommentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: string | number | null;
  itemType?: "announcement" | "event" | "poll";
  itemTitle?: string;
  onCommentAdded?: () => void;
}

interface CommentItem {
  id: string | number;
  user_name?: string;
  author_name?: string;
  comment?: string;
  content?: string;
  body?: string;
  created_at?: string;
}

export const CommentsModal: React.FC<CommentsModalProps> = ({
  isOpen,
  onClose,
  itemId,
  itemType = "announcement",
  onCommentAdded,
}) => {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const requestSequence = useRef(0);

  const fetchComments = useCallback(async (showLoading = false) => {
    if (itemId === null) return;
    const request = ++requestSequence.current;
    try {
      if (showLoading) setFetching(true);
      const endpoint =
        itemType === "event"
          ? `/events/${itemId}/comments`
          : itemType === "poll"
          ? `/polls/${itemId}/comments`
          : `/announcements/${itemId}/comments`;
      const { data } = await apiClient.get(endpoint);
      if (request === requestSequence.current) {
        setComments(data?.data || data || []);
      }
    } catch {
      if (showLoading && request === requestSequence.current) {
        toast.error("Failed to load comments");
      }
    } finally {
      if (request === requestSequence.current) setFetching(false);
    }
  }, [itemId, itemType]);

  useEffect(() => {
    if (!isOpen || itemId === null) return;

    setComments([]);
    void fetchComments(true);
    const refresh = () => {
      if (document.visibilityState === "visible") void fetchComments();
    };
    const unsubscribe = listenSocketMessage((event) => {
      if (event.type === "comments.changed") refresh();
    });
    void connectSocket().catch(() => undefined);
    const interval = window.setInterval(refresh, 10_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      requestSequence.current += 1;
      unsubscribe();
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [fetchComments, isOpen, itemId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      setLoading(true);
      const endpoint =
        itemType === "event"
          ? `/events/${itemId}/comments`
          : itemType === "poll"
          ? `/polls/${itemId}/comments`
          : `/announcements/${itemId}/comment`;

      await apiClient.post(endpoint, { comment: newComment.trim() });
      setNewComment("");
      await fetchComments();
      if (onCommentAdded) onCommentAdded();
    } catch {
      toast.error("Failed to post comment");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return "";
    return new Date(isoString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <ModalWrapper
      isOpen={isOpen && itemId !== null}
      onClose={onClose}
      title="Comments"
      size="lg"
      className="h-[80vh]"
      bodyClassName="min-h-0 bg-slate-50/50 overscroll-contain"
      footer={
        <form onSubmit={handleSubmit} className="flex w-full gap-2">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            className="min-w-0 flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-slate-800 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !newComment.trim()}
            className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center"
            aria-label="Post comment"
          >
            <Send size={18} />
          </button>
        </form>
      }
    >
      {fetching ? (
        <div className="text-center text-slate-500 py-8">Loading comments...</div>
      ) : comments.length === 0 ? (
        <div className="text-center text-slate-500 py-8">
          No comments yet. Be the first to share your thoughts!
        </div>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
            >
              <div className="mb-1 flex justify-between gap-3 text-xs">
                <span className="font-bold text-slate-800">
                  {comment.author_name || comment.user_name || "Resident"}
                </span>
                <span className="shrink-0 text-slate-400">{formatDate(comment.created_at)}</span>
              </div>
              <p className="break-words text-sm leading-relaxed text-slate-600">
                {comment.comment || comment.content || comment.body}
              </p>
            </div>
          ))}
        </div>
      )}
    </ModalWrapper>
  );
};

export default CommentsModal;
