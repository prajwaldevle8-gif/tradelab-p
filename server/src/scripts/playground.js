import mongoose from 'mongoose';

import { connectDb, disconnectDb } from '../config/db.js';
import { User } from '../models/User.js';
import { Wallet } from '../models/Wallet.js';

// CONNECT DATABASE

try {
  await connectDb();

  console.log('MongoDB connected successfully!');

  // CHECK PRIMARY STATUS

  const status = await mongoose.connection.db.admin().command({
    hello: 1,
  });

  console.log('MongoDB Primary Status:', status.isWritablePrimary);

  if (!status.isWritablePrimary) {
    throw new Error('Connected MongoDB server is not Primary!');
  }

  await User.init();
  await Wallet.init();

  await User.deleteMany({ email: 'play@test.dev' });

  // CREATE

  const user = await User.create({
    email: 'PLAY@Test.dev',
    name: 'Play User',
    passwordHash: 'abc',
  });

  console.log(
    '1. create ->',
    user.email,
    '(chhota ho gaya), id =',
    user._id.toString()
  );

  const wallet = await Wallet.create({
    userId: user._id,
  });

  console.log(
    'wallet -> cash',
    wallet.cashCents,
    'holdings',
    wallet.holdings
  );

  // READ

  const found = await User.findOne({
    email: 'play@test.dev',
  });

  console.log('2. find ->', found.name);

  // UPDATE

  await Wallet.updateOne(
    { userId: user._id },
    {
      $inc: {
        cashCents: 5000,
      },
    }
  );

  const after = await Wallet.findOne({
    userId: user._id,
  }).lean();

  console.log(
    '3. update -> cash',
    after.cashCents,
    'cents = $' + (after.cashCents / 100).toFixed(2)
  );

  // DUPLICATE EMAIL ERROR

  try {
    await User.create({
      email: 'play@test.dev',
      name: 'Duplicate',
      passwordHash: 'x',
    });
  } catch (err) {
    console.log(
      '4. duplicate email ->',
      err.code,
      '(11000 = unique index ne roka)'
    );
  }

  // VALIDATION ERROR

  try {
    await User.create({
      email: 'no-name@test.dev',
    });
  } catch (err) {
    console.log('5. validation ->', err.message);
  }

  // DELETE

  await User.deleteMany({
    email: 'play@test.dev',
  });

  await Wallet.deleteMany({
    userId: user._id,
  });

  console.log('6. delete -> saaf');

} catch (err) {
  console.error('ERROR:', err);

} finally {
  await disconnectDb();
  console.log('Database disconnected.');
}