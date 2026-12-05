import React, { useRef, useEffect } from 'react';

interface MagnetProps {
  children: React.ReactNode;
  strength?: number;
  padding?: number;
  className?: string;
}

export const Magnet: React.FC<MagnetProps> = ({
  children,
  strength = 4,
  padding = 50,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let rafId = 0;
    let isActive = false;
    let lastX = 0;
    let lastY = 0;

    const update = () => {
      rafId = 0;
      const rect = element.getBoundingClientRect();
      const isWithinActiveZone =
        lastX >= rect.left - padding &&
        lastX <= rect.right + padding &&
        lastY >= rect.top - padding &&
        lastY <= rect.bottom + padding;

      if (isWithinActiveZone) {
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const targetX = (lastX - centerX) / strength;
        const targetY = (lastY - centerY) / strength;
        if (!isActive) {
          element.style.transition = 'transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
          isActive = true;
        }
        element.style.transform = `translate3d(${targetX.toFixed(2)}px, ${targetY.toFixed(2)}px, 0px)`;
      } else if (isActive) {
        isActive = false;
        element.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
        element.style.transform = 'translate3d(0px, 0px, 0px)';
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(update);
      }
    };

    const handleMouseLeave = () => {
      if (isActive) {
        isActive = false;
        element.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
        element.style.transform = 'translate3d(0px, 0px, 0px)';
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    element.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      element.removeEventListener('mouseleave', handleMouseLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [strength, padding]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        transform: 'translate3d(0px, 0px, 0px)',
        willChange: 'transform',
        display: 'inline-block',
      }}
    >
      {children}
    </div>
  );
};
