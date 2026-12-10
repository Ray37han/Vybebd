export function optimizeCloudinaryUrl(url, width = 500) {
  if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) {
    return url;
  }
  if (url.includes('/upload/f_auto') || url.includes('f_auto')) {
    return url;
  }
  return url.replace(
    '/image/upload/',
    `/image/upload/f_auto,q_auto,w_${width},c_limit/`
  );
}
