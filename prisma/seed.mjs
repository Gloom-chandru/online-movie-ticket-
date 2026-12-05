import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

/**
 * Idempotent Bukhara, Uzbekistan Cinema Network Seed
 * - Preserves existing users and booking records (never resets/deletes them).
 * - Guarantees strictly Uzbekistan -> Bukhara -> Bukhara.
 * - Guarantees strictly two theatres: Ark Cinema and Kino Theatre.
 */
export async function seedBukharaCinema() {
  const country = await prisma.country.upsert({
    where: { code: 'UZ' },
    update: { name: 'Uzbekistan' },
    create: { id: 'uzbekistan', name: 'Uzbekistan', code: 'UZ' },
  });

  const region = await prisma.region.upsert({
    where: { countryId_name: { countryId: country.id, name: 'Bukhara' } },
    update: {},
    create: { id: 'bukhara-region', name: 'Bukhara', countryId: country.id },
  });

  const city = await prisma.city.upsert({
    where: { regionId_name: { regionId: region.id, name: 'Bukhara' } },
    update: {},
    create: { id: 'bukhara', name: 'Bukhara', regionId: region.id },
  });

  // Theatre 1: Ark Cinema (2K Projection | Dolby 5.1)
  const arkCinema = await prisma.theatre.upsert({
    where: { cityId_name: { cityId: city.id, name: 'Ark Cinema' } },
    update: {
      address: 'Bahouddin Naqshband St, Bukhara, Uzbekistan',
      audioSystem: 'Dolby 5.1',
      projectionQuality: '2K',
      category: 'Standard / Premium',
      status: 'ACTIVE',
    },
    create: {
      id: 'ark-cinema-bukhara',
      name: 'Ark Cinema',
      cityId: city.id,
      address: 'Bahouddin Naqshband St, Bukhara, Uzbekistan',
      audioSystem: 'Dolby 5.1',
      projectionQuality: '2K',
      category: 'Standard / Premium',
      status: 'ACTIVE',
      partnerId: 'partner-ark-1',
    },
  });

  // Theatre 2: Kino Theatre (4K Projection | Dolby 7.1)
  const kinoTheatre = await prisma.theatre.upsert({
    where: { cityId_name: { cityId: city.id, name: 'Kino Theatre' } },
    update: {
      address: 'Ibn Sino Ave, Central Bukhara, Uzbekistan',
      audioSystem: 'Dolby 7.1',
      projectionQuality: '4K',
      category: 'Premium',
      status: 'ACTIVE',
    },
    create: {
      id: 'kino-theatre-bukhara',
      name: 'Kino Theatre',
      cityId: city.id,
      address: 'Ibn Sino Ave, Central Bukhara, Uzbekistan',
      audioSystem: 'Dolby 7.1',
      projectionQuality: '4K',
      category: 'Premium',
      status: 'ACTIVE',
      partnerId: 'partner-kino-1',
    },
  });

  // Seed distinct screens and seats if not yet seeded
  const arkHall1 = await prisma.screen.upsert({
    where: { theatreId_name: { theatreId: arkCinema.id, name: 'Hall 1 • 2K Digital' } },
    update: {},
    create: {
      id: 'ark-hall-1',
      theatreId: arkCinema.id,
      name: 'Hall 1 • 2K Digital',
      format: '2K • Dolby 5.1',
      rowsCount: 10,
      seatsPerRow: 14,
      aisleAfterCols: [3, 11],
      aisleAfterRows: [],
      screenWidthMeters: 15,
    },
  });

  const kinoHall1 = await prisma.screen.upsert({
    where: { theatreId_name: { theatreId: kinoTheatre.id, name: 'Grand Hall • 4K Laser' } },
    update: {},
    create: {
      id: 'kino-hall-1',
      theatreId: kinoTheatre.id,
      name: 'Grand Hall • 4K Laser',
      format: '4K • Dolby 7.1',
      rowsCount: 12,
      seatsPerRow: 16,
      aisleAfterCols: [4, 12],
      aisleAfterRows: [5],
      screenWidthMeters: 21,
    },
  });

  // Populate seats idempotently for Ark Hall 1 (Rows 1-10 x 14 seats)
  const arkSeatCount = await prisma.seat.count({ where: { screenId: arkHall1.id } });
  if (arkSeatCount === 0) {
    const arkSeats = [];
    for (let r = 1; r <= 10; r++) {
      const cat = r >= 9 ? 'PREMIUM' : r >= 4 ? 'GOLD' : 'STANDARD';
      for (let c = 1; c <= 14; c++) {
        const block = c <= 3 ? 'left' : c <= 11 ? 'center' : 'right';
        arkSeats.push({
          id: `${arkHall1.id}-R${r}-S${c}`,
          theatreId: arkCinema.id,
          screenId: arkHall1.id,
          rowNumber: r,
          seatNumber: c,
          label: `R${r}-${c}`,
          block,
          category: cat,
          status: r === 1 && (c === 1 || c === 14) ? 'UNAVAILABLE' : 'AVAILABLE',
        });
      }
    }
    await prisma.seat.createMany({ data: arkSeats, skipDuplicates: true });
  }

  // Populate seats idempotently for Kino Grand Hall (Rows 1-12 x 16 seats)
  const kinoSeatCount = await prisma.seat.count({ where: { screenId: kinoHall1.id } });
  if (kinoSeatCount === 0) {
    const kinoSeats = [];
    for (let r = 1; r <= 12; r++) {
      const cat = r >= 10 ? 'VIP' : r >= 6 ? 'PREMIUM' : r >= 3 ? 'GOLD' : 'STANDARD';
      for (let c = 1; c <= 16; c++) {
        const block = c <= 4 ? 'left' : c <= 12 ? 'center' : 'right';
        kinoSeats.push({
          id: `${kinoHall1.id}-R${r}-S${c}`,
          theatreId: kinoTheatre.id,
          screenId: kinoHall1.id,
          rowNumber: r,
          seatNumber: c,
          label: `R${r}-${c}`,
          block,
          category: cat,
          status: r === 1 && (c === 1 || c === 16) ? 'UNAVAILABLE' : 'AVAILABLE',
        });
      }
    }
    await prisma.seat.createMany({ data: kinoSeats, skipDuplicates: true });
  }

  // Strictly two platform roles: USER and ADMIN (never Theatre Partner)
  await prisma.user.upsert({
    where: { email: 'timur@novastreams.uz' },
    update: { role: 'USER', cityId: 'bukhara' },
    create: {
      id: 'user-demo-1',
      name: 'Timur Rakhimov',
      email: 'timur@novastreams.uz',
      phone: '+998 90 123 45 67',
      countryCode: '+998',
      passwordHash: hashPassword('Password@123'),
      role: 'USER',
      cityId: 'bukhara',
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@novastreams.uz' },
    update: { role: 'ADMIN', cityId: 'bukhara' },
    create: {
      id: 'admin-demo-1',
      name: 'Madina Karimova',
      email: 'admin@novastreams.uz',
      phone: '+998 90 999 00 11',
      countryCode: '+998',
      passwordHash: hashPassword('Password@123'),
      role: 'ADMIN',
      cityId: 'bukhara',
    },
  });

  console.log('Seeded Bukhara, Uzbekistan with Ark Cinema, Kino Theatre, USER & ADMIN.');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedBukharaCinema()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
