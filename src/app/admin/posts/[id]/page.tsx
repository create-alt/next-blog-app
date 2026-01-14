"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faSave,
  faTrash,
  faImage,
  faTags,
  faPlus,
  faTimes,
  faChevronDown,
} from "@fortawesome/free-solid-svg-icons";
import dynamic from "next/dynamic";

// --- React Quillのインポート設定 ---
import "react-quill-new/dist/quill.snow.css";
const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

type Category = {
  id: string;
  name: string;
};

type PostApiResponse = {
  id: string;
  title: string;
  content: string;
  coverImageURL: string;
  createdAt: string;
  categories: {
    category: Category;
  }[];
};

const Page: React.FC = () => {
  // --- State ---
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetchErrorMsg, setFetchErrorMsg] = useState<string | null>(null);

  // 編集用データ
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [coverImageURL, setCoverImageURL] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);

  // カテゴリ管理用データ
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [categorySearchTerm, setCategorySearchTerm] = useState("");
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // カテゴリ新規作成用
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  const { id } = useParams() as { id: string };
  const router = useRouter();

  // --- 初期データ取得 ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [postRes, catRes] = await Promise.all([
          fetch(`/api/posts/${id}`, { cache: "no-store" }),
          fetch("/api/categories", { cache: "no-store" }),
        ]);

        if (!postRes.ok || !catRes.ok) {
          throw new Error("データの取得に失敗しました");
        }

        const postData = (await postRes.json()) as PostApiResponse;
        const catData = (await catRes.json()) as Category[];

        setTitle(postData.title);
        setContent(postData.content);
        setCoverImageURL(postData.coverImageURL);
        setSelectedCategories(postData.categories.map((c) => c.category));
        setAllCategories(catData.map((c: any) => ({ id: c.id, name: c.name })));
      } catch (error) {
        setFetchErrorMsg(
          error instanceof Error ? error.message : "予期せぬエラー",
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id]);

  // --- ドロップダウン外クリック検知 ---
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsCategoryDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // --- カテゴリ操作ロジック ---
  const selectedCategoryIds = useMemo(
    () => new Set(selectedCategories.map((c) => c.id)),
    [selectedCategories],
  );

  const filteredCategories = allCategories.filter(
    (cat) =>
      !selectedCategoryIds.has(cat.id) &&
      cat.name.toLowerCase().includes(categorySearchTerm.toLowerCase()),
  );

  const addCategory = (category: Category) => {
    setSelectedCategories([...selectedCategories, category]);
    setCategorySearchTerm("");
    setIsCategoryDropdownOpen(false);
  };

  const removeCategory = (categoryId: string) => {
    setSelectedCategories(
      selectedCategories.filter((c) => c.id !== categoryId),
    );
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategoryName }),
      });

      if (!res.ok) throw new Error("カテゴリ作成失敗");

      const newCat = await res.json();
      const categoryObj = { id: newCat.id, name: newCat.name };

      setAllCategories([...allCategories, categoryObj]);
      setSelectedCategories([...selectedCategories, categoryObj]);

      setNewCategoryName("");
      setIsCreatingCategory(false);
    } catch (e) {
      alert("カテゴリの作成に失敗しました");
    }
  };

  // --- 保存・削除処理 ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm("変更を保存しますか？")) return;

    setIsSubmitting(true);
    try {
      const requestBody = {
        title,
        content,
        coverImageURL,
        categoryIds: selectedCategories.map((c) => c.id),
      };

      const res = await fetch(`/api/admin/posts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) throw new Error("更新失敗");

      router.push("/admin/posts");
      router.refresh();
    } catch (error) {
      alert("保存に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("本当に削除しますか？この操作は取り消せません。")) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/posts/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("削除失敗");

      router.push("/admin/posts");
      router.refresh();
    } catch (error) {
      alert("削除に失敗しました");
      setIsSubmitting(false);
    }
  };

  const quillModules = {
    toolbar: [
      [{ header: [1, 2, 3, false] }],
      ["bold", "italic", "underline", "strike"],
      [{ list: "ordered" }, { list: "bullet" }],
      ["link", "blockquote", "code-block"],
      [{ color: [] }, { background: [] }],
      ["clean"],
    ],
  };

  if (fetchErrorMsg)
    return <div className="p-4 text-red-500">{fetchErrorMsg}</div>;
  if (isLoading)
    return (
      <div className="flex h-screen items-center justify-center text-slate-500">
        <FontAwesomeIcon
          icon={faSpinner}
          className="mr-2 animate-spin"
          size="lg"
        />{" "}
        Loading...
      </div>
    );

  return (
    <main className="mx-auto max-w-[1920px] p-4 pb-20 md:p-6">
      <form onSubmit={handleSubmit}>
        {/* --- ヘッダーエリア --- */}
        <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-bold text-slate-800">記事の編集</h1>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 font-bold text-red-600 transition-colors hover:bg-red-100"
            >
              <FontAwesomeIcon icon={faTrash} />
              削除
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 font-bold text-white shadow-md transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? (
                <FontAwesomeIcon icon={faSpinner} spin />
              ) : (
                <FontAwesomeIcon icon={faSave} />
              )}
              保存する
            </button>
          </div>
        </div>

        {/* --- コンテンツエリア (縦並びレイアウトに変更) --- */}
        <div className="space-y-6">
          {/* 1. タイトル入力 */}
          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-700">
              タイトル
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3 text-2xl font-bold placeholder-slate-300 outline-none focus:border-transparent focus:ring-2 focus:ring-blue-500"
              placeholder="記事のタイトルを入力..."
              required
            />
          </div>

          {/* 2. 設定エリア (カテゴリ & カバー画像) 
              - 本文の上に移動
              - 2カラムのグリッド表示にして、横長になりすぎないように調整
          */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* カテゴリ設定 */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2 font-bold text-slate-800">
                <FontAwesomeIcon icon={faTags} className="text-slate-400" />
                カテゴリ設定
              </div>

              {/* 選択済みカテゴリ */}
              <div className="flex min-h-[30px] flex-wrap gap-2">
                {selectedCategories.length === 0 && (
                  <p className="text-xs leading-7 text-slate-400">
                    カテゴリ未選択
                  </p>
                )}
                {selectedCategories.map((cat) => (
                  <span
                    key={cat.id}
                    className="inline-flex items-center gap-1 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-sm text-blue-700"
                  >
                    {cat.name}
                    <button
                      type="button"
                      onClick={() => removeCategory(cat.id)}
                      className="ml-1 flex h-4 w-4 items-center justify-center rounded-full hover:text-red-500"
                    >
                      <FontAwesomeIcon icon={faTimes} size="xs" />
                    </button>
                  </span>
                ))}
              </div>

              {/* カテゴリ選択・追加 UI */}
              <div className="relative" ref={dropdownRef}>
                {isCreatingCategory ? (
                  // 新規作成モード
                  <div className="animate-fade-in flex gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="カテゴリ名を入力"
                      className="flex-1 rounded border border-slate-300 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleCreateCategory}
                      className="rounded bg-blue-600 px-3 py-1 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      追加
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCreatingCategory(false)}
                      className="px-2 py-1 text-slate-400 hover:text-slate-600"
                    >
                      <FontAwesomeIcon icon={faTimes} />
                    </button>
                  </div>
                ) : (
                  // 検索・選択モード
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="カテゴリを選択..."
                      className="w-full cursor-pointer rounded-md border border-slate-300 px-3 py-2 pr-8 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      value={categorySearchTerm}
                      onChange={(e) => {
                        setCategorySearchTerm(e.target.value);
                        setIsCategoryDropdownOpen(true);
                      }}
                      onClick={() => setIsCategoryDropdownOpen(true)}
                      onFocus={() => setIsCategoryDropdownOpen(true)}
                    />
                    <div
                      className="absolute top-0 right-0 flex h-full w-8 cursor-pointer items-center justify-center text-slate-400 hover:text-blue-500"
                      onClick={() =>
                        setIsCategoryDropdownOpen(!isCategoryDropdownOpen)
                      }
                    >
                      <FontAwesomeIcon icon={faChevronDown} size="xs" />
                    </div>

                    {isCategoryDropdownOpen && (
                      <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl">
                        {filteredCategories.length > 0 ? (
                          filteredCategories.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => addCategory(cat)}
                              className="w-full border-b border-slate-50 px-4 py-2 text-left text-sm text-slate-700 last:border-0 hover:bg-slate-50"
                            >
                              {cat.name}
                            </button>
                          ))
                        ) : (
                          <div className="px-4 py-3 text-center text-xs text-slate-400">
                            一致するカテゴリがありません
                          </div>
                        )}
                        <div className="sticky bottom-0 border-t border-slate-100 bg-slate-50 p-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCreatingCategory(true);
                              setNewCategoryName(categorySearchTerm);
                              setCategorySearchTerm("");
                              setIsCategoryDropdownOpen(false);
                            }}
                            className="flex w-full items-center justify-center gap-2 rounded py-1.5 text-xs font-bold text-blue-600 transition-colors hover:bg-blue-100"
                          >
                            <FontAwesomeIcon icon={faPlus} />
                            新規作成: {categorySearchTerm || "カテゴリ"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* カバー画像設定 */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2 font-bold text-slate-800">
                <FontAwesomeIcon icon={faImage} className="text-slate-400" />
                カバー画像
              </div>

              <div className="flex flex-col gap-4">
                <input
                  type="url"
                  value={coverImageURL}
                  onChange={(e) => setCoverImageURL(e.target.value)}
                  placeholder="画像URL (https://...)"
                  className="w-full rounded border border-slate-300 p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />

                {/* プレビューエリア: 高さを指定して視認性を確保 */}
                <div className="group relative flex h-40 w-full items-center justify-center overflow-hidden rounded border border-slate-200 bg-slate-100">
                  {coverImageURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={coverImageURL}
                      alt="Cover Preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-slate-300">
                      <FontAwesomeIcon icon={faImage} size="2x" />
                      <span className="mt-1 text-xs">No Image</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3. 本文エディタ (全幅表示) */}
          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-700">
              本文
            </label>
            <div className="overflow-hidden rounded-lg border border-slate-300 bg-white">
              <ReactQuill
                theme="snow"
                value={content}
                onChange={setContent}
                modules={quillModules}
                className="h-[600px]" // エディタの高さ
              />
            </div>
          </div>
        </div>
      </form>
    </main>
  );
};

export default Page;
