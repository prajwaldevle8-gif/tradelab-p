import { connectDb, disconnectDb } from '../config/db.js';
import { User } from '../models/User.js';
import { Wallet } from '../models/Wallet.js';
import { LedgerEntry } from '../models/LedgerEntry.js';
import { Order } from '../models/Order.js';

await connectDb();
for (const model of [User, Wallet, LedgerEntry, Order]) {
  await model.createIndexes();
  console.log(`${model.collection.collectionName}: indexes ready`);
}
await disconnectDb();
