import React, { useState } from 'react';
import { Star, CheckCircle2, Send, MessageSquareQuote } from 'lucide-react';
import { useShopping } from '../context/ShoppingContext';

interface DeliveredProductReviewSectionProps {
  productId: string;
  compact?: boolean;
}

export const DeliveredProductReviewSection: React.FC<DeliveredProductReviewSectionProps> = ({
  productId,
  compact = false,
}) => {
  const {
    getUnreviewedDeliveredOrderForProduct,
    getProductDeliveredReviews,
    submitDeliveredProductReview,
  } = useShopping();

  const unreviewedDeliveredOrder = getUnreviewedDeliveredOrderForProduct(productId);
  const deliveredReviews = getProductDeliveredReviews(productId);

  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!unreviewedDeliveredOrder && deliveredReviews.length === 0) {
    return null;
  }

  const handleSubmit = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!unreviewedDeliveredOrder) return;
    if (selectedRating < 1 || selectedRating > 5) {
      setErrorMsg('Please tap 1 to 5 stars (5/?) first');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await submitDeliveredProductReview(
        unreviewedDeliveredOrder.id,
        productId,
        selectedRating,
        comment.trim() || `Rated ${selectedRating}/5 stars after delivery.`
      );
      if (!res.success) {
        setErrorMsg(res.error || 'Could not submit review');
      } else {
        setSelectedRating(0);
        setComment('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="space-y-1.5 mt-1"
    >
      {/* 1. ONLY WHEN PRODUCT IS DELIVERED AND UNTIL USER GIVES REVIEW: Show "How was the product? 5/? Rating -->" */}
      {unreviewedDeliveredOrder && (
        <div
          className={`rounded-xl bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 dark:from-amber-950/50 dark:via-slate-900 dark:to-orange-950/40 border border-amber-300 dark:border-amber-700/80 ${
            compact ? 'p-2 space-y-1.5' : 'p-2.5 space-y-2'
          } shadow-xs`}
        >
          <div className="flex items-center justify-between gap-1 flex-wrap">
            <span
              className={`font-black uppercase tracking-tight text-amber-900 dark:text-amber-200 flex items-center gap-1 ${
                compact ? 'text-[9.5px]' : 'text-[10.5px]'
              }`}
            >
              <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
              How were the product? 5/{selectedRating > 0 ? selectedRating : '?'} Rating ➔
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[8.5px] font-black uppercase">
              Delivered #{unreviewedDeliveredOrder.orderNumber}
            </span>
          </div>

          {/* Interactive 1-5 Star Selector showing 5/? Rating */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((starVal) => {
                const active = starVal <= selectedRating;
                return (
                  <button
                    key={starVal}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedRating(starVal);
                      setErrorMsg(null);
                    }}
                    className={`p-1 rounded-lg border transition cursor-pointer active:scale-90 ${
                      active
                        ? 'bg-amber-400/25 border-amber-400 text-amber-500'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-300 dark:text-slate-600 hover:text-amber-400'
                    }`}
                    title={`Rate ${starVal}/5 Stars`}
                  >
                    <Star
                      className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} ${
                        active ? 'fill-amber-400 text-amber-500' : ''
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 font-mono font-black text-[10px]">
              {selectedRating > 0 ? `${selectedRating}/5 ★` : '5/? ★'}
            </span>
          </div>

          {/* User Product Review Input & Submit Button */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={comment}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write your delivered product review..."
              className={`flex-1 min-w-0 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-slate-900 dark:text-white outline-none focus:border-amber-500 ${
                compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
              }`}
            />
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className={`rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black flex items-center gap-1 cursor-pointer transition active:scale-95 shrink-0 ${
                compact ? 'px-2 py-1 text-[9.5px]' : 'px-2.5 py-1.5 text-[10.5px]'
              }`}
            >
              <Send className="w-2.5 h-2.5" />
              <span>{submitting ? '...' : 'Post'}</span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-[9.5px] font-bold text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
        </div>
      )}

      {/* 2. BELOW THE PRODUCT RATING: Show the User's Product Rating & User Product Review (from Delivered Orders) */}
      {deliveredReviews.length > 0 && (
        <div
          className={`rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/90 dark:border-emerald-800/70 ${
            compact ? 'p-1.5 space-y-1' : 'p-2.5 space-y-1.5'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span
              className={`font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1 ${
                compact ? 'text-[8.5px]' : 'text-[10px]'
              }`}
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              Delivered User Rating &amp; Review ({deliveredReviews.length})
            </span>
          </div>

          <div className="space-y-1.5 max-h-28 overflow-y-auto pr-0.5">
            {deliveredReviews.slice(0, compact ? 2 : 4).map((rev) => (
              <div
                key={rev.id}
                className="p-1.5 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-emerald-100 dark:border-emerald-900/60 space-y-0.5"
              >
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <div className="flex items-center gap-1">
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-2.5 h-2.5 ${
                            s <= rev.rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-black text-amber-700 dark:text-amber-300">
                      {rev.rating}/5
                    </span>
                  </div>
                  <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 truncate max-w-[110px]">
                    {rev.customerName}
                  </span>
                </div>
                {rev.comment && (
                  <p
                    className={`text-slate-700 dark:text-slate-200 font-medium leading-snug flex items-start gap-1 ${
                      compact ? 'text-[9.5px] line-clamp-2' : 'text-[11px]'
                    }`}
                  >
                    <MessageSquareQuote className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{rev.comment}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
