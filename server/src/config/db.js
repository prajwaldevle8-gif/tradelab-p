import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDb(uri = env.MONGO_URI) {

    if (!uri) {
        throw new Error('MongoDB URI is missing!');
    }

    mongoose.set('strictQuery', true);

    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10
    });

    console.log(`[db] connected to ${mongoose.connection.name}`);

    return mongoose.connection;
}

export async function disconnectDb() {
    await mongoose.disconnect();
}