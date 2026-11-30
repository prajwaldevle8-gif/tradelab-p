import 'dotenv/config';

export const env = {
    PORT: Number(process.env.PORT || 4000),
    NODE_ENV: process.env.NODE_ENV || 'development',
    CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    MONGO_URI: process.env.MONGO_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    PRICE_POLL_MS: Number(process.env.PRICE_POLL_MS || 5000)
};

if (!env.MONGO_URI) {
    throw new Error('MONGO_URI is missing from environment variables');
}