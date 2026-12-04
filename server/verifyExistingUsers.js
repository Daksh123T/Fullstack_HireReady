import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';

dotenv.config();

/**
 * One-time migration script: marks all existing users as verified
 * so previously created test accounts can continue signing in.
 */
const verifyExistingUsers = async () => {
  try {
    await connectDB();

    const result = await User.updateMany(
      { isVerified: { $ne: true } },
      {
        $set: {
          isVerified: true,
          verifyTokenHash: null,
          verifyTokenExpires: null,
        },
      }
    );

    console.log(
      `Verified existing users complete. Matched: ${result.matchedCount}, Modified: ${result.modifiedCount}.`
    );

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Failed to verify existing users:', err.message);
    process.exit(1);
  }
};

verifyExistingUsers();
