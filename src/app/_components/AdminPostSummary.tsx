"use client";
import React from "react";
import type { Post } from "@/app/_types/Post";
import dayjs from "dayjs";
import { twMerge } from "tailwind-merge";
import DOMPurify from "isomorphic-dompurify";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPen,
  faTrash,
  faCalendarAlt,
  faTag,
  faImage,
} from "@fortawesome/free-solid-svg-icons";

type Props = {
  post: Post;
  reloadAction: () => Promise<void>;
  setIsSubmitting: (isSubmitting: boolean) => void;
};

const AdminPostSummary: React.FC<Props> = (props) => {
  const { post } = props;
  const dtFmt = "YYYY-MM-DD";

  // HTMLタグを除去して純粋なテキストを取得（プレビュー用）
  // ※デザイン崩れを防ぐため、サマリーではあえてテキストのみにするアプローチです
  const cleanText = DOMPurify.sanitize(post.content, { ALLOWED_TAGS: [] });

  // 「削除」のボタンが押下されたときにコールされる関数
  const handleDelete = async (post: Post) => {
    if (!window.confirm(`投稿記事「${post.title}」を本当に削除しますか？`)) {
      return;
    }

    try {
      props.setIsSubmitting(true);
      const requestUrl = `/api/admin/posts/${post.id}`;
      const res = await fetch(requestUrl, {
        method: "DELETE",
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error(`${res.status}: ${res.statusText}`);
      }
      await props.reloadAction();
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? `投稿記事のDELETEリクエストに失敗しました\n${error.message}`
          : `予期せぬエラーが発生しました\n${error}`;
      console.error(errorMsg);
      window.alert(errorMsg);
    } finally {
      props.setIsSubmitting(false);
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-200 hover:shadow-md sm:flex-row">
      {/* --- 左側：サムネイル画像エリア --- */}
      {/* Post型にcoverImageが含まれている前提の実装です */}
      <div className="relative h-32 flex-shrink-0 border-b border-slate-100 bg-slate-100 sm:h-auto sm:w-48 sm:border-r sm:border-b-0">
        {post.coverImage?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverImage.url}
            alt={post.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-300">
            <FontAwesomeIcon icon={faImage} size="2x" />
            <span className="text-xs">No Image</span>
          </div>
        )}
      </div>

      {/* --- 右側：コンテンツエリア --- */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* ヘッダー情報（日付・カテゴリ） */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 rounded bg-slate-50 px-2 py-1 text-slate-600">
            <FontAwesomeIcon icon={faCalendarAlt} className="text-slate-400" />
            <time dateTime={post.createdAt}>
              {dayjs(post.createdAt).format(dtFmt)}
            </time>
          </div>

          <div className="flex flex-wrap gap-1">
            {post.categories.length > 0 ? (
              post.categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/admin/categories/${category.id}`}
                  className="group/cat"
                >
                  <span
                    className={twMerge(
                      "flex items-center gap-1 rounded-full border border-slate-200 px-2 py-0.5",
                      "text-xs text-slate-500 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600",
                    )}
                  >
                    <FontAwesomeIcon
                      icon={faTag}
                      className="text-slate-300 group-hover/cat:text-blue-400"
                      size="xs"
                    />
                    {category.name}
                  </span>
                </Link>
              ))
            ) : (
              <span className="text-slate-400 italic">未分類</span>
            )}
          </div>
        </div>

        {/* タイトルと本文プレビュー */}
        <div className="flex-1">
          <Link href={`/posts/${post.id}`} className="group/link block">
            <h2 className="mb-1 line-clamp-1 text-lg font-bold text-slate-800 transition-colors group-hover/link:text-blue-600">
              {post.title}
            </h2>
            <p className="line-clamp-2 text-sm leading-relaxed text-slate-500">
              {cleanText || "(本文なし)"}
            </p>
          </Link>
        </div>

        {/* アクションボタン */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2">
          <Link href={`/admin/posts/${post.id}`}>
            <button
              type="button"
              className={twMerge(
                "flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-bold transition-colors",
                "bg-indigo-50 text-indigo-600 hover:bg-indigo-100",
                "border border-indigo-100",
              )}
            >
              <FontAwesomeIcon icon={faPen} size="sm" />
              <span>編集</span>
            </button>
          </Link>

          <button
            type="button"
            className={twMerge(
              "flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-bold transition-colors",
              "bg-red-50 text-red-600 hover:bg-red-100",
              "border border-red-100",
            )}
            onClick={() => handleDelete(post)}
          >
            <FontAwesomeIcon icon={faTrash} size="sm" />
            <span>削除</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminPostSummary;
