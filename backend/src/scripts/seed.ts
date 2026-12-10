import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { UserModel } from '../modules/auth/user.model';
import { EventModel } from '../modules/events/event.model';

function daysFromNow(days: number, hour = 19): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function seedDatabase(): Promise<void> {
  await connectDatabase();

  const adminPasswordHash = await bcrypt.hash('Admin@1234', 10);
  const userPasswordHash = await bcrypt.hash('User@1234', 10);

  await UserModel.findOneAndUpdate(
    { email: 'admin@stagepass.dev' },
    {
      $setOnInsert: {
        name: 'StagePass Organizer',
        email: 'admin@stagepass.dev',
        passwordHash: adminPasswordHash,
        role: 'admin',
      },
    },
    { upsert: true, new: true }
  );

  await UserModel.findOneAndUpdate(
    { email: 'user@stagepass.dev' },
    {
      $setOnInsert: {
        name: 'Aarav Kulkarni',
        email: 'user@stagepass.dev',
        passwordHash: userPasswordHash,
        role: 'user',
      },
    },
    { upsert: true, new: true }
  );

  const demoEvents = [
    {
      eventCode: 'CON-PUN-101',
      name: 'Prateek Kuhad — Silhouettes Tour',
      venue: 'Mahalaxmi Lawns, Pune',
      category: 'concert',
      dateTime: daysFromNow(6, 19),
      ticketPrice: 1499,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CNF-BLR-202',
      name: 'Software Craftsmanship & AI Summit',
      venue: 'KTPO Convention Centre, Bengaluru',
      category: 'conference',
      dateTime: daysFromNow(12, 10),
      ticketPrice: 2499,
      seatsAvailable: 85,
    },
    {
      eventCode: 'SPR-MUM-303',
      name: 'Mumbai Premier Pro Badminton Finals',
      venue: 'NSCI Dome, Worli, Mumbai',
      category: 'sports',
      dateTime: daysFromNow(18, 17),
      ticketPrice: 899,
      seatsAvailable: 45,
    },
    {
      eventCode: 'THT-DEL-404',
      name: 'Waiting for Godot — Stage Revival',
      venue: 'Kamani Auditorium, New Delhi',
      category: 'theatre',
      dateTime: daysFromNow(22, 18),
      ticketPrice: 650,
      seatsAvailable: 0,
    },
    {
      eventCode: 'CON-HYD-505',
      name: 'Electronic Monsoon Live',
      venue: 'Boulder Hills, Hyderabad',
      category: 'concert',
      dateTime: daysFromNow(29, 20),
      ticketPrice: 1799,
      seatsAvailable: 200,
    },
  ];

  for (const evt of demoEvents) {
    await EventModel.findOneAndUpdate(
      { eventCodeNormalized: evt.eventCode.toLowerCase() },
      {
        $setOnInsert: {
          ...evt,
          eventCodeNormalized: evt.eventCode.toLowerCase(),
        },
      },
      { upsert: true }
    );
  }

  console.log('Seed completed cleanly.');
  await disconnectDatabase();
}

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
