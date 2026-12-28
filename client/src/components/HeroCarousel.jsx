import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../utils/cn.js';

const AUTO_SLIDE_INTERVAL_MS = 5000;

function HeroCarousel({ slides = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slideCount = slides.length;

  const goToNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const goToPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  useEffect(() => {
    if (slideCount <= 1 || isPaused) {
      return undefined;
    }

    const timer = window.setInterval(goToNext, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slideCount, isPaused, goToNext]);

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      goToNext();
    } else if (event.key === 'ArrowLeft') {
      goToPrev();
    }
  };

  if (slideCount === 0) {
    return null;
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Sweety platform highlights"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="relative w-full overflow-hidden rounded-3xl border border-line bg-surface outline-none focus-visible:ring-2 focus-visible:ring-brand"
      style={{ boxShadow: 'var(--shadow-modal)' }}
    >
      {/* Sliding track */}
      <div
        className="flex transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {slides.map((slide, index) => (
          <div
            key={slide.title}
            className="relative w-full shrink-0 aspect-[16/10] sm:aspect-[16/9]"
            aria-hidden={index !== activeIndex}
          >
            <img
              src={slide.image}
              alt={slide.alt}
              className="w-full h-full object-cover"
              loading={index === 0 ? 'eager' : 'lazy'}
            />

            {/* Subtle bottom scrim for readable caption */}
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#161329]/80 via-[#161329]/15 to-transparent"
              aria-hidden="true"
            />

            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-7 sm:pr-28 text-white">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/20 backdrop-blur-sm border border-white/25 mb-2">
                {slide.badge}
              </span>
              <h3 className="text-base sm:text-xl font-bold tracking-tight">
                {slide.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-white/85 max-w-md leading-relaxed">
                {slide.caption}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Prev / Next arrows */}
      {slideCount > 1 && (
        <>
          <button
            type="button"
            onClick={goToPrev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface/85 hover:bg-surface text-ink border border-line/80 shadow-sm backdrop-blur-sm transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={goToNext}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface/85 hover:bg-surface text-ink border border-line/80 shadow-sm backdrop-blur-sm transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
          </button>

          {/* Indicator dots */}
          <div className="absolute top-3.5 right-4 sm:top-auto sm:bottom-5 sm:right-6 flex items-center gap-1.5 z-10">
            {slides.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={slide.title}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Go to slide ${index + 1}: ${slide.title}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={cn(
                    'h-2 rounded-full transition-all duration-300 cursor-pointer',
                    isActive
                      ? 'w-6 bg-white'
                      : 'w-2 bg-white/55 hover:bg-white/80'
                  )}
                />
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default HeroCarousel;
