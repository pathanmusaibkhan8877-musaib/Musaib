import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../config/env.js';
import { BookingRepository } from '../repositories/bookingRepository.js';
import { EventRepository } from '../repositories/eventRepository.js';
import { UserRepository } from '../repositories/userRepository.js';
import { createDatabase } from './database.js';

function daysAheadIso(days: number, hour = 19, minute = 30): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, minute, 0, 0);
  return date.toISOString();
}

export async function seedDatabaseIfEmpty(db: DatabaseSync): Promise<void> {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const bookingRepo = new BookingRepository(db);

  let admin = userRepo.findByEmail('admin@stagepass.io');
  if (!admin) {
    const adminHash = await bcrypt.hash('Admin@123!', 10);
    const created = userRepo.create({
      name: 'Elena Vance',
      email: 'admin@stagepass.io',
      passwordHash: adminHash,
      role: 'admin'
    });
    admin = { ...created, passwordHash: adminHash };
  }

  let demoUser = userRepo.findByEmail('alex@stagepass.io');
  if (!demoUser) {
    const userHash = await bcrypt.hash('User@123!', 10);
    const created = userRepo.create({
      name: 'Alex Rivera',
      email: 'alex@stagepass.io',
      passwordHash: userHash,
      role: 'user'
    });
    demoUser = { ...created, passwordHash: userHash };
  }

  const existingEvents = eventRepo.listUpcoming(new Date(0).toISOString(), true);
  if (existingEvents.length > 0) {
    return;
  }

  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Neon Horizons: Synthwave World Tour',
      venue: 'Chase Center, San Francisco',
      category: 'concert',
      description:
        'An immersive audiovisual live arena experience featuring analog synthesizers, laser choreography, and special guest orchestral ensembles.',
      dateTime: daysAheadIso(6, 20, 0),
      ticketPrice: 89.0,
      seatsAvailable: 142
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Systems & AI Engineering Summit 2027',
      venue: 'Moscone West, San Francisco',
      category: 'conference',
      description:
        'Two-day deep dive into distributed systems, reliable AI agents, TypeScript architecture, and production engineering.',
      dateTime: daysAheadIso(14, 9, 0),
      ticketPrice: 249.0,
      seatsAvailable: 320
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Pacific Coast Premier Derby Finals',
      venue: 'Lumen Field, Seattle',
      category: 'sports',
      description:
        'Championship match under the floodlights with full stadium fan zones, halftime showcase, and VIP terrace access.',
      dateTime: daysAheadIso(19, 18, 30),
      ticketPrice: 115.0,
      seatsAvailable: 6
    },
    {
      eventCode: 'THT-2026-04',
      name: 'The Glass Clockmaker (Opening Night)',
      venue: 'Orpheum Theatre, New York',
      category: 'theatre',
      description:
        'Critically acclaimed contemporary stage drama blending live chamber music with kinetic stagecraft.',
      dateTime: daysAheadIso(24, 19, 30),
      ticketPrice: 74.5,
      seatsAvailable: 58
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Midnight Blue Note: Jazz Quartet',
      venue: 'Blue Note Pavilion, Chicago',
      category: 'concert',
      description:
        'Intimate candlelit acoustic performance celebrating classic hard bop and modern improvisational jazz.',
      dateTime: daysAheadIso(31, 21, 0),
      ticketPrice: 65.0,
      seatsAvailable: 0
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'DesignCraft & Frontend Futures',
      venue: 'Austin Convention Center, Austin',
      category: 'conference',
      description:
        'Hands-on workshops covering Tailwind design systems, accessibility engineering, and high-frame-rate web interfaces.',
      dateTime: daysAheadIso(40, 10, 0),
      ticketPrice: 179.0,
      seatsAvailable: 185
    },
    {
      eventCode: 'SPT-2026-07',
      name: 'Grand Slam Exhibition: Legends Night',
      venue: 'Arthur Ashe Stadium, New York',
      category: 'sports',
      description:
        'Charity singles and mixed doubles exhibition featuring top-ranked international contenders.',
      dateTime: daysAheadIso(48, 19, 0),
      ticketPrice: 140.0,
      seatsAvailable: 94
    },
    {
      eventCode: 'THT-2026-08',
      name: 'Symphony of Shadows: Ballet & Score',
      venue: 'Walt Disney Concert Hall, Los Angeles',
      category: 'theatre',
      description:
        'Full 70-piece orchestra accompanying modern neoclassical choreography in a landmark acoustic hall.',
      dateTime: daysAheadIso(55, 20, 0),
      ticketPrice: 98.0,
      seatsAvailable: 44
    }
  ];

  const createdEvents = sampleEvents.map((evt) => eventRepo.create(evt));

  // Give demo user one realistic confirmed booking so "My Bookings" is populated immediately
  const firstEvent = createdEvents[0];
  if (firstEvent && demoUser) {
    eventRepo.adjustSeats(firstEvent.id, -2);
    bookingRepo.create({
      bookingCode: `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      userId: demoUser.id,
      eventId: firstEvent.id,
      tickets: 2,
      unitPrice: firstEvent.ticketPrice,
      totalPrice: Number((firstEvent.ticketPrice * 2).toFixed(2)),
      bookedAt: new Date().toISOString()
    });
  }
}

const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMainModule) {
  const config = loadConfig();
  const db = createDatabase(config.dbPath);
  await seedDatabaseIfEmpty(db);
  console.log(`Seeded database at ${config.dbPath}`);
  db.close();
}
