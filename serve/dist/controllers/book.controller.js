"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeBook = exports.updateBookStatus = exports.addBook = exports.getMyBooks = void 0;
const book_validator_1 = require("../validators/book.validator");
const bookService = __importStar(require("../services/book.service"));
const getMyBooks = async (req, res, next) => {
    try {
        const userId = req.userId;
        const books = await bookService.getUserBooks(userId);
        res.status(200).json({
            success: true,
            data: books
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getMyBooks = getMyBooks;
const addBook = async (req, res, next) => {
    try {
        const userId = req.userId;
        const data = book_validator_1.AddBookSchema.parse(req.body);
        const userBook = await bookService.addBookToCollection(userId, {
            title: data.title,
            author: data.author,
            coverUrl: data.coverUrl,
            description: data.description,
            pages: data.pages
        }, data.status, data.progress, data.rating);
        res.status(201).json({
            success: true,
            message: 'Libro agregado a tu colección',
            data: userBook
        });
    }
    catch (error) {
        next(error);
    }
};
exports.addBook = addBook;
const updateBookStatus = async (req, res, next) => {
    try {
        const userId = req.userId;
        const userBookId = parseInt(req.params.id);
        const data = book_validator_1.UpdateBookSchema.parse(req.body);
        const updated = await bookService.updateUserBookStatus(userId, userBookId, data);
        res.status(200).json({
            success: true,
            message: 'Estado del libro actualizado',
            data: updated
        });
    }
    catch (error) {
        next(error);
    }
};
exports.updateBookStatus = updateBookStatus;
const removeBook = async (req, res, next) => {
    try {
        const userId = req.userId;
        const userBookId = parseInt(req.params.id);
        await bookService.removeBookFromCollection(userId, userBookId);
        res.status(200).json({
            success: true,
            message: 'Libro removido de tu colección'
        });
    }
    catch (error) {
        next(error);
    }
};
exports.removeBook = removeBook;
