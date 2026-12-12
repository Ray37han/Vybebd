import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';

/**
 * ProtectedImage - Protects catalog & product images from right-click, drag, and save
 * while guaranteeing zero overflow inside aspect-ratio containers (including Safari).
 */
const ProtectedImage = ({
  src,
  alt = '',
  className = '',
  style = {},
  showWatermark = false,
  watermarkText = '© VYBE',
  onContextMenu,
  loading = 'lazy',
  objectFit = 'cover',
}) => {
  const [imageError, setImageError] = useState(false);
  const imageRef = useRef(null);

  useEffect(() => {
    setImageError(false);
  }, [src]);

  useEffect(() => {
    const img = imageRef.current;
    if (!img) return;
    img.draggable = false;
    img.setAttribute('oncontextmenu', 'return false');
    img.setAttribute('ondragstart', 'return false');
  }, []);

  const handleContextMenu = (e) => {
    e.preventDefault();
    if (onContextMenu) onContextMenu(e);
    return false;
  };

  const handleDragStart = (e) => {
    e.preventDefault();
    return false;
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
  };

  if (!src || imageError) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-muted-bg text-ink-muted font-mono text-[11px] uppercase tracking-wider ${className}`}
        style={style}
      >
        <span>Image Unavailable</span>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={style}
      onContextMenu={handleContextMenu}
      onDragStart={handleDragStart}
    >
      <img
        ref={imageRef}
        src={optimizeCloudinaryUrl(src, 800)}
        alt={alt}
        className={`block w-full h-full ${className}`}
        loading={loading}
        decoding="async"
        onError={() => setImageError(true)}
        onContextMenu={handleContextMenu}
        onDragStart={handleDragStart}
        onMouseDown={handleMouseDown}
        style={{
          userSelect: 'none',
          WebkitUserSelect: 'none',
          pointerEvents: 'none',
          objectFit,
        }}
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1] bg-transparent"
        onContextMenu={handleContextMenu}
        onDragStart={handleDragStart}
        onMouseDown={handleMouseDown}
      />

      {showWatermark && (
        <div
          aria-hidden="true"
          className="absolute bottom-2.5 right-2.5 z-[2] pointer-events-none select-none font-mono text-[11px] font-bold text-white/60 drop-shadow"
        >
          {watermarkText}
        </div>
      )}
    </div>
  );
};

ProtectedImage.propTypes = {
  src: PropTypes.string,
  alt: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.object,
  showWatermark: PropTypes.bool,
  watermarkText: PropTypes.string,
  onContextMenu: PropTypes.func,
  loading: PropTypes.oneOf(['lazy', 'eager']),
  objectFit: PropTypes.oneOf(['cover', 'contain', 'fill', 'none', 'scale-down']),
};

export default ProtectedImage;
