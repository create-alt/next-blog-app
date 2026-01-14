"use client";
import { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faPlus,
  faSearch,
  faPen,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { twMerge } from "tailwind-merge";
import { Category } from "@/app/_types/Category";
import Link from "next/link";

// カテゴリをフェッチしたときのレスポンスのデータ型
type RawApiCategoryResponse = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

// カテゴリの一覧表示のページ
const Page: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetchErrorMsg, setFetchErrorMsg] = useState<string | null>(null);

  // カテゴリ配列 (State)
  const [categories, setCategories] = useState<Category[] | null>(null);

  // 検索用のキーワード (State)
  const [searchTerm, setSearchTerm] = useState("");

  // ウェブAPI (/api/categories) からカテゴリの一覧をフェッチする関数
  const fetchCategories = async () => {
    try {
      setIsLoading(true);
      const requestUrl = "/api/categories";
      const res = await fetch(requestUrl, {
        method: "GET",
        cache: "no-store",
      });

      if (!res.ok) {
        setCategories(null);
        throw new Error(`${res.status}: ${res.statusText}`);
      }

      const apiResBody = (await res.json()) as RawApiCategoryResponse[];
      setCategories(
        apiResBody.map((body) => ({
          id: body.id,
          name: body.name,
        })),
      );
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? `カテゴリの一覧のフェッチに失敗しました: ${error.message}`
          : `予期せぬエラーが発生しました ${error}`;
      console.error(errorMsg);
      setFetchErrorMsg(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // 削除ボタン押下時の処理
  const handleDelete = async (category: Category) => {
    if (!window.confirm(`カテゴリ「${category.name}」を本当に削除しますか？`)) {
      return;
    }

    setIsSubmitting(true);
    try {
      const requestUrl = `/api/admin/categories/${category.id}`;
      const res = await fetch(requestUrl, {
        method: "DELETE",
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error(`${res.status}: ${res.statusText}`);
      }
      await fetchCategories();
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? `カテゴリのDELETEリクエストに失敗しました\n${error.message}`
          : `予期せぬエラーが発生しました\n${error}`;
      console.error(errorMsg);
      window.alert(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 検索キーワードに基づいてカテゴリをフィルタリング
  const filteredCategories =
    categories?.filter((category) =>
      category.name.toLowerCase().includes(searchTerm.toLowerCase()),
    ) ?? [];

  if (isLoading) {
    return (
      <div className="flex h-40 items-center justify-center text-gray-500">
        <FontAwesomeIcon icon={faSpinner} className="mr-2 animate-spin" />
        Loading...
      </div>
    );
  }

  if (!categories && fetchErrorMsg) {
    return <div className="text-red-500">{fetchErrorMsg}</div>;
  }

  return (
    <main className="mx-auto w-full max-w-4xl p-4">
      {/* ヘッダーセクション：タイトルと新規作成ボタン */}
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold text-gray-800">カテゴリ管理</h1>
        <Link href="/admin/categories/new">
          <button
            type="button"
            className={twMerge(
              "flex items-center gap-2 rounded-md px-4 py-2 font-bold shadow-sm transition-colors",
              "bg-blue-600 text-white hover:bg-blue-700",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            <FontAwesomeIcon icon={faPlus} />
            <span>新規作成</span>
          </button>
        </Link>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {/* 検索バー */}
        <div className="border-b border-slate-100 bg-slate-50 p-4">
          <div className="relative max-w-md">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <FontAwesomeIcon icon={faSearch} className="text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="カテゴリを検索..."
              className="block w-full rounded-md border border-slate-300 bg-white py-2 pr-3 pl-10 leading-5 placeholder-slate-400 focus:border-blue-500 focus:placeholder-slate-500 focus:ring-1 focus:ring-blue-500 focus:outline-none sm:text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* カテゴリリスト */}
        {!categories || categories.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            （カテゴリはまだ登録されていません）
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredCategories.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                「{searchTerm}」に一致するカテゴリは見つかりませんでした。
              </div>
            ) : (
              filteredCategories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between p-4 transition-colors hover:bg-slate-50"
                >
                  <div className="flex-1">
                    <Link
                      href={`/admin/categories/${category.id}`}
                      className="text-lg font-medium text-slate-800 hover:text-blue-600"
                    >
                      {category.name}
                    </Link>
                  </div>

                  <div className="flex items-center gap-3">
                    <Link href={`/admin/categories/${category.id}`}>
                      <button
                        type="button"
                        className={twMerge(
                          "flex items-center gap-1 rounded px-3 py-1.5 text-sm font-bold transition-colors",
                          "bg-indigo-50 text-indigo-600 hover:bg-indigo-100",
                        )}
                      >
                        <FontAwesomeIcon icon={faPen} size="sm" />
                        <span className="hidden sm:inline">編集</span>
                      </button>
                    </Link>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      className={twMerge(
                        "flex items-center gap-1 rounded px-3 py-1.5 text-sm font-bold transition-colors",
                        "bg-red-50 text-red-600 hover:bg-red-100",
                        "disabled:cursor-not-allowed disabled:opacity-50",
                      )}
                      onClick={() => handleDelete(category)}
                    >
                      <FontAwesomeIcon icon={faTrash} size="sm" />
                      <span className="hidden sm:inline">削除</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </main>
  );
};

export default Page;
