
import { useState } from 'react';
import {
  MessageCircle,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import {
  addTaskComment,
  deleteTaskComment,
} from './taskService';

function TaskComments({ task, onClose, onCommentsUpdated }) {
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(false);
  const [deletingComment, setDeletingComment] = useState('');

  const comments = task.comments || [];

  const projectId =
    task.projectId ||
    task.project?._id ||
    task.project;

  const handleAddComment = async (e) => {
    e.preventDefault();

    if (!commentText.trim()) {
      toast.error('Please enter a comment.');
      return;
    }

    try {
      setLoading(true);

      const response = await addTaskComment(
        projectId,
        task._id,
        commentText.trim()
      );

      if (response.task) {
        onCommentsUpdated(response.task);
      }

      setCommentText('');
      toast.success('Comment added successfully.');
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        'Failed to add comment.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      setDeletingComment(commentId);

      const response = await deleteTaskComment(
        projectId,
        task._id,
        commentId
      );

      if (response.task) {
        onCommentsUpdated(response.task);
      }

      toast.success('Comment deleted successfully.');
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        'You cannot delete this comment.'
      );
    } finally {
      setDeletingComment('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-[#151c2e] shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700 p-5">

          <div>
            <div className="flex items-center gap-2">
              <MessageCircle
                className="text-violet-400"
                size={20}
              />

              <h2 className="text-lg font-bold text-white">
                Task Comments
              </h2>
            </div>

            <p className="mt-1 text-sm text-slate-400">
              {task.title}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"
          >
            <X size={20} />
          </button>

        </div>

        {/* Comments List */}
        <div className="max-h-[400px] space-y-4 overflow-y-auto p-5">

          {comments.length === 0 ? (
            <div className="py-10 text-center">

              <MessageCircle
                size={35}
                className="mx-auto text-slate-600"
              />

              <p className="mt-3 text-sm text-slate-400">
                No comments yet.
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Start the conversation!
              </p>

            </div>
          ) : (
            comments.map((comment) => (
              <div
                key={comment._id}
                className="rounded-xl border border-slate-700/70 bg-[#0b1020] p-4"
              >

                <div className="flex items-start justify-between gap-3">

                  <div>
                    <p className="text-sm font-semibold text-violet-300">
                      {comment.user?.name || 'Team Member'}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {comment.createdAt
                        ? new Date(
                            comment.createdAt
                          ).toLocaleString()
                        : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteComment(comment._id)
                    }
                    disabled={
                      deletingComment === comment._id
                    }
                    title="Delete comment"
                    className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-40"
                  >
                    <Trash2 size={15} />
                  </button>

                </div>

                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">
                  {comment.text}
                </p>

              </div>
            ))
          )}

        </div>

        {/* Add Comment */}
        <form
          onSubmit={handleAddComment}
          className="border-t border-slate-700 p-5"
        >

          <textarea
            value={commentText}
            onChange={(e) =>
              setCommentText(e.target.value)
            }
            placeholder="Write a comment..."
            maxLength={1000}
            rows={3}
            className="w-full resize-none rounded-xl border border-slate-700 bg-[#0b1020] p-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-violet-500"
          />

          <div className="mt-3 flex items-center justify-between">

            <span className="text-xs text-slate-500">
              {commentText.length}/1000
            </span>

            <button
              type="submit"
              disabled={
                loading || !commentText.trim()
              }
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={15} />

              {loading ? 'Sending...' : 'Post Comment'}
            </button>

          </div>

        </form>

      </div>
    </div>
  );
}

export default TaskComments;
