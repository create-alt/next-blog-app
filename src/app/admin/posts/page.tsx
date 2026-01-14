"use client";
import { useState, useEffect, useCallback } from "react";
import type { Post } from "@/app/_types/Post";
import type { PostApiResponse } from "@/app/_types/PostApiResponse";
import type { Category } from "@/app/_types/Category";
import Link from "next/link";
import AdminPostSummary from "@/app/_components/AdminPostSummary";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faPlus,
  faSearch,
  faCalendarAlt,
  faFilter,
  faTimesCircle,
} from "@fortawesome/free-solid-svg-icons";
import { twMerge } from "tailwind-merge";
import dayjs from "dayjs";

const Page: React.FC = () => {
  // --- データ状態 ---
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- 検索フィルター状態 ---
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchDate, setSearchDate] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  // データ取得処理（記事一覧とカテゴリ一覧を並行取得）
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [postsRes, categoriesRes] = await Promise.all([
        fetch("/api/posts", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);

      if (!postsRes.ok || !categoriesRes.ok) {
        throw new Error("データの取得に失敗しました");
      }

      // 記事データの変換
      const postResponse: PostApiResponse[] = await postsRes.json();
      const formattedPosts = postResponse.map((rawPost) => ({
        id: rawPost.id,
        title: rawPost.title,
        content: rawPost.content,
        coverImage: {
          url: rawPost.coverImageURL,
          width: 1000,
          height: 1000,
        },
        createdAt: rawPost.createdAt,
        categories: rawPost.categories.map((c) => ({
          id: c.category.id,
          name: c.category.name,
        })),
      }));

      // カテゴリデータの変換
      // APIのレスポンス形式に合わせて適宜調整してください（ここでは {id, name} の配列と仮定）
      const categoryResponse = await categoriesRes.json();
      const formattedCategories = categoryResponse.map((c: any) => ({
        id: c.id,
        name: c.name,
      }));

      setPosts(formattedPosts);
      setCategories(formattedCategories);
    } catch (e) {
      setFetchError(
        e instanceof Error ? e.message : "予期せぬエラーが発生しました",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // カテゴリ選択のトグル
  const toggleCategory = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  // フィルタリングとソートロジック
  const filteredAndSortedPosts = posts
    ? posts
        .filter((post) => {
          // 1. キーワード検索 (タイトル or 本文)
          const keywordMatch =
            searchKeyword === "" ||
            post.title.toLowerCase().includes(searchKeyword.toLowerCase()) ||
            post.content.toLowerCase().includes(searchKeyword.toLowerCase());

          // 2. 日付検索 (YYYY-MM-DD)
          const dateMatch =
            searchDate === "" ||
            dayjs(post.createdAt).format("YYYY-MM-DD") === searchDate;

          // 3. カテゴリ検索 (選択したカテゴリを1つでも含んでいるか、未選択なら全表示)
          const categoryMatch =
            selectedCategoryIds.length === 0 ||
            post.categories.some((c) => selectedCategoryIds.includes(c.id));

          return keywordMatch && dateMatch && categoryMatch;
        })
        .sort((a, b) => {
          // ソート順の決定

          // カテゴリ選択がある場合: マッチするカテゴリ数が多い順
          if (selectedCategoryIds.length > 0) {
            const countA = a.categories.filter((c) =>
              selectedCategoryIds.includes(c.id),
            ).length;
            const countB = b.categories.filter((c) =>
              selectedCategoryIds.includes(c.id),
            ).length;
            if (countA !== countB) return countB - countA; // 降順
          }

          // デフォルト: 作成日時が新しい順
          return dayjs(b.createdAt).unix() - dayjs(a.createdAt).unix();
        })
    : [];

  // 検索条件クリア
  const clearFilters = () => {
    setSearchKeyword("");
    setSearchDate("");
    setSelectedCategoryIds([]);
  };

  const hasActiveFilters =
    searchKeyword || searchDate || selectedCategoryIds.length > 0;

  if (fetchError) {
    return <div className="p-4 font-bold text-red-500">{fetchError}</div>;
  }

  if (isLoading || !posts) {
    return (
      <div className="flex h-64 items-center justify-center text-slate-500">
        <FontAwesomeIcon
          icon={faSpinner}
          className="mr-2 animate-spin"
          size="lg"
        />
        読み込み中...
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-5xl p-4 md:p-8">
      {/* ヘッダー */}
      <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold text-slate-800">投稿記事の管理</h1>
        <Link href="/admin/posts/new">
          <button
            type="button"
            className={twMerge(
              "flex items-center gap-2 rounded-lg px-5 py-2.5 font-bold shadow-sm transition-all",
              "bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            <FontAwesomeIcon icon={faPlus} />
            <span>新規作成</span>
          </button>
        </Link>
      </div>

      {/* 検索・フィルタエリア */}
      <div className="mb-6 space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <FontAwesomeIcon icon={faFilter} className="text-slate-400" />
            検索・絞り込み
          </div>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-700"
            >
              <FontAwesomeIcon icon={faTimesCircle} />
              条件をクリア
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* キーワード検索 */}
          <div className="relative md:col-span-2">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <FontAwesomeIcon icon={faSearch} />
            </div>
            <input
              type="text"
              placeholder="タイトルや本文を検索..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-10 transition-all focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          {/* 日付検索 */}
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <FontAwesomeIcon icon={faCalendarAlt} />
            </div>
            <input
              type="date"
              value={searchDate}
              onChange={(e) => setSearchDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-10 text-slate-600 transition-all focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* カテゴリフィルタ */}
        <div className="border-t border-slate-100 pt-2">
          <div className="mb-2 text-xs font-medium text-slate-500">
            カテゴリで絞り込み (複数選択可・一致数順に並び替え)
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const isSelected = selectedCategoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className={twMerge(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200",
                    isSelected
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 hover:bg-white hover:text-blue-600",
                  )}
                >
                  {cat.name}
                  {isSelected && <span className="ml-1 opacity-70">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 記事リスト */}
      <div className="space-y-4">
        {filteredAndSortedPosts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-16 text-center text-slate-500">
            <FontAwesomeIcon
              icon={faSearch}
              size="2x"
              className="mb-2 opacity-20"
            />
            <p>条件に一致する記事は見つかりませんでした。</p>
          </div>
        ) : (
          filteredAndSortedPosts.map((post) => (
            <AdminPostSummary
              key={post.id}
              post={post}
              reloadAction={fetchData}
              setIsSubmitting={setIsSubmitting}
            />
          ))
        )}
      </div>

      {/* ローディングオーバーレイ */}
      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="flex animate-pulse flex-col items-center rounded-xl bg-white px-8 py-6 shadow-xl">
            <FontAwesomeIcon
              icon={faSpinner}
              className="mb-3 animate-spin text-blue-500"
              size="2x"
            />
            <div className="font-bold text-slate-600">処理中...</div>
          </div>
        </div>
      )}
    </main>
  );
};

export default Page;
