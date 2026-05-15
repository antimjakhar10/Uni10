const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "dhnxsmq0v";

/**
 * Check if a URL is a Cloudinary URL
 */
function isCloudinaryUrl(url: string): boolean {
  return url.includes("cloudinary.com") || url.includes("res.cloudinary.com");
}

/**
 * Extract the public ID from a Cloudinary URL
 */
function getPublicId(url: string): string {
  // Handle various Cloudinary URL formats
  const patterns = [
    /\/v\d+\/(.+?)(?:\.[a-z]+)?$/,
    /\/upload\/(.+?)(?:\.[a-z]+)?$/,
    /\/image\/upload\/(.+?)(?:\.[a-z]+)?$/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      // Remove any existing transformations
      return match[1].split(/\/v\d+\//)[0];
    }
  }

  // Fallback: extract from URL path
  const parts = url.split("/");
  const uploadIndex = parts.indexOf("upload");
  if (uploadIndex !== -1 && uploadIndex + 1 < parts.length) {
    let publicId = parts.slice(uploadIndex + 1).join("/");
    // Remove file extension
    publicId = publicId.replace(/\.[a-z]+$/i, "");
    return publicId;
  }

  return url;
}

/**
 * Build a Cloudinary URL with transformations
 */
function buildCloudinaryUrl(
  publicId: string,
  transformations: string = ""
): string {
  const baseUrl = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload`;
  return transformations
    ? `${baseUrl}/${transformations}/${publicId}`
    : `${baseUrl}/${publicId}`;
}

/**
 * Apply transformations to an existing Cloudinary URL
 */
function applyTransformations(url: string, transformations: string): string {
  if (!isCloudinaryUrl(url)) {
    return url;
  }

  const publicId = getPublicId(url);
  return buildCloudinaryUrl(publicId, transformations);
}

/**
 * Cloudinary URL optimizer
 */
export const cloudinary = {
  /**
   * Optimize image for product card (400x400, WebP, auto quality)
   */
  productCard(url: string): string {
    if (!isCloudinaryUrl(url)) return url;
    return applyTransformations(url, "f_auto,q_auto,w_400,h_400,c_fill");
  },

  /**
   * Optimize image for hero/slider (1400px wide, WebP, auto quality)
   */
  hero(url: string): string {
    if (!isCloudinaryUrl(url)) return url;
    return applyTransformations(url, "f_auto,q_auto,w_1400,c_limit");
  },

  /**
   * Optimize image for thumbnail (200x200, WebP, auto quality)
   */
  thumbnail(url: string): string {
    if (!isCloudinaryUrl(url)) return url;
    return applyTransformations(url, "f_auto,q_auto,w_200,h_200,c_fill");
  },

  /**
   * Optimize image for gallery (800x800, WebP, auto quality)
   */
  gallery(url: string): string {
    if (!isCloudinaryUrl(url)) return url;
    return applyTransformations(url, "f_auto,q_auto,w_800,h_800,c_fill");
  },

  /**
   * Optimize image for mobile (smaller, WebP, auto quality)
   */
  mobile(url: string): string {
    if (!isCloudinaryUrl(url)) return url;
    return applyTransformations(url, "f_auto,q_auto,w_600,c_limit");
  },
};

/**
 * Generic Cloudinary URL builder with custom transformations
 */
export function cloudinaryUrl(
  url: string,
  options: {
    width?: number;
    height?: number;
    quality?: number;
    format?: "auto" | "webp" | "jpg" | "png";
    crop?: "fill" | "fit" | "limit" | "pad" | "scale";
  } = {}
): string {
  if (!isCloudinaryUrl(url)) return url;

  const { width, height, quality = "auto", format = "auto", crop = "fill" } = options;
  
  const transformations: string[] = [];
  
  if (format === "auto") {
    transformations.push("f_auto");
  } else {
    transformations.push(`f_${format}`);
  }
  
  if (quality === "auto") {
    transformations.push("q_auto");
  } else {
    transformations.push(`q_${quality}`);
  }
  
  if (width) transformations.push(`w_${width}`);
  if (height) transformations.push(`h_${height}`);
  if (crop) transformations.push(`c_${crop}`);
  
  return applyTransformations(url, transformations.join(","));
}

/**
 * Generate srcset for responsive images
 */
export function cloudinarySrcSet(
  url: string,
  sizes: number[],
  options: {
    height?: number;
    quality?: number;
    format?: "auto" | "webp" | "jpg" | "png";
    crop?: "fill" | "fit" | "limit" | "pad" | "scale";
  } = {}
): string {
  if (!isCloudinaryUrl(url)) return url;

  return sizes
    .map((size) => {
      const optimized = cloudinaryUrl(url, { ...options, width: size });
      return `${optimized} ${size}w`;
    })
    .join(", ");
}
