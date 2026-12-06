"use client";

import { API_BASE_URL, apiFetch } from "@/lib/api";
import ImageUploader from "@/app/components/main/upload/ImageUploader";
import {
  IMAGE_UPLOAD_FOLDERS,
  uploadImage,
} from "@/lib/upload";
import { getErrorMessage } from "@/lib/errors";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORIES = [
  "الأدب",
  "اللغويات",
  "الذكاء الاصطناعي",
  "تاريخ العلوم",
  "فلسفة",
  "التقنية",
  "الهندسة",
  "أكاديميك",
  "فنون وتصميمات",
  "نقد",
];

export default function RegisterForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    specialization: "",
    bio: "",
    selectedCategories: [] as string[],
    portfolioUrl: "",
    agreeTerms: false,
    agreeOriginality: false,
  });

  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleCategoryToggle = (category: string) => {
    setFormData((prev) => {
      const exists = prev.selectedCategories.includes(category);
      if (exists) {
        return {
          ...prev,
          selectedCategories: prev.selectedCategories.filter(
            (c) => c !== category,
          ),
        };
      } else {
        return {
          ...prev,
          selectedCategories: [...prev.selectedCategories, category],
        };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!formData.name.trim()) {
      setErrorMessage("يرجى إدخال اسم الكاتب الكامل.");
      return;
    }
    if (!formData.email.trim()) {
      setErrorMessage("يرجى إدخال البريد الإلكتروني.");
      return;
    }
    if (formData.password.length < 8) {
      setErrorMessage("يجب أن تكون كلمة المرور مكونة من 8 أحرف على الأقل.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("كلمتا المرور غير متطابقتين.");
      return;
    }
    if (!formData.specialization.trim()) {
      setErrorMessage("يرجى إدخال المسمى والتخصص الأكاديمي أو المهني.");
      return;
    }
    if (formData.selectedCategories.length === 0) {
      setErrorMessage("يرجى اختيار مجال كتابة واحد على الأقل.");
      return;
    }
    if (!formData.bio.trim()) {
      setErrorMessage("يرجى كتابة نبذة تعريفية مختصرة عن الكاتب.");
      return;
    }
    if (!formData.agreeTerms || !formData.agreeOriginality) {
      setErrorMessage("يرجى الموافقة على شروط النشر وميثاق الأصالة المعرفية.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiFetch(`${API_BASE_URL}/api/register`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          specialization: formData.specialization,
          bio: formData.bio,
          portfolioUrl: formData.portfolioUrl,
          selectedCategories: formData.selectedCategories,
          agreeTerms: formData.agreeTerms,
          agreeOriginality: formData.agreeOriginality,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        setErrorMessage(
          errorData?.error || "حدث خطأ أثناء التسجيل، يرجى المحاولة لاحقاً",
        );
        setIsSubmitting(false);
        return;
      }

      const data = await response.json().catch(() => null);
      const token: string | undefined = data?.token;

      // التسجيل يفتح جلسة تلقائياً، لذلك نستطيع رفع الصورة الشخصية الآن.
      if (token) {
        localStorage.setItem("token", token);
      }

      let imageWarning = "";

      if (profileImageFile && token) {
        try {
          const imageUrl = await uploadImage(
            profileImageFile,
            IMAGE_UPLOAD_FOLDERS.profile,
          );

          const profileResponse = await apiFetch(
            `${API_BASE_URL}/api/users/profile`,
            {
              method: "PUT",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ userImage: imageUrl }),
            },
          );

          if (!profileResponse.ok) {
            const profileError = await profileResponse.json().catch(() => null);
            throw new Error(
              profileError?.error ||
                profileError?.message ||
                "تعذر حفظ الصورة الشخصية.",
            );
          }
        } catch (imageError) {
          imageWarning = getErrorMessage(
            imageError,
            "تعذر رفع الصورة الشخصية. حاول لاحقاً.",
          );
        }
      }

      if (imageWarning) {
        alert(
          `تم إنشاء الحساب بنجاح، لكن ${imageWarning}\nيمكنك إضافة صورتك لاحقاً من إعدادات الحساب.`,
        );
      }

      window.location.href = token ? "/dashboard" : "/login";
    } catch (error) {
      console.error("Network or script error:", error);
      setErrorMessage(
        "تعذر الاتصال بالسيرفر. يرجى التحقق من اتصالك بالإنترنت.",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1300px] px-4 py-10 sm:px-6 sm:py-14 md:px-10 lg:px-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* FORM COLUMN */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-primary/10 bg-background p-6 shadow-sm sm:p-8 md:p-10">
            {/* Header */}
            <div className="mb-8 border-b border-primary/10 pb-6">
              <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-accent sm:text-sm">
                انضمام الكتّاب والباحثين
              </span>
              <h1 className="text-2xl font-bold text-primary sm:text-3xl md:text-4xl">
                إنشاء حساب كاتب جديد
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-dark/70 sm:text-sm">
                شارك خلاصة فكرك وبحوثك في منصة قبس، ووثق مقالاتك بصفحة كاتب
                مخصصة تظهر مع كل تدوينة.
              </p>
            </div>

            {/* Error banner */}
            <AnimatePresence>
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs font-medium text-red-600 sm:text-sm"
                >
                  <svg
                    className="h-5 w-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>{errorMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* SECTION 1: ACCOUNT DETAILS */}
              <div>
                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-primary sm:text-lg">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-light">
                    ١
                  </span>
                  <span>بيانات الحساب الشخصي</span>
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Full Name */}
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="name"
                      className="mb-1.5 block text-xs font-semibold text-primary sm:text-sm"
                    >
                      الاسم الكامل (كما سيظهر ككاتب للمقالات) *
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      placeholder="مثال: د. ريان القحطاني"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-dark placeholder:text-primary/40 focus:border-primary focus:bg-background focus:outline-none transition-all"
                    />
                  </div>

                  {/* Email */}
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="email"
                      className="mb-1.5 block text-xs font-semibold text-primary sm:text-sm"
                    >
                      البريد الإلكتروني *
                    </label>
                    <input
                      id="email"
                      type="email"
                      dir="ltr"
                      required
                      placeholder="author@example.com"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="w-full rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-left text-dark placeholder:text-primary/40 focus:border-primary focus:bg-background focus:outline-none transition-all"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label
                      htmlFor="password"
                      className="mb-1.5 block text-xs font-semibold text-primary sm:text-sm"
                    >
                      كلمة المرور *
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        required
                        dir="ltr"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            password: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-left text-dark placeholder:text-primary/40 focus:border-primary focus:bg-background focus:outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-primary/50 hover:text-primary transition-colors text-xs cursor-pointer"
                      >
                        {showPassword ? "إخفاء" : "إظهار"}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-1.5 block text-xs font-semibold text-primary sm:text-sm"
                    >
                      تأكيد كلمة المرور *
                    </label>
                    <div className="relative">
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        dir="ltr"
                        placeholder="••••••••"
                        value={formData.confirmPassword}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            confirmPassword: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-left text-dark placeholder:text-primary/40 focus:border-primary focus:bg-background focus:outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-primary/50 hover:text-primary transition-colors text-xs cursor-pointer"
                      >
                        {showConfirmPassword ? "إخفاء" : "إظهار"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: WRITER PROFILE DETAILS */}
              <div className="border-t border-primary/10 pt-6">
                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-primary sm:text-lg">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-light">
                    ٢
                  </span>
                  <span>ملف وهوية الكاتب (تفاصيل بطاقة المقال)</span>
                </h2>

                <div className="space-y-4">
                  {/* Specialization */}
                  <div>
                    <label
                      htmlFor="specialization"
                      className="mb-1.5 block text-xs font-semibold text-primary sm:text-sm"
                    >
                      المسمى والتخصص الأكاديمي أو المهني *
                    </label>
                    <input
                      id="specialization"
                      type="text"
                      required
                      placeholder="مثال: أستاذ اللسانيات المقارنة / باحث في معالجة اللغات الطبيعية / مترجم أدبي"
                      value={formData.specialization}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          specialization: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-dark placeholder:text-primary/40 focus:border-primary focus:bg-background focus:outline-none transition-all"
                    />
                  </div>

                  {/* Categories */}
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-primary sm:text-sm">
                      مجالات واهتمامات الكتابة (اختر ما يناسبك) *
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {CATEGORIES.map((cat) => {
                        const isSelected =
                          formData.selectedCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleCategoryToggle(cat)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                              isSelected
                                ? "bg-primary text-light shadow-xs"
                                : "border border-primary/15 bg-background text-primary/80 hover:border-primary/40 hover:bg-primary/5"
                            }`}
                          >
                            {isSelected ? `✓ ${cat}` : cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bio */}
                  <div>
                    <label
                      htmlFor="bio"
                      className="mb-1.5 block text-xs font-semibold text-primary sm:text-sm"
                    >
                      النبذة التعريفية (تظهر في صندوق الكاتب أسفل المقالات) *
                    </label>
                    <textarea
                      id="bio"
                      rows={3}
                      required
                      placeholder="اكتب سيرة موجزة تشمل اهتماماتك البحثية وإسهاماتك الفكرية..."
                      value={formData.bio}
                      onChange={(e) =>
                        setFormData({ ...formData, bio: e.target.value })
                      }
                      className="w-full rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-dark placeholder:text-primary/40 focus:border-primary focus:bg-background focus:outline-none transition-all resize-none"
                    />
                    <span className="text-[11px] text-primary/50">
                      موصى به: من 80 إلى 180 حرفاً.
                    </span>
                  </div>

                  {/* Portfolio / Website */}
                  <div>
                    <label
                      htmlFor="portfolioUrl"
                      className="mb-1.5 block text-xs font-semibold text-primary sm:text-sm"
                    >
                      رابط موقعك الشخصي أو عينة من أعمالك (اختياري)
                    </label>
                    <input
                      id="portfolioUrl"
                      type="url"
                      dir="ltr"
                      placeholder="https://yourwebsite.com or https://x.com/username"
                      value={formData.portfolioUrl}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          portfolioUrl: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-left text-dark placeholder:text-primary/40 focus:border-primary focus:bg-background focus:outline-none transition-all"
                    />
                  </div>

                  {/* Profile image upload */}
                  <ImageUploader
                    variant="avatar"
                    folder={IMAGE_UPLOAD_FOLDERS.profile}
                    autoUpload={false}
                    onFileSelected={setProfileImageFile}
                    onPreviewChange={setProfilePreview}
                    label="الصورة الشخصية (اختياري)"
                    hint="ارفع صورة من جهازك وستُحفظ في حسابك بعد إنشاء الحساب مباشرة."
                  />
                </div>
              </div>

              {/* SECTION 3: TERMS & COMMITMENT */}
              <div className="border-t border-primary/10 pt-6 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.agreeOriginality}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        agreeOriginality: e.target.checked,
                      })
                    }
                    className="mt-1 h-4 w-4 rounded border-primary/20 accent-primary"
                  />
                  <span className="text-xs leading-relaxed text-dark/80 sm:text-sm">
                    أقرّ بالالتزام بـ{" "}
                    <strong className="text-primary font-bold">
                      ميثاق الأصالة المعرفية
                    </strong>{" "}
                    لقبس؛ بأن تكون المقالات خالية من التوليد الآلي غير المحرر،
                    وموثقة بالمراجع والمصادر الرصينة.
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.agreeTerms}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        agreeTerms: e.target.checked,
                      })
                    }
                    className="mt-1 h-4 w-4 rounded border-primary/20 accent-primary"
                  />
                  <span className="text-xs leading-relaxed text-dark/80 sm:text-sm">
                    أوافق على{" "}
                    <Link
                      href="/terms"
                      className="text-primary underline hover:text-accent font-semibold"
                    >
                      شروط النشر
                    </Link>{" "}
                    و{" "}
                    <Link
                      href="/privacy"
                      className="text-primary underline hover:text-accent font-semibold"
                    >
                      سياسة الخصوصية
                    </Link>{" "}
                    لمنصة قبس.
                  </span>
                </label>
              </div>

              {/* SUBMIT BUTTON */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-primary py-4 text-center text-sm font-bold text-light shadow-lg transition-all duration-200 hover:bg-accent hover:shadow-xl active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed sm:text-base cursor-pointer"
                >
                  {isSubmitting ? "جارٍ تسجيل الحساب..." : "إنشاء حساب الكاتب"}
                </button>
              </div>

              {/* LOGIN LINK */}
              <div className="text-center pt-2">
                <p className="text-xs text-primary/70 sm:text-sm">
                  لديك حساب كاتب بالفعل؟{" "}
                  <Link
                    href="/login"
                    className="font-bold text-primary underline hover:text-accent transition-colors"
                  >
                    تسجيل الدخول
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </div>

        {/* PREVIEW & INFO COLUMN */}
        <div className="space-y-6 lg:col-span-5">
          {/* Live Preview Card */}
          <div className="rounded-2xl border border-primary/10 bg-primary/5 p-6 shadow-sm sm:p-7">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-accent">
                معاينة حية
              </span>
              <span className="rounded-md bg-accent/20 px-2 py-0.5 text-[11px] font-semibold text-primary">
                بطاقتك في المقال
              </span>
            </div>

            <p className="mb-4 text-xs text-primary/60">
              هكذا سيظهر اسمك ومسماك وسيرتك للقراء في أسفل كل مقالة تنشرها عبر
              قبس:
            </p>

            {/* Author box mockup */}
            <div className="rounded-xl border border-primary/10 bg-background p-5 shadow-xs">
              <div className="flex items-center gap-3.5">
                <div className="relative flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-primary text-light font-bold text-lg shadow-sm">
                  {profilePreview ? (
                    <img
                      src={profilePreview}
                      alt={formData.name || "صورة الكاتب"}
                      className="h-full w-full object-cover"
                    />
                  ) : formData.name ? (
                    formData.name.charAt(0)
                  ) : (
                    <Image
                      src="/whiteQabas1.png"
                      alt="قبس"
                      width={40}
                      height={40}
                      className="h-8 w-8 object-contain p-1"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-bold text-primary">
                    {formData.name || "اسم الكاتب / الباحث"}
                  </h3>
                  <p className="truncate text-xs font-medium text-primary/60">
                    {formData.specialization || "المسمى والتخصص الأكاديمي"}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-dark/80">
                {formData.bio ||
                  "النبذة التعريفية التي تلخص مسيرتك واهتماماتك البحثية ستظهر هنا لتمنح القارئ خلفية موثوقة عن كاتب المقال."}
              </p>

              {formData.selectedCategories.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-primary/5 pt-3">
                  {formData.selectedCategories.map((c) => (
                    <span
                      key={c}
                      className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Publishing Steps info box */}
          <div className="rounded-2xl border border-primary/10 bg-background p-6 shadow-sm sm:p-7">
            <h3 className="mb-3 text-base font-bold text-primary sm:text-lg">
              مراحل النشر في قبس
            </h3>

            <ol className="space-y-3.5 text-xs text-dark/80 sm:text-sm">
              <li className="flex items-start gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-bold text-primary">
                  ١
                </span>
                <div>
                  <strong className="text-primary">إعداد المسودة:</strong> كتابة
                  المقال بتنسيق Markdown مع الحرص على المصادر والمراجع.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-bold text-primary">
                  ٢
                </span>
                <div>
                  <strong className="text-primary">المراجعة والتمحيص:</strong>{" "}
                  يقوم فريق التحرير بمراجعة المحتوى واللغة والتحقق من التوثيق.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-bold text-primary">
                  ٣
                </span>
                <div>
                  <strong className="text-primary">الاعتماد والنشر:</strong> نشر
                  المقال رسمياً وربطه بملف الكاتب ومشاركته مع مجتمع قبس.
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
