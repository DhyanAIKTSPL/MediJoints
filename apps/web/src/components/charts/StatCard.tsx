/**
 * Animated Stat Card Component
 * With counter animation and trend indicator
 */

import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect } from 'react';

interface StatCardProps {
    title: string;
    value: number;
    suffix?: string;
    trend?: number; // percentage change
    icon: React.ReactNode;
    color?: 'primary' | 'success' | 'warning' | 'danger';
    delay?: number;
}

const colorMap = {
    primary: {
        gradient: 'from-teal-500/10 to-teal-600/5',
        border: 'border-teal-500/20',
        icon: 'bg-teal-500/20 text-teal-400',
        accent: '#0D9488'
    },
    success: {
        gradient: 'from-emerald-500/10 to-emerald-600/5',
        border: 'border-emerald-500/20',
        icon: 'bg-emerald-500/20 text-emerald-400',
        accent: '#10B981'
    },
    warning: {
        gradient: 'from-amber-500/10 to-amber-600/5',
        border: 'border-amber-500/20',
        icon: 'bg-amber-500/20 text-amber-400',
        accent: '#F59E0B'
    },
    danger: {
        gradient: 'from-red-500/10 to-red-600/5',
        border: 'border-red-500/20',
        icon: 'bg-red-500/20 text-red-400',
        accent: '#EF4444'
    }
};

export function StatCard({
    title,
    value,
    suffix = '',
    trend,
    icon,
    color = 'primary',
    delay = 0
}: StatCardProps) {
    const count = useMotionValue(0);
    const rounded = useTransform(count, (latest) => Math.round(latest));
    const colors = colorMap[color];

    useEffect(() => {
        const controls = animate(count, value, {
            duration: 1.5,
            delay: delay + 0.3,
            ease: [0.34, 1.56, 0.64, 1]
        });
        return controls.stop;
    }, [value, delay]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay, duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
            className={`relative overflow-hidden bg-gradient-to-br ${colors.gradient} border ${colors.border} rounded-md p-5`}
        >
            {/* Top accent line */}
            <div
                className="absolute top-0 left-0 right-0 h-0.5"
                style={{ background: `linear-gradient(90deg, ${colors.accent}, transparent)` }}
            />

            <div className="flex items-start justify-between">
                <div>
                    <p className="text-zinc-400 text-sm font-medium mb-1">{title}</p>
                    <div className="flex items-baseline gap-1">
                        <motion.span className="text-3xl font-bold text-white">
                            {rounded}
                        </motion.span>
                        {suffix && <span className="text-zinc-400 text-sm">{suffix}</span>}
                    </div>

                    {/* Trend indicator */}
                    {trend !== undefined && (
                        <div className={`flex items-center gap-1 mt-2 text-xs ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'
                            }`}>
                            <svg
                                className={`w-3 h-3 ${trend < 0 ? 'rotate-180' : ''}`}
                                fill="currentColor"
                                viewBox="0 0 20 20"
                            >
                                <path d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" />
                            </svg>
                            <span>{Math.abs(trend)}%</span>
                            <span className="text-zinc-500">vs last week</span>
                        </div>
                    )}
                </div>

                {/* Icon */}
                <div className={`w-12 h-12 rounded-md flex items-center justify-center ${colors.icon}`}>
                    {icon}
                </div>
            </div>
        </motion.div>
    );
}
