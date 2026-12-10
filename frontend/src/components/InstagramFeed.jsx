import { useState, useEffect, useRef } from 'react';
import { m } from 'framer-motion';
import { FiInstagram } from 'react-icons/fi';
import { FaFacebook } from 'react-icons/fa';

/**
 * InstagramFeed - Social proof section (Facebook & Instagram Posts)
 */

const socialPosts = [
  { 
    id: 1, 
    type: 'facebook',
    embedUrl: 'https://www.facebook.com/plugins/post.php?href=https%3A%2F%2Fwww.facebook.com%2Fvybe.bd911%2Fposts%2Fpfbid02gmUgvdR1ibqQyL3n4a8r6CzfZHjAvNbYWGHuLDBqBj1mBAWpKpMsfcx6eVdeGijDl&show_text=true&width=500',
    postUrl: 'https://www.facebook.com/vybe.bd911/posts/pfbid02gmUgvdR1ibqQyL3n4a8r6CzfZHjAvNbYWGHuLDBqBj1mBAWpKpMsfcx6eVdeGijDl'
  },
  { 
    id: 2, 
    type: 'facebook',
    embedUrl: 'https://www.facebook.com/plugins/post.php?href=https%3A%2F%2Fwww.facebook.com%2Fvybe.bd911%2Fposts%2Fpfbid0kFdMQDy7QAQU8giUC5EA7MmLRWe62UPF9E3dV4bs9zjzMzRHb3W8UKMFEaxBTup9l&show_text=true&width=500',
    postUrl: 'https://www.facebook.com/vybe.bd911/posts/pfbid0kFdMQDy7QAQU8giUC5EA7MmLRWe62UPF9E3dV4bs9zjzMzRHb3W8UKMFEaxBTup9l'
  },
  { 
    id: 3, 
    type: 'facebook',
    embedUrl: 'https://www.facebook.com/plugins/post.php?href=https%3A%2F%2Fwww.facebook.com%2Fvybe.bd911%2Fposts%2Fpfbid0pjf3rmzVr8ByPrDkPZdw3Eooxb8ymVnQFRAgoqWS7LwPJ5LNEhGXrh6GVqP9mEaLl&show_text=true&width=500',
    postUrl: 'https://www.facebook.com/vybe.bd911/posts/pfbid0pjf3rmzVr8ByPrDkPZdw3Eooxb8ymVnQFRAgoqWS7LwPJ5LNEhGXrh6GVqP9mEaLl'
  },
  { 
    id: 4, 
    type: 'facebook',
    embedUrl: 'https://www.facebook.com/plugins/post.php?href=https%3A%2F%2Fwww.facebook.com%2Fvybe.bd911%2Fposts%2Fpfbid02n6ymnzLJibFC2YJt5aSfyegGrA9AeLcgNdA13GQ69JB3Fgi8ukEAe5i1NHZdVPU6l&show_text=true&width=500',
    postUrl: 'https://www.facebook.com/vybe.bd911/posts/pfbid02n6ymnzLJibFC2YJt5aSfyegGrA9AeLcgNdA13GQ69JB3Fgi8ukEAe5i1NHZdVPU6l'
  },
];

export default function InstagramFeed({ darkMode = false }) {
  const sectionRef = useRef(null);
  const [shouldLoadEmbeds, setShouldLoadEmbeds] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || shouldLoadEmbeds) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoadEmbeds(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoadEmbeds(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoadEmbeds]);

  return (
    <section
      ref={sectionRef}
      className={`py-12 sm:py-16 transition-colors duration-300 ${
      darkMode 
        ? 'bg-gradient-to-br from-moon-midnight/30 via-moon-space/30 to-moon-midnight/30' 
        : 'bg-white'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          className="text-center mb-8"
        >
          <h2 className={`text-2xl sm:text-3xl font-bold mb-2 ${
            darkMode ? 'text-white' : 'text-gray-900'
          }`}>
            Follow Us on <span className={darkMode ? 'text-pink-400' : 'text-pink-700'}>Instagram</span> & <span className={darkMode ? 'text-blue-400' : 'text-blue-700'}>Facebook</span>
          </h2>
          <div className="flex items-center justify-center gap-6 mt-3">
            <a
              href="https://www.instagram.com/vybe.bd/"
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center min-h-[44px] px-2 gap-2 font-medium transition ${
                darkMode ? 'text-pink-300 hover:text-pink-200' : 'text-pink-700 hover:text-pink-800'
              }`}
            >
              <FiInstagram className="w-5 h-5" />
              @vybe.bd
            </a>
            <a
              href="https://www.facebook.com/vybe.bd911/"
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center min-h-[44px] px-2 gap-2 font-medium transition ${
                darkMode ? 'text-blue-300 hover:text-blue-200' : 'text-blue-700 hover:text-blue-800'
              }`}
            >
              <FaFacebook className="w-5 h-5" />
              vybe.bd911
            </a>
          </div>
        </m.div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {socialPosts.map((post, index) => (
            <m.div
              key={post.id}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ delay: Math.min(index * 0.06, 0.24) }}
              className={`group relative rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden ${
                darkMode 
                  ? 'bg-moon-midnight/50 border border-moon-gold/20' 
                  : 'bg-white'
              }`}
            >
              {/* Facebook Embed */}
              <div className="w-full h-[400px] sm:h-[450px] overflow-hidden">
                {shouldLoadEmbeds ? (
                  <iframe
                    src={post.embedUrl}
                    title={`VYBE Facebook post ${post.id}`}
                    loading="lazy"
                    width="100%"
                    height="100%"
                    style={{ border: 'none', overflow: 'hidden' }}
                    allowFullScreen={true}
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                    className="w-full h-full"
                  />
                ) : (
                  <div
                    className={`w-full h-full animate-pulse ${darkMode ? 'bg-white/5' : 'bg-gray-100'}`}
                    aria-hidden="true"
                  />
                )}
              </div>
              
              {/* Hover Overlay with View on Facebook */}
              <a
                href={post.postUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-all duration-300 flex items-center justify-center opacity-0 hover:opacity-100"
              >
                <div className="bg-blue-600 text-white px-4 py-2 rounded-full flex items-center gap-2 transform translate-y-4 group-hover:translate-y-0 transition-transform">
                  <FaFacebook className="w-5 h-5" />
                  <span className="text-sm font-medium">View on Facebook</span>
                </div>
              </a>
            </m.div>
          ))}
        </div>
      </div>
    </section>
  );
}
