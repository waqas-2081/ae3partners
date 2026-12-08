import { useEffect, useRef } from 'react';
import CmsHtml from '../CmsHtml';
import './HSlideCards.css';

/**
 * Vertical-scroll → horizontal sticky cards (Our Mission visual treatment).
 * @param {{ slides: Array<{id:string,n:string,title:string,body:string,image:string,theme?:string}>, label?: string }} props
 */
export default function HSlideCards({ slides, label = 'Featured slides' }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track || !slides?.length) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    const syncHeaderOffset = () => {
      const header =
        document.querySelector('.header .primary-header') ||
        document.querySelector('.primary-header') ||
        document.querySelector('.header');
      const measured = header ? header.getBoundingClientRect().height : 90;
      const offset = Math.max(88, Math.ceil(measured + 12));
      section.style.setProperty('--hslide-header', `${offset}px`);
    };

    let ticking = false;

    const update = () => {
      ticking = false;
      syncHeaderOffset();
      const viewH = window.innerHeight || 1;
      const rect = section.getBoundingClientRect();
      const total = Math.max(1, section.offsetHeight - viewH);
      const progress = Math.min(1, Math.max(0, -rect.top / total));
      const maxX = Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
      track.style.transform = `translate3d(${-maxX * progress}px, 0, 0)`;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    // Scale scroll runway with card count (mission had 2; why can have 5+)
    const runway = Math.max(200, 120 + slides.length * 40);
    section.style.height = `${runway}vh`;

    syncHeaderOffset();
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [slides]);

  if (!Array.isArray(slides) || !slides.length) return null;

  return (
    <section className="hslide" ref={sectionRef} aria-label={label}>
      <div className="hslide__sticky">
        <div className="hslide__header-gap" aria-hidden="true" />
        <div className="hslide__viewport">
          <div className="hslide__track" ref={trackRef}>
            {slides.map((slide) => (
              <article
                key={slide.id}
                className={`hslide__card hslide__card--${slide.theme || 'navy'}`}
              >
                <div className="hslide__copy">
                  <div className="hslide__top">
                    <span className="hslide__num" aria-hidden="true">
                      {slide.n}
                    </span>
                    <h3 className="hslide__title">{slide.title}</h3>
                  </div>
                  <CmsHtml as="p" className="hslide__body" html={slide.body} />
                </div>
                <div className="hslide__media">
                  {slide.image ? (
                    <img src={slide.image} alt="" loading="lazy" />
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
