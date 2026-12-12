const SIZE_MAP = {
  thumbnail: 240,
  medium: 540,
  large: 1000,
  full: 1600,
};

export function optimizeCloudinaryUrl(url, width = 500) {
  if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) {
    return url;
  }
  if (url.includes('/upload/f_auto') || url.includes('f_auto')) {
    return url;
  }
  const resolvedWidth =
    typeof width === 'number' && Number.isFinite(width) && width > 0
      ? Math.round(width)
      : SIZE_MAP[String(width).toLowerCase()] || 500;

  return url.replace(
    '/image/upload/',
    `/image/upload/f_auto,q_auto,w_${resolvedWidth},c_limit/`
  );
}
