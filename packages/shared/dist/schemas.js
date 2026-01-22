"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BedUpdateSchema = exports.LoginSchema = void 0;
const zod_1 = require("zod");
exports.LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6)
});
exports.BedUpdateSchema = zod_1.z.object({
    hospitalId: zod_1.z.string().uuid(),
    type: zod_1.z.enum(['ICU', 'GENERAL', 'EMERGENCY', 'OXYGEN', 'VENTILATOR']),
    count: zod_1.z.number().min(0)
});
