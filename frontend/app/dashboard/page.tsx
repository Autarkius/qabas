"use client";

import { API_BASE_URL, apiFetch } from "@/lib/api";

import {
  PenTool,
  BookOpen,
  Compass,
  LogOut,
  Plus,
  XCircle,
  Edit3,
  Settings,
  X,
  Home,
  User as UserIcon,
  Globe,
  Mail,
  Briefcase,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import MarkdownEditor from "@/app/components/main/editor/MarkdownEditor";
import ImageUploader from "@/app/components/main/upload/ImageUploader";
import { IMAGE_UPLOAD_FOLDERS } from "@/lib/upload";
import { getErrorMessage } from "@/lib/errors";

interface DashboardPost {
  id: string;
  title: string;
  description?: string;
  content?: string;
  hashtags?: string[];
  imageUrl?: string | null;
  readTime?: number;
  status?: string;
}

export default function UserDashboard() {
  interface User {
    uid: string;
    role: string;
    name?: string;
  }

  const router = useRouter();

  const [activeTab, setActiveTab] = useState<
    | "my-posts"
    | "create"
    | "explore"
    | "settings"
    | "admin-users"
    | "admin-posts"
    | "admin-pending"
  >("my-posts");

  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<DashboardPost[]>([]);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    hashtags: "",
    content: "",
    imageUrl: "",
  });

  // حالة بيانات البروفايل وصورة الشخصية
  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    specialization: "",
    bio: "",
    selectedCategories: [] as string[],
    portfolioUrl: "",
    userImage: "",
  });
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingEditCover, setIsUploadingEditCover] = useState(false);
  const [isUploadingInlineImage, setIsUploadingInlineImage] = useState(false);
  const [isUploadingEditInlineImage, setIsUploadingEditInlineImage] =
    useState(false);
  const [isUploadingProfile, setIsUploadingProfile] = useState(false);
  // حالات مودال التعديل (Edit Modal State)
  const [editingPost, setEditingPost] = useState<DashboardPost | null>(null);
  const [editFormData, setEditFormData] = useState({
    title: "",
    description: "",
    hashtags: "",
    content: "",
    imageUrl: "",
  });

  interface UserProfileData {
    id: string;
    name: string;
    email: string;
    bio?: string;
    specialization?: string;
    portfolioUrl?: string;
    userImage?: string;
  }

  const [me, setMe] = useState<UserProfileData | null>(null);
  useEffect(() => {
    const fetchingDetails = async () => {
      try {
        const response = await apiFetch(`${API_BASE_URL}/api/users/cu`, {
          method: "GET",
          credentials: "include",
        });
        const data = await response.json();
        console.log(data);
        setMe(data);
      } catch {}
    };
    fetchingDetails();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isUploadingCover || isUploadingInlineImage) {
      alert("انتظر حتى يكتمل رفع الصور قبل نشر المقال.");
      return;
    }

    const formattedHashtags = formData.hashtags
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    try {
      const response = await apiFetch(`${API_BASE_URL}/api/posts`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          content: formData.content,
          hashtags: JSON.stringify(formattedHashtags),
          imageUrl: formData.imageUrl.trim() || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "فشل نشر المقال");
      }

      const newPost = await response.json();
      setPosts((prev) => [newPost, ...prev]);
      setFormData({
        title: "",
        description: "",
        hashtags: "",
        content: "",
        imageUrl: "",
      });
      setActiveTab("my-posts");
    } catch (error) {
      alert(`خطأ: ${getErrorMessage(error, "فشل نشر المقال")}`);
    }
  };

  // دالة الحذف
  const handleDelete = async (postId: string) => {
    const confirmDelete = window.confirm(
      "هل أنت تأكد من رغبتك في حذف هذا المقال؟",
    );
    if (!confirmDelete) return;

    try {
      const response = await apiFetch(
        `${API_BASE_URL}/api/posts/${postId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || errorData.error || "فشل حذف المقال",
        );
      }

      setPosts((prevPosts) => prevPosts.filter((post) => post.id !== postId));
    } catch (error) {
      alert(`خطأ أثناء الحذف: ${getErrorMessage(error, "فشل حذف المقال")}`);
    }
  };

  // فتح نافذة التعديل وتعبئة البيانات القائمة
  const handleOpenEditModal = (post: DashboardPost) => {
    setEditingPost(post);
    setEditFormData({
      title: post.title || "",
      description: post.description || "",
      hashtags: Array.isArray(post.hashtags) ? post.hashtags.join(", ") : "",
      content: post.content || "",
      imageUrl: post.imageUrl || "",
    });
  };

  // إرسال طلب التعديل
  const handleUpdatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;

    if (isUploadingEditCover || isUploadingEditInlineImage) {
      alert("انتظر حتى يكتمل رفع الصور قبل حفظ التعديلات.");
      return;
    }

    const formattedHashtags = editFormData.hashtags
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    try {
      const response = await apiFetch(
        `${API_BASE_URL}/api/posts/${editingPost.id}`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: editFormData.title,
            description: editFormData.description,
            content: editFormData.content,
            hashtags: JSON.stringify(formattedHashtags),
            imageUrl: editFormData.imageUrl.trim(),
          }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "فشل تحديث المقال");
      }

      const updatedPost = await response.json();

      setPosts((prev) =>
        prev.map((p) =>
          p.id === editingPost.id ? { ...p, ...updatedPost } : p,
        ),
      );

      setEditingPost(null);
    } catch (error) {
      alert(`خطأ أثناء التعديل: ${getErrorMessage(error, "فشل تحديث المقال")}`);
    }
  };

  useEffect(() => {
    const cookieCheck = async () => {
      try {
        const response = await apiFetch(`${API_BASE_URL}/api/auth/me`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        } else {
          router.push("/login");
        }
      } catch (error) {
        console.error("Auth check failed:", error);
      }
    };

    cookieCheck();
  }, [router]);

  useEffect(() => {
    const findMyPosts = async () => {
      try {
        const response = await apiFetch(
          `${API_BASE_URL}/api/posts/my-posts`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
          },
        );

        if (!response.ok) {
          throw new Error("فشل جلب المقالات");
        }
        const data = await response.json();
        setPosts(data);
      } catch (error) {
        console.error(`Error: ${error}`);
      }
    };
    findMyPosts();
  }, [router]);

  // جلب بيانات الحساب (GET Profile) عند الانتقال لتبويب الإعدادات
  useEffect(() => {
    if (activeTab === "settings") {
      const fetchProfile = async () => {
        setIsLoadingProfile(true);
        try {
          const response = await apiFetch(
            `${API_BASE_URL}/api/users/profile`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include",
            },
          );

          if (response.ok) {
            const data = await response.json();
            setProfileData({
              name: data.name || "",
              email: data.email || "",
              specialization: data.specialization || "",
              bio: data.bio || "",
              selectedCategories: data.selectedCategories || [],
              portfolioUrl: data.portfolioUrl || "",
              userImage: data.userImage || "",
            });
          }
        } catch (error) {
          console.error("فشل جلب بيانات الحساب:", error);
        } finally {
          setIsLoadingProfile(false);
        }
      };

      fetchProfile();
    }
  }, [activeTab]);

  const handleLogOut = async () => {
    try {
      localStorage.removeItem("token");
      const response = await apiFetch(`${API_BASE_URL}/api/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        window.location.href = "/";
      }
    } catch (error) {
      alert(error);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#f4f4f4] font-thamaniyah text-[#1a1a1a] font-sans"
    >
      {/* المحتوى الرئيسي - Main Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8">
        {/* القائمة الجانبية - Sidebar Navigation */}
        <aside className="w-full md:w-64 space-y-6">
          {/* شعار المنصة ورابط الرئيسية */}
          <div className="bg-white rounded-2xl p-4 border border-gray-100 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-9 h-9 bg-black rounded-lg flex items-center justify-center text-white font-bold text-xl">
                ق
              </div>
              <span className="font-semibold text-lg tracking-tight">
                قَبَسْ
              </span>
            </Link>
            <Link
              href="/"
              title="العودة للرئيسية"
              className="p-2 text-gray-500 hover:text-black rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Home size={18} />
            </Link>
          </div>

          {/* روابط التنقل الرئيسية */}
          <div className="space-y-1.5">
            <button
              onClick={() => setActiveTab("my-posts")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                activeTab === "my-posts"
                  ? "bg-black text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              <BookOpen size={18} />
              <span>مقالاتي</span>
            </button>

            <button
              onClick={() => setActiveTab("create")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                activeTab === "create"
                  ? "bg-black text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              <PenTool size={18} />
              <span>نشر مقالة جديدة</span>
            </button>

            <button
              onClick={() => router.push("/posts")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                activeTab === "explore"
                  ? "bg-black text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              <Compass size={18} />
              <span>تصفح المقالات</span>
            </button>
          </div>

          {/* لوحة الأدمن - تظهر فقط عندما تكون role = admin */}
          {user?.role === "admin" && (
            <div className="pt-4 border-t border-gray-200/80 space-y-1.5">
              <p className="px-4 text-[11px] font-bold text-gray-400 mb-2">
                لوحة الإدارة
              </p>

              <button
                onClick={() => setActiveTab("admin-users")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                  ["admin-users", "admin-posts", "admin-pending"].includes(
                    activeTab,
                  )
                    ? "bg-black text-white shadow-sm"
                    : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
              >
                <ShieldCheck size={18} />
                <span>لوحة الأدمن</span>
              </button>
            </div>
          )}

          {/* خيارات الحساب والخروج */}
          <div className="pt-4 border-t border-gray-200/80 space-y-1.5">
            <button
              onClick={() => setActiveTab("settings")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                activeTab === "settings"
                  ? "bg-black text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              <Settings size={18} />
              <span>إعدادات الحساب</span>
            </button>

            <button
              onClick={handleLogOut}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
            >
              <LogOut size={18} />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </aside>

        {/* منطقة عرض المحتوى - Content Area */}
        <main className="flex-1 space-y-6">
          {/* رسالة الترحيب بالمستخدم */}
          {user && (
            <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold">مرحباً بك في قبس! 👋</h1>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100">
            {/* تبويب: مقالاتي */}
            {activeTab === "my-posts" && (
              <div>
                <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
                  <h2 className="text-xl font-bold">مقالاتي المكتوبة</h2>

                  <button
                    onClick={() => setActiveTab("create")}
                    className="flex items-center gap-1.5 bg-black text-white px-4 py-2 rounded-xl text-sm hover:bg-gray-800 transition-colors cursor-pointer"
                  >
                    <Plus size={16} />
                    <span>كتابة مقال</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {posts.map((post) => (
                    <div
                      key={post.id}
                      className="border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow"
                    >
                      <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center text-xs text-gray-500">
                        <span className="bg-black text-white px-2 py-0.5 rounded text-[10px]">
                          {post.hashtags && post.hashtags.length > 0
                            ? post.hashtags[0]
                            : "عام"}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            post.status === "APPROVED"
                              ? "bg-green-100 text-green-700"
                              : post.status === "REJECTED"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {post.status === "APPROVED"
                            ? "موثّق"
                            : post.status === "REJECTED"
                              ? "مرفوض"
                              : "قيد التحقق"}
                        </span>

                        <Link
                          href={`/posts/${post.id}`}
                          className="text-xs text-gray-500  "
                        >
                          <p className="text-blue-700 transition-all duration-75 hover:text-blue-700/80 ">
                            {post.status === "REJECTED"
                              ? "معاينة للمقالة"
                              : "اذهب للمقالة"}
                          </p>
                        </Link>
                      </div>

                      <div className="p-5">
                        <h3 className="font-bold text-lg mb-2 line-clamp-2">
                          {post.title}
                        </h3>

                        <p className="text-xs text-gray-500 mb-4">
                          وقت القراءة: {post.readTime || 0} دقائق
                        </p>

                        <div className="flex gap-2 border-t border-gray-100 pt-3">
                          <button
                            onClick={() => handleOpenEditModal(post)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 border border-gray-300 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors cursor-pointer"
                          >
                            <Edit3 size={14} /> تعديل
                          </button>

                          <button
                            title="حذف المقال"
                            className="flex items-center justify-center p-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                            onClick={() => handleDelete(post.id)}
                          >
                            <XCircle size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* تبويب: نشر مقالة */}
            {activeTab === "create" && (
              <div>
                <h2 className="text-xl font-bold mb-6 border-b border-gray-100 pb-4">
                  نشر مقالة جديدة
                </h2>

                <form className="space-y-4" onSubmit={handleSubmit}>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      عنوان المقال <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      required
                      placeholder="أدخل عنوان المقال هنا..."
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      وصف قصير للمقال (Description)
                    </label>
                    <input
                      type="text"
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      placeholder="ملخص وجيز يظهر في بطاقة المقال..."
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5"
                    />
                  </div>

                  <ImageUploader
                    variant="cover"
                    folder={IMAGE_UPLOAD_FOLDERS.cover}
                    value={formData.imageUrl}
                    onChange={(url) =>
                      setFormData((prev) => ({ ...prev, imageUrl: url }))
                    }
                    onUploadingChange={setIsUploadingCover}
                    label="صورة الغلاف"
                    hint="ارفع صورة من جهازك (JPG أو PNG أو WebP — حتى 10 ميجابايت)."
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      الوسوم (Hashtags)
                    </label>
                    <input
                      type="text"
                      name="hashtags"
                      value={formData.hashtags}
                      onChange={handleChange}
                      placeholder="لسانيات, برمجة, ذكاء_اصطناعي (افصل بينها بفصلة)"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      محتوى المقال <span className="text-red-500">*</span>
                    </label>
                    <MarkdownEditor
                      rows={8}
                      name="content"
                      value={formData.content}
                      onChange={(v) =>
                        setFormData((prev) => ({ ...prev, content: v }))
                      }
                      onUploadingChange={setIsUploadingInlineImage}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isUploadingCover || isUploadingInlineImage}
                    className="bg-black text-white px-6 py-2.5 rounded-xl font-medium text-sm hover:bg-gray-800 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isUploadingCover || isUploadingInlineImage
                      ? "جارٍ رفع الصورة..."
                      : "نشر المقال الآن"}
                  </button>
                </form>
              </div>
            )}

            {/* تبويب: إعدادات الحساب وعرض البيانات */}
            {activeTab === "settings" && (
              <div className="space-y-8 max-w-xl">
                {/* ===== قسم عرض البيانات الحالية (GET) ===== */}
                <div className="bg-gray-50 border border-gray-200/70 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-200/80">
                    <h3 className="text-base font-bold text-gray-900">
                      بيانات الحساب الحالية
                    </h3>
                    <span className="text-xs px-2.5 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                      نشط
                    </span>
                  </div>

                  {isLoadingProfile ? (
                    <p className="text-sm text-gray-500">
                      جاري تحميل البيانات...
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {/* الهيدر: الصورة + الاسم والتخصص */}
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 flex-shrink-0 border border-gray-300 flex items-center justify-center">
                          {me?.userImage ? (
                            <img
                              src={me.userImage}
                              alt={me.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <UserIcon className="text-gray-400" size={28} />
                          )}
                        </div>

                        <div>
                          <h4 className="text-base font-bold text-gray-900">
                            {me?.name || "Undefiened"}
                          </h4>
                          <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                            <Briefcase size={12} />
                            <span>
                              {me?.specialization || "لم يتم تحديد التخصص"}
                            </span>
                          </p>
                          {profileData.email && (
                            <p className="text-xs text-gray-400 flex items-center gap-1.5 mt-0.5">
                              <Mail size={12} />
                              <span>{me?.email}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Bio */}
                      <div>
                        <span className="text-xs text-gray-400 block mb-1 font-medium">
                          النبذة الشخصية
                        </span>
                        <p className="text-xs text-gray-700 bg-white p-3 rounded-xl border border-gray-100 leading-relaxed">
                          {me?.bio || "لا توجد نبذة شخصية مضافة حالياً."}
                        </p>
                      </div>

                      {/* Portfolio URL */}
                      <div>
                        <span className="text-xs text-gray-400 block mb-1 font-medium">
                          معرض الأعمال
                        </span>
                        {me?.portfolioUrl ? (
                          <a
                            href={profileData.portfolioUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:underline flex items-center gap-1 break-all"
                          >
                            <Globe size={12} />
                            <span>{me?.portfolioUrl}</span>
                          </a>
                        ) : (
                          <p className="text-xs text-gray-500">غير محدد</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* ===== نموذج تعديل الحساب ===== */}
                <div>
                  <h2 className="text-xl font-bold mb-6 border-b border-gray-100 pb-4">
                    تعديل معلومات الحساب
                  </h2>

                  <form
                    className="space-y-4 max-w-lg"
                    onSubmit={async (e) => {
                      e.preventDefault();

                      if (isUploadingProfile) {
                        alert(
                          "انتظر حتى يكتمل رفع الصورة الشخصية قبل حفظ التغييرات.",
                        );
                        return;
                      }

                      try {
                        const response = await apiFetch(
                          `${API_BASE_URL}/api/users/profile`,
                          {
                            method: "PUT",
                            credentials: "include",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              name: profileData.name,
                              specialization: profileData.specialization,
                              bio: profileData.bio,
                              portfolioUrl: profileData.portfolioUrl,
                              userImage: profileData.userImage.trim(),
                            }),
                          },
                        );

                        if (!response.ok) {
                          const errorData = await response.json();
                          throw new Error(
                            errorData.error || "فشل تحديث البيانات الشخصية",
                          );
                        }

                        const payload = await response.json();
                        const updatedUser = payload.user ?? payload;

                        alert("تم تحديث الملف الشخصي بنجاح!");

                        setMe((prev) =>
                          prev ? { ...prev, ...updatedUser } : updatedUser,
                        );
                        setProfileData((prev) => ({
                          ...prev,
                          ...updatedUser,
                          userImage:
                            updatedUser.userImage ?? prev.userImage ?? "",
                        }));
                        setUser((prev) =>
                          prev ? { ...prev, ...updatedUser } : prev,
                        );
                      } catch (error) {
                        alert(
                          `خطأ أثناء التحديث: ${getErrorMessage(
                            error,
                            "فشل تحديث البيانات الشخصية",
                          )}`,
                        );
                      }
                    }}
                  >
                    {/* صورة البروفايل (رفع مباشر إلى Cloudinary) */}
                    <ImageUploader
                      variant="avatar"
                      folder={IMAGE_UPLOAD_FOLDERS.profile}
                      value={profileData.userImage}
                      onChange={(url) => {
                        setProfileData((prev) => ({ ...prev, userImage: url }));
                        setMe((prev) =>
                          prev ? { ...prev, userImage: url } : prev,
                        );
                      }}
                      onUploadingChange={setIsUploadingProfile}
                      label="الصورة الشخصية"
                      hint="ارفع صورة من جهازك (JPG أو PNG أو WebP — حتى 10 ميجابايت)."
                    />

                    {/* الاسم الكامل */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        الاسم الكامل <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={profileData.name}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            name: e.target.value,
                          })
                        }
                        placeholder="أدخل اسمك الكامل..."
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5"
                      />
                    </div>

                    {/* التخصص */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        التخصص / المسمى الوظيفي
                      </label>
                      <input
                        type="text"
                        value={profileData.specialization}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            specialization: e.target.value,
                          })
                        }
                        placeholder="مثال: كاتب محتوى / مطور ويب..."
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5"
                      />
                    </div>

                    {/* الوصف القصير (Bio) */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        الوصف القصير (Bio)
                      </label>

                      <textarea
                        rows={3}
                        value={profileData.bio}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            bio: e.target.value,
                          })
                        }
                        placeholder="أدخل نبذة قصيرة عنك..."
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5 resize-none"
                      />
                    </div>

                    {/* رابط معرض الأعمال (Portfolio) */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        رابط موقعك / معرض أعمالك
                      </label>
                      <input
                        type="url"
                        value={profileData.portfolioUrl}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            portfolioUrl: e.target.value,
                          })
                        }
                        placeholder="https://example.com"
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isUploadingProfile}
                      className="bg-black text-white px-6 py-2.5 rounded-xl font-medium text-sm hover:bg-gray-800 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isUploadingProfile ? "جارٍ رفع الصورة..." : "حفظ التغييرات"}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* نافذة التعديل المنبثقة - Edit Post Modal */}
      {editingPost && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <h3 className="text-xl font-bold">تعديل المقال</h3>
              <button
                onClick={() => setEditingPost(null)}
                className="text-gray-400 hover:text-black p-1 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdatePost} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  عنوان المقال <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editFormData.title}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, title: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  الوصف القصير (Description)
                </label>
                <input
                  type="text"
                  value={editFormData.description}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5"
                />
              </div>

              <ImageUploader
                variant="cover"
                folder={IMAGE_UPLOAD_FOLDERS.cover}
                value={editFormData.imageUrl}
                onChange={(url) =>
                  setEditFormData((prev) => ({ ...prev, imageUrl: url }))
                }
                onUploadingChange={setIsUploadingEditCover}
                label="صورة الغلاف"
                hint="ارفع صورة جديدة أو أزل الحالية، ثم احفظ التعديلات."
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  الوسوم (Hashtags)
                </label>
                <input
                  type="text"
                  value={editFormData.hashtags}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      hashtags: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black/5"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  محتوى المقال <span className="text-red-500">*</span>
                </label>
                <MarkdownEditor
                  rows={6}
                  value={editFormData.content}
                  onChange={(v) =>
                    setEditFormData({
                      ...editFormData,
                      content: v,
                    })
                  }
                  onUploadingChange={setIsUploadingEditInlineImage}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="px-5 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isUploadingEditCover || isUploadingEditInlineImage}
                  className="bg-black text-white px-6 py-2 rounded-xl text-sm font-medium hover:bg-gray-800 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUploadingEditCover || isUploadingEditInlineImage
                    ? "جارٍ رفع الصورة..."
                    : "حفظ التغييرات"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
