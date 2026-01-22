/**
 * Animated Line Chart Component
 * For trends visualization
 */

import { motion } from 'framer-motion';

interface LineChartProps {
    data: { label: string; value: number }[];
    height?: number;
    color?: string;
    showArea?: boolean;
    showDots?: boolean;
}

export function LineChart({
    data,
    height = 120,
    color = '#0D9488',
    showArea = true,
    showDots = true
}: LineChartProps) {
    const padding = 8;
    const maxValue = Math.max(...data.map(d => d.value)) * 1.1 || 1;
    const minValue = Math.min(...data.map(d => d.value)) * 0.9;
    const range = maxValue - minValue || 1;

    const points = data.map((d, i) => ({
        x: (i / (data.length - 1)) * (100 - padding * 2) + padding,
        y: height - padding - ((d.value - minValue) / range) * (height - padding * 2)
    }));

    const linePath = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x}% ${p.y}`)
        .join(' ');

    const areaPath = `${linePath} L ${points[points.length - 1].x}% ${height - padding} L ${points[0].x}% ${height - padding} Z`;

    return (
        <div className="relative w-full" style={{ height }}>
            <svg
                viewBox={`0 0 100 ${height}`}
                className="w-full h-full"
                preserveAspectRatio="none"
            >
                {/* Grid lines */}
                {[0.25, 0.5, 0.75].map((ratio) => (
                    <line
                        key={ratio}
                        x1="0%"
                        y1={height * ratio}
                        x2="100%"
                        y2={height * ratio}
                        stroke="rgba(255,255,255,0.05)"
                        strokeDasharray="2,2"
                    />
                ))}

                {/* Area fill */}
                {showArea && (
                    <motion.path
                        d={areaPath}
                        fill={`url(#gradient-${color.replace('#', '')})`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 1 }}
                    />
                )}

                {/* Line */}
                <motion.path
                    d={linePath}
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 1.5, ease: 'easeOut' }}
                />

                {/* Dots */}
                {showDots && points.map((point, i) => (
                    <motion.circle
                        key={i}
                        cx={`${point.x}%`}
                        cy={point.y}
                        r="3"
                        fill={color}
                        stroke="var(--color-surface)"
                        strokeWidth="2"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.5 + i * 0.1, duration: 0.3 }}
                    />
                ))}

                {/* Gradient definition */}
                <defs>
                    <linearGradient id={`gradient-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity="0.3" />
                        <stop offset="100%" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                </defs>
            </svg>

            {/* Labels */}
            <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2 text-[10px] text-zinc-500">
                {data.filter((_, i) => i % Math.ceil(data.length / 5) === 0 || i === data.length - 1).map((d, i) => (
                    <span key={i}>{d.label}</span>
                ))}
            </div>
        </div>
    );
}
