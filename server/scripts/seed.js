/* Demo data: three users, three channels and a short conversation.
   Safe to run more than once: existing users and channels are kept. */
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('../src/config/env');
const User = require('../src/models/User');
const Channel = require('../src/models/Channel');
const Message = require('../src/models/Message');

const password = process.env.SEED_PASSWORD || 'Demo@2026';

const people = [
  { name: 'Priya', email: 'priya@relay.dev', color: 'pink' },
  { name: 'Rahul', email: 'rahul@relay.dev', color: 'green' },
  { name: 'Amit', email: 'amit@relay.dev', color: 'sky' },
];

const rooms = [
  { name: 'general', description: 'Announcements and everything else' },
  { name: 'frontend', description: 'React, CSS and the UI' },
  { name: 'random', description: 'Memes and off-topic' },
];

async function main() {
  await mongoose.connect(env.mongoUri);
  await mongoose.syncIndexes();
  const passwordHash = await bcrypt.hash(password, 12);

  const users = [];
  for (const p of people) {
    let user = await User.findOne({ email: p.email });
    if (!user) user = await User.create({ ...p, passwordHash });
    users.push(user);
    console.log(`user    ${p.email}`); // eslint-disable-line no-console
  }
  const [priya, rahul, amit] = users;

  for (const r of rooms) {
    let channel = await Channel.findOne({ type: 'channel', name: r.name });
    if (channel) continue;
    channel = await Channel.create({ ...r, type: 'channel', members: users.map((u) => u._id), createdBy: priya._id });
    console.log(`channel #${r.name}`); // eslint-disable-line no-console

    if (r.name === 'frontend') {
      const lines = [
        [priya, 'Morning! Did the socket listener cleanup fix the double messages?'],
        [rahul, 'Yes, the listener count stays at 1 even in StrictMode 🎉'],
        [amit, 'Nice. Demo at 5 today?'],
      ];
      let t = Date.now() - lines.length * 60_000;
      for (const [sender, text] of lines) {
        const message = new Message({ channel: channel._id, sender: sender._id, text, createdAt: new Date((t += 60_000)) });
        await message.save({ timestamps: false });
      }
    }
  }

  console.log(`\nDemo accounts use the password: ${password}`); // eslint-disable-line no-console
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err); // eslint-disable-line no-console
  await mongoose.disconnect();
  process.exit(1);
});
