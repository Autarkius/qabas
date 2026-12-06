import type { Metadata } from "next";
import { API_BASE_URL } from "@/lib/api";
import {
  SITE_DESCRIPTION,
  SITE_LOCALE,
  SITE_NAME,
  SITE_OG_IMAGE,
  SITE_OG_IMAGE_HEIGHT,
  SITE_OG_IMAGE_WIDTH,
} from "@/lib/site";
import PostDetails from "./PostDetails";

interface PostPageProps {
  params: Promise<{
    id: string;
  }>;
}

interface PostMetadataSource {
  title?: string;
  description?: string | null;
  content?: string;
  hashtags?: string[] | null;
  imageUrl?: string | null;
  createdAt?: string;
  updatedAt?: string | null;
  author?: {
    name?: string | null;
  } | null;
}

async function getPostForMetadata(
  postId: string,
): Promise<PostMetadataSource | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/posts/${encodeURIComponent(postId)}`,
      {
        cache: "no-store",
        headers: { Accept: "application/json" },
      },
    );

    if (!response.ok) return null;

    return (await response.json()) as PostMetadataSource;
  } catch (error) {
    console.error("خطأ أثناء جلب بيانات مشاركة المقال:", error);
    return null;
  }
}

function buildDescription(post: PostMetadataSource): string {
  const description = post.description?.trim();
  if (description) return description;

  const plainContent = (post.content || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!plainContent) return SITE_DESCRIPTION;

  return plainContent.length > 160
    ? `${plainContent.slice(0, 160).trim()}…`
    : plainContent;
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { id } = await params;
  const post = await getPostForMetadata(id);

  if (!post?.title?.trim()) {
    return {
      title: "المقال غير موجود",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = post.title.trim();
  const description = buildDescription(post);
  const canonical = `/posts/${encodeURIComponent(id)}`;
  const image = post.imageUrl?.trim() || SITE_OG_IMAGE;
  const hasCoverImage = Boolean(post.imageUrl?.trim());

  return {
    title,
    description,
    keywords: post.hashtags?.filter(Boolean) ?? undefined,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "article",
      locale: SITE_LOCALE,
      url: canonical,
      siteName: SITE_NAME,
      title,
      description,
      images: [
        hasCoverImage
          ? {
              url: image,
              alt: title,
            }
          : {
              url: image,
              width: SITE_OG_IMAGE_WIDTH,
              height: SITE_OG_IMAGE_HEIGHT,
              alt: title,
            },
      ],
      publishedTime: post.createdAt,
      modifiedTime: post.updatedAt || post.createdAt,
      authors: post.author?.name ? [post.author.name] : undefined,
      tags: post.hashtags?.filter(Boolean) ?? undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [
        {
          url: image,
          alt: title,
        },
      ],
    },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { id } = await params;

  return <PostDetails postId={id} />;
}
