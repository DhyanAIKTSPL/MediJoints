import { z } from 'zod';

export const LoginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6)
});

export const BedUpdateSchema = z.object({
    hospitalId: z.string().uuid(),
    type: z.enum(['ICU', 'GENERAL', 'EMERGENCY', 'OXYGEN', 'VENTILATOR']),
    count: z.number().min(0)
});
