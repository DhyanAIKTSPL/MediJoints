import { z } from 'zod';
export declare const LoginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const BedUpdateSchema: z.ZodObject<{
    hospitalId: z.ZodString;
    type: z.ZodEnum<["ICU", "GENERAL", "EMERGENCY", "OXYGEN", "VENTILATOR"]>;
    count: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "ICU" | "GENERAL" | "EMERGENCY" | "OXYGEN" | "VENTILATOR";
    hospitalId: string;
    count: number;
}, {
    type: "ICU" | "GENERAL" | "EMERGENCY" | "OXYGEN" | "VENTILATOR";
    hospitalId: string;
    count: number;
}>;
