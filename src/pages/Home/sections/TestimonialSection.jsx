import { useEffect, useMemo, useRef } from 'react';
import CmsHtml from '../../../components/CmsHtml';
import './TestimonialSection.css';

const P = process.env.PUBLIC_URL || '';

const REVIEWS = [
  {
    quote:
      'AE3 Partners combines design excellence with practical project leadership. Their team knows how to collaborate with owners, builders, and stakeholders to deliver great outcomes.',
    name: 'Client Perspective',
    role: 'Architecture + CM Services',
  },
  {
    quote:
      'They took the time to not only listen and understand our needs, but the needs of our clients and stakeholders.',
    name: 'Dexter Henderson',
    role: 'CEO @ SCLARC',
  },
  {
    quote:
      'The AE3 team was informed and current with up-to-date industry standards, have creative ideas and a wealth of past accomplishments that enabled them to bring savvy and money saving ideas to the table.',
    name: 'Traci Lewis',
    role: 'Director of Asset Management @ St. Anthony Foundation',
  },
  {
    quote:
      'We loved the approach they took, engaging our team and ensuring that each component of our programs was addressed in the design.',
    name: 'Chris Stoner',
    role: 'CEO @ Lincoln Child Center',
  },
];

function TestimonialPanel({ carouselRef, reviews, badgeText, summary }) {
  return (
    <div
      className="testi-carousel-wrap slide-anim"
      data-delay="0.3"
      data-offset="100"
      data-direction="right"
    >
      <div className="testi-top-content">
        <div className="left-content">
          <h3 className="rating">AE3</h3>
          <div className="rating-list">
            <ul>
              {Array.from({ length: 5 }).map((_, i) => (
                <li key={i}>
                  <i className="fa-solid fa-star" aria-hidden="true" />
                </li>
              ))}
            </ul>
            <span>{badgeText}</span>
          </div>
        </div>
        <div className="right-content">
          <CmsHtml as="p" html={summary} />
        </div>
      </div>
      <div className="testi-carousel swiper ae3-testi__carousel" ref={carouselRef}>
        <div className="swiper-wrapper">
          {reviews.map((review) => (
            <div className="swiper-slide" key={`${review.name}-${review.role}`}>
              <div className="testi-item">
                <p>
                  &ldquo;<CmsHtml as="span" html={review.quote} />&rdquo;
                </p>
                <div className="testi-author">
                  <div className="author-img author-img-google">
                    <i className="fab fa-google" aria-hidden="true" title="Google" />
                  </div>
                  <h4 className="name">
                    {review.name} <span>{review.role}</span>
                  </h4>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function useTestimonialSwiper(carouselRef) {
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return undefined;

    let instance = null;
    let retryTimer = 0;
    let cancelled = false;

    const destroy = () => {
      if (!instance) return;
      try {
        instance.destroy(true, true);
      } catch (_) {
        /* ignore */
      }
      instance = null;
    };

    const init = () => {
      if (cancelled) return;

      if (typeof window.Swiper !== 'function') {
        retryTimer = window.setTimeout(init, 120);
        return;
      }

      destroy();

      const mobile = window.matchMedia('(max-width: 767px)').matches;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      instance = new window.Swiper(el, {
        slidesPerView: 1,
        spaceBetween: mobile ? 0 : 24,
        loop: !mobile,
        speed: 800,
        grabCursor: !mobile,
        watchOverflow: true,
        observer: true,
        observeParents: true,
        autoplay:
          reduceMotion || mobile
            ? false
            : {
                delay: 4500,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              },
      });
    };

    const onResize = () => {
      if (cancelled) return;
      init();
    };

    init();
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
      window.removeEventListener('resize', onResize);
      destroy();
    };
  }, []);
}

export default function TestimonialSection({ data }) {
  const carouselRef = useRef(null);
  useTestimonialSwiper(carouselRef);

  const reviews = useMemo(() => {
    if (Array.isArray(data?.items) && data.items.length) {
      return data.items.map((item) => ({
        quote: item.quote,
        name: item.name,
        role: item.role,
      }));
    }
    return REVIEWS;
  }, [data]);

  const subHeading = data?.sub_heading || 'Why Clients Choose AE3';
  const title = data?.title || 'Partnerships Built on Trust.';
  const titleAccent = data?.title_accent || 'Proven by Performance.';
  const image = data?.image || `${P}/assets/newimages/whoweare1.jpg`;
  const badgeText = data?.badge_text || 'Focused on You';
  const summary =
    data?.summary ||
    'We offer collaborative, ego-free, tailored service with integrated architecture and construction management that keeps projects on budget and schedule.';

  return (
    <section className="ae3-testi testimonial-section fade-wrapper">
      <div className="container container-2">
        <div className="row section-heading-wrap fade-top">
          <div className="shape" aria-hidden="true">
            <img src={`${P}/assets/img/shapes/section-heading.png`} alt="" />
          </div>
          <div className="col-12">
            <div className="section-heading testimonial-section-headings mb-0">
              <h4
                className="sub-heading"
                data-text-animation="fade-in-right"
                data-split="char"
                data-duration="0.9"
                data-stagger="0.03"
              >
                {subHeading}
              </h4>
              <h2 className="section-title cursor-effect title-2">
                {title}
                <br />
                <span>{titleAccent}</span>
              </h2>
            </div>
          </div>
        </div>

        <div className="row testi-layout">
          <div className="col-lg-6">
            <div
              className="testi-img slide-anim"
              data-delay="0.3"
              data-offset="100"
              data-direction="left"
            >
              <img src={image} alt="AE3 Partners collaboration" />
            </div>
          </div>
          <div className="col-lg-6">
            <TestimonialPanel
              carouselRef={carouselRef}
              reviews={reviews}
              badgeText={badgeText}
              summary={summary}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
