"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateBookSchema = exports.AddBookSchema = void 0;
const zod_1 = require("zod");
exports.AddBookSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'El título es obligatorio'),
    author: zod_1.z.string().min(1, 'El autor es obligatorio'),
    coverUrl: zod_1.z.string().url('Debe ser una URL válida').optional().or(zod_1.z.literal('')),
    description: zod_1.z.string().optional(),
    pages: zod_1.z.number().optional(),
    status: zod_1.z.enum(['WANT_TO_READ', 'READING', 'COMPLETED']).default('WANT_TO_READ'),
    progress: zod_1.z.number().min(0).optional(),
    rating: zod_1.z.number().min(1).max(5).optional(),
});
exports.UpdateBookSchema = zod_1.z.object({
    status: zod_1.z.enum(['WANT_TO_READ', 'READING', 'COMPLETED']).optional(),
    progress: zod_1.z.number().min(0).optional(),
    rating: zod_1.z.number().min(1).max(5).optional(),
});
