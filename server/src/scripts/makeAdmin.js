import mongoose from 'mongoose';
import { env, validateEnv } from '../config/env.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

validateEnv();
await connectDB();
let code = 0;
try {
  if (!env.adminBootstrapEmail) throw new Error('Set ADMIN_BOOTSTRAP_EMAIL in server/.env first.');
  const user = await User.findOne({ email: env.adminBootstrapEmail });
  if (!user) throw new Error(`No account found for ${env.adminBootstrapEmail}. Register or log in on the website first, then run this again.`);
  
  if (user.role === 'admin') {
    console.log(`${user.email} is already an administrator.`);
  } else {
    user.role = 'admin';
    await user.save();
    console.log(`${user.email} is now the administrator.`);
  }
} catch (e) {
  console.error(e.message);
  code = 1;
}
await mongoose.disconnect();
process.exit(code);