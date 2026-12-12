// Framer Motion Luxury Layer: Logo Loader coordination, Page Transition Curtain & Spring Back-to-Top
const overlayRootEl = document.getElementById('framerOverlayRoot');

async function initFramerMotionLayer() {
  if (!overlayRootEl) return;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  try {
    const [ReactMod, ReactDOMClient, FramerMotion] = await Promise.all([
      import('https://esm.sh/react@18.3.1'),
      import('https://esm.sh/react-dom@18.3.1/client'),
      import('https://esm.sh/framer-motion@11.15.0')
    ]);

    const React = ReactMod.default;
    const { useState, useEffect, createElement: h } = React;
    const { createRoot } = ReactDOMClient;
    const { motion, AnimatePresence } = FramerMotion;

    function LuxuryMotionApp() {
      const [transitioning, setTransitioning] = useState(false);
      const [showTop, setShowTop] = useState(false);

      useEffect(() => {
        const onScroll = () => setShowTop(window.scrollY > 480);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        // Register Framer Motion page transition handler globally
        window.__klyroFramerTransition = (targetSelector) => {
          setTransitioning(true);
          setTimeout(() => {
            const target = document.querySelector(targetSelector);
            if (target) {
              target.scrollIntoView({ behavior: 'auto', block: 'start' });
            }
          }, 260);
          setTimeout(() => {
            setTransitioning(false);
          }, 560);
        };

        // Coordinate luxury loader dismissal with Framer Motion
        window.__klyroFramerReady = true;
        const staticLoader = document.getElementById('luxuryLoader');
        if (staticLoader && !staticLoader.classList.contains('is-done')) {
          setTimeout(() => {
            staticLoader.classList.add('is-done');
            document.body.classList.remove('is-loading');
            window.dispatchEvent(new CustomEvent('klyro:loader-done'));
          }, 950);
        }

        return () => {
          window.removeEventListener('scroll', onScroll);
          delete window.__klyroFramerTransition;
        };
      }, []);

      return h(
        React.Fragment,
        null,
        h(
          AnimatePresence,
          null,
          transitioning &&
            h(
              motion.div,
              {
                key: 'framer-curtain',
                initial: { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0.96 },
                animate: { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 },
                exit: { clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.96 },
                transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
                style: {
                  position: 'fixed',
                  inset: 0,
                  zIndex: 110,
                  background: 'radial-gradient(circle at center, #18130a 0%, #050507 78%)',
                  borderTop: '2px solid #d4af37',
                  borderBottom: '2px solid #d4af37',
                  display: 'grid',
                  placeItems: 'center',
                  pointerEvents: 'none'
                }
              },
              h(
                motion.div,
                {
                  initial: { scale: 0.86, opacity: 0 },
                  animate: { scale: 1, opacity: 1 },
                  exit: { scale: 1.08, opacity: 0 },
                  transition: { duration: 0.24 },
                  className: 'curtain-emblem'
                },
                h('span', null, 'K'),
                h('small', null, 'KLYRO')
              )
            )
        ),
        h(
          AnimatePresence,
          null,
          showTop &&
            h(
              motion.button,
              {
                key: 'framer-top-pill',
                type: 'button',
                className: 'framer-top-pill',
                initial: { opacity: 0, y: 20, scale: 0.9 },
                animate: { opacity: 1, y: 0, scale: 1 },
                exit: { opacity: 0, y: 20, scale: 0.9 },
                whileHover: { scale: 1.06, boxShadow: '0 0 24px rgba(212,175,55,0.45)' },
                whileTap: { scale: 0.94 },
                transition: { type: 'spring', stiffness: 360, damping: 24 },
                onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
                'aria-label': 'Scroll back to top'
              },
              '↑ Top'
            )
        )
      );
    }

    createRoot(overlayRootEl).render(h(LuxuryMotionApp));
  } catch {
    // Offline or blocked CDN: script.js handles GSAP/CSS fallback automatically
  }
}

initFramerMotionLayer();
