/**
 * Animated Donut Chart Component
 * For bed occupancy visualization
 */

import { motion } from 'framer-motion';

interface DonutChartProps {
    data: { label: string; value: number; color: string }[];
    size?: number;
    strokeWidth?: number;
    centerLabel?: string;
    centerValue?: string | number;
}

export function DonutChart({
    data,
    size = 200,
    strokeWidth = 24,
    centerLabel,
    centerValue
}: DonutChartProps) {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;

    let currentOffset = 0;

    return (
        <div className="relative inline-flex items-center justify-center">
            <svg width={size} height={size} className="transform -rotate-90">
                {/* Background circle */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.05)"
                    strokeWidth={strokeWidth}
                />

                {/* Data segments */}
                {data.map((item, index) => {
                    const percentage = total > 0 ? item.value / total : 0;
                    const segmentLength = circumference * percentage;
                    const offset = currentOffset;
                    currentOffset += segmentLength;

                    return (
                        <motion.circle
                            key={item.label}
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            fill="none"
                            stroke={item.color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={`${segmentLength} ${circumference}`}
                            strokeDashoffset={-offset}
                            strokeLinecap="round"
                            initial={{ strokeDasharray: `0 ${circumference}` }}
                            animate={{ strokeDasharray: `${segmentLength} ${circumference}` }}
                            transition={{
                                duration: 1,
                                delay: index * 0.15,
                                ease: [0.34, 1.56, 0.64, 1]
                            }}
                        />
                    );
                })}
            </svg>

            {/* Center content */}
            {(centerLabel || centerValue) && (
                <motion.div
                    className="absolute inset-0 flex flex-col items-center justify-center"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5, duration: 0.3 }}
                >
                    {centerValue !== undefined && (
                        <span className="text-3xl font-bold text-white">{centerValue}</span>
                    )}
                    {centerLabel && (
                        <span className="text-xs text-zinc-400 uppercase tracking-wider">{centerLabel}</span>
                    )}
                </motion.div>
            )}
        </div>
    );
}

// Legend component
export function DonutLegend({ data }: { data: { label: string; value: number; color: string }[] }) {
    return (
        <div className="flex flex-wrap gap-4 mt-4">
            {data.map((item, index) => (
                <motion.div
                    key={item.label}
                    className="flex items-center gap-2"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8 + index * 0.1 }}
                >
                    <div
                        className="w-3 h-3 rounded-sm"
                        style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm text-zinc-400">{item.label}</span>
                    <span className="text-sm font-semibold text-white">{item.value}</span>
                </motion.div>
            ))}
        </div>
    );
}
