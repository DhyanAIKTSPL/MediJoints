/**
 * MediJoints Animation Utilities
 * Premium spring physics and staggered reveals
 */

import type { Variants } from 'framer-motion';

// Spring configurations
export const springs = {
    gentle: { type: 'spring', stiffness: 120, damping: 14 },
    snappy: { type: 'spring', stiffness: 300, damping: 20 },
    bouncy: { type: 'spring', stiffness: 400, damping: 10 },
    smooth: { type: 'spring', stiffness: 100, damping: 20 },
} as const;

// Fade in up animation
export const fadeInUp: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: springs.gentle
    }
};

// Fade in scale
export const fadeInScale: Variants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
        opacity: 1,
        scale: 1,
        transition: springs.snappy
    }
};

// Staggered container
export const staggerContainer: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.08,
            delayChildren: 0.1
        }
    }
};

// Staggered item
export const staggerItem: Variants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: springs.gentle
    }
};

// Slide in from left
export const slideInLeft: Variants = {
    hidden: { opacity: 0, x: -30 },
    visible: {
        opacity: 1,
        x: 0,
        transition: springs.gentle
    }
};

// Slide in from right
export const slideInRight: Variants = {
    hidden: { opacity: 0, x: 30 },
    visible: {
        opacity: 1,
        x: 0,
        transition: springs.gentle
    }
};

// Scale on hover
export const hoverScale = {
    whileHover: { scale: 1.02 },
    whileTap: { scale: 0.98 },
    transition: springs.snappy
};

// Glow pulse for urgent elements
export const glowPulse: Variants = {
    initial: { boxShadow: '0 0 0 0 rgba(239, 68, 68, 0)' },
    animate: {
        boxShadow: [
            '0 0 0 0 rgba(239, 68, 68, 0.4)',
            '0 0 20px 10px rgba(239, 68, 68, 0)',
        ],
        transition: {
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut'
        }
    }
};

// Heartbeat for SOS
export const heartbeat: Variants = {
    animate: {
        scale: [1, 1.1, 1, 1.1, 1],
        transition: {
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut'
        }
    }
};

// Number counter animation hook
export const useCountUp = (end: number, duration: number = 1000) => {
    return {
        from: 0,
        to: end,
        duration,
        ease: 'easeOut'
    };
};

// Chart animation variants
export const chartReveal: Variants = {
    hidden: { opacity: 0, pathLength: 0 },
    visible: {
        opacity: 1,
        pathLength: 1,
        transition: {
            duration: 1.5,
            ease: 'easeInOut'
        }
    }
};

// Donut chart segment animation
export const donutSegment = (delay: number): Variants => ({
    hidden: { pathLength: 0, opacity: 0 },
    visible: {
        pathLength: 1,
        opacity: 1,
        transition: {
            pathLength: { duration: 1, delay, ease: 'easeOut' },
            opacity: { duration: 0.2, delay }
        }
    }
});

// Bar chart animation
export const barGrow = (delay: number): Variants => ({
    hidden: { scaleY: 0, originY: 1 },
    visible: {
        scaleY: 1,
        transition: {
            duration: 0.6,
            delay,
            ease: [0.34, 1.56, 0.64, 1] // Spring-like
        }
    }
});

// Live activity pulse
export const livePulse: Variants = {
    animate: {
        scale: [1, 1.2, 1],
        opacity: [1, 0.5, 1],
        transition: {
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut'
        }
    }
};

// Page transition
export const pageTransition: Variants = {
    initial: { opacity: 0, y: 10 },
    animate: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.3, ease: 'easeOut' }
    },
    exit: {
        opacity: 0,
        y: -10,
        transition: { duration: 0.2 }
    }
};

// Notification enter
export const notificationEnter: Variants = {
    initial: { opacity: 0, x: 100, scale: 0.9 },
    animate: {
        opacity: 1,
        x: 0,
        scale: 1,
        transition: springs.bouncy
    },
    exit: {
        opacity: 0,
        x: 100,
        scale: 0.9,
        transition: { duration: 0.2 }
    }
};

// Map marker bounce
export const markerBounce: Variants = {
    initial: { y: -20, opacity: 0 },
    animate: {
        y: 0,
        opacity: 1,
        transition: springs.bouncy
    }
};
